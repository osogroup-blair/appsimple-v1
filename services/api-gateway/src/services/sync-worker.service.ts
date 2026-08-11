import prisma from '../db/client';

export class SyncWorkerService {
  private static timer: NodeJS.Timer | null = null;
  private static isRunning: boolean = false;

  /**
   * Initializes the background DLQ sweeper.
   */
  static start() {
    if (this.timer) return;
    console.log("[SyncWorker] Dead-Letter Queue Background Job started.");
    
    // Check every 30 seconds
    this.timer = setInterval(() => this.processQueue(), 30000);
  }

  static stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  static async processQueue() {
    if (this.isRunning) return; // Prevent overlapping iterations
    this.isRunning = true;

    try {
      const pendingEvents = await prisma.syncEventLog.findMany({
        where: {
          status: 'RETRYING',
          nextRetryAt: {
            lte: new Date() // Past due or due now
          }
        },
        include: {
          rule: {
            include: {
              connector: {
                include: { environments: true }
              }
            }
          }
        },
        take: 50 // process in batches
      });

      if (pendingEvents.length === 0) {
        this.isRunning = false;
        return;
      }

      console.log(`[SyncWorker] Processing ${pendingEvents.length} dead-letter queue items...`);

      for (const event of pendingEvents) {
        await this.dispatchRetry(event);
      }

    } catch (e) {
      console.error("[SyncWorker] Queue Processing Failure:", e);
    } finally {
      this.isRunning = false;
    }
  }

  private static async dispatchRetry(event: any) {
    const env = event.rule?.connector?.environments?.[0];
    if (!env?.baseUrl) {
      // In theory, should halt retry if misconfigured
      await prisma.syncEventLog.update({ where: { id: event.id }, data: { status: 'FAILED' } });
      return;
    }

    const endpointUrl = `${env.baseUrl.replace(/\/$/, '')}/webhooks/sync/${event.rule.modelName.toLowerCase()}`;
    
    let isSuccess = false;
    let responseBody = null;
    let responseCode = null;

    try {
      const response = await fetch(endpointUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Sync-Action': 'RETRY',
          'X-Sync-Model': event.rule.modelName
        },
        body: JSON.stringify(event.payload)
      });
      
      responseCode = response.status;
      try { responseBody = await response.json(); } catch(e) {}
      isSuccess = response.ok;
    } catch (e: any) {
      responseBody = { error: e.message };
    }

    if (isSuccess) {
      // Complete!
      await prisma.syncEventLog.update({
        where: { id: event.id },
        data: {
          status: 'SUCCESS',
          responseCode,
          responseBody: responseBody || {},
          attemptCount: { increment: 1 },
          nextRetryAt: null
        }
      });
      console.log(`[SyncWorker] Reprocessed DLQ ID ${event.id} successfully.`);
    } else {
      // Failed again
      const nextAttempt = event.attemptCount + 1;
      const isExhausted = nextAttempt > 5;
      
      // Exp backoff math: 1m, 5m, 15m, 60m...
      const delayMinutes = Math.pow(nextAttempt, 2);
      const nextRetryAt = isExhausted ? null : new Date(Date.now() + (delayMinutes * 60 * 1000));

      await prisma.syncEventLog.update({
        where: { id: event.id },
        data: {
          status: isExhausted ? 'FAILED' : 'RETRYING',
          responseCode,
          responseBody: responseBody || {},
          attemptCount: nextAttempt,
          nextRetryAt
        }
      });
      console.warn(`[SyncWorker] DLQ ID ${event.id} failed attempt #${nextAttempt}. Status is now ${isExhausted ? 'FAILED' : 'RETRYING'}`);
    }
  }
}
