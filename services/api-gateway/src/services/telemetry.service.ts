import prisma from '../db/client';
import { getIO, WS_EVENTS } from '../ws/index';

export interface LogEntryPayload {
  severity?: 'INFO' | 'WARN' | 'ERROR' | 'FATAL';
  source: string;
  message: string;
  metadata?: any;
  entity?: string;
  action?: string;
  entityId?: string;
}

export interface ITelemetryService {
  /**
   * Ingest a new log entry.
   * @param payload The log data to ingest
   * @param userId Optional user ID associated with the log
   */
  ingest(payload: LogEntryPayload, userId?: string): Promise<{ id: string }>;

  /**
   * Log a structured object activity event.
   */
  logActivity(params: {
    entity: string;
    action: string;
    entityId: string;
    userId?: string;
    metadata?: any;
  }): Promise<{ id: string }>;

  /**
   * Retrieve a list of recent logs.
   * @param take Number of logs to retrieve
   * @param source Optional app source filter
   */
  list(take?: number, source?: string): Promise<any[]>;
}

export class DatabaseTelemetryService implements ITelemetryService {
  async ingest(payload: LogEntryPayload, userId?: string): Promise<{ id: string }> {
    const logEntry = await prisma.systemLog.create({
      data: {
        ...payload,
        userId
      }
    });

    // Emit live log event to all connected admins immediately
    // In a future message-broker architecture, a worker would handle this emission.
    try { 
      getIO().to('admin').emit(WS_EVENTS.LOG_CREATED, logEntry); 
    } catch (e) {
      console.error('Failed to emit WebSocket event', e);
    }

    return { id: logEntry.id };
  }

  async list(take: number = 100, source?: string): Promise<any[]> {
    const logs = await prisma.systemLog.findMany({
      where: source ? { source } : undefined,
      orderBy: { createdAt: 'desc' },
      take,
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });
    return logs;
  }

  async logActivity(params: {
    entity: string;
    action: string;
    entityId: string;
    userId?: string;
    metadata?: any;
  }): Promise<{ id: string }> {
    return this.ingest({
      severity: 'INFO',
      source: 'API_GATEWAY',
      message: `${params.action} ${params.entity} ${params.entityId}`,
      entity: params.entity,
      action: params.action,
      entityId: params.entityId,
      metadata: params.metadata,
    }, params.userId);
  }
}

// Export a singleton instance as the default configured service provider for the gateway
export const telemetryService: ITelemetryService = new DatabaseTelemetryService();
