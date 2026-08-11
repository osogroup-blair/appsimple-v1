import prisma from '../db/client';
import { ingestRecord } from './knowledge.service';

export class SyncEngineService {
  /**
   * Dispatches a synchronization event for a specific Data Object
   * @param modelName The singular name of the internal Data Object (e.g. 'User')
   * @param action The generic action performed (CREATE, UPDATE, DELETE)
   * @param payload The full record payload
   */
  static async dispatch(modelName: string, action: string, payload: any) {
    try {
      // 1. Autonomous Knowledge Framework (RAG) Ingestion
      if (action === 'CREATE' || action === 'UPDATE') {
        prisma.systemSetting.findUnique({ where: { key: 'RAG_ENABLED_MODELS' } })
          .then(setting => {
            const enabledModels = setting && setting.value ? JSON.parse(setting.value) : [];
            if (enabledModels.includes(modelName)) {
              ingestRecord(modelName, payload).catch(e => console.error("[SyncEngine] Auto-ingestion failed:", e));
            }
          })
          .catch(e => console.error("[SyncEngine] Failed to lookup RAG status:", e));
      }

      // Find active rules for this model
      const rules = await prisma.dataSyncRule.findMany({
        where: {
          modelName,
          isActive: true
        },
        include: {
          connector: {
            include: {
              environments: true
            }
          }
        }
      });

      if (!rules.length) return; // No external sync required

      // Parallel dispatch to all matching rules
      await Promise.allSettled(rules.map(async (rule) => {
        // Only trigger if rule defines it. Wait, the generic action is like 'CREATE'
        // If triggerActions is empty or includes the action
        if (rule.triggerActions && rule.triggerActions.length > 0 && !rule.triggerActions.includes(action)) {
          return;
        }

        // Apply transformative visual field mapping
        let outboundPayload: Record<string, any> = { ...payload };
        
        if (rule.fieldMapping && Array.isArray(rule.fieldMapping) && rule.fieldMapping.length > 0) {
          outboundPayload = {};
          for (const map of rule.fieldMapping) {
            if (map.localField && map.remoteField) {
              // Transformation Engine: check for template syntax like {{firstName}}
              if (String(map.localField).includes('{{')) {
                let transformedString = String(map.localField);
                const regex = /{{([^{}]+)}}/g;
                let match;
                while ((match = regex.exec(map.localField as string)) !== null) {
                  const key = match[1].trim();
                  transformedString = transformedString.replace(match[0], payload[key] || '');
                }
                outboundPayload[map.remoteField] = transformedString;
              } else {
                // Standard 1:1 mapping
                if (payload[map.localField] !== undefined) {
                  outboundPayload[map.remoteField] = payload[map.localField];
                }
              }
            }
          }
        }

        // In a real production system, this dispatches to an SQS/RabbitMQ queue.
        // For our Active Sync Node feature, we transmit over HTTP inline:
        
        // Use the first environment as the target (assume 'PRODUCTION' or matching Env)
        const env = rule.connector.environments[0];
        if (!env?.baseUrl) return; // Cannot dispatch lacking destination
        
        const endpointUrl = `${env.baseUrl.replace(/\/$/, '')}/webhooks/sync/${modelName.toLowerCase()}`;
        
        console.log(`[SyncEngine] Dispatching ${action} -> ${rule.connector.name} at ${endpointUrl}`);
        
        // Execute the outbound webhook logic securely tracked via DLQ:
        let responseCode: number | null = null;
        let responseBody: any = null;
        let isSuccess = false;

        try {
          const response = await fetch(endpointUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Sync-Action': action,
              'X-Sync-Model': modelName
            },
            body: JSON.stringify(outboundPayload)
          });
          
          responseCode = response.status;
          try { responseBody = await response.json(); } catch(e) { /* Parse failure */ }
          isSuccess = response.ok;
          
        } catch (fetchErr: any) {
          console.error(`[SyncEngine] Hard Network Error for ${rule.connector.name}`);
          responseBody = { error: fetchErr.message || "Network Timeout / EHOSTUNREACH" };
        }

        // Write to DLQ / SyncEventLog immediately
        const status = isSuccess ? 'SUCCESS' : 'RETRYING';
        let nextRetryAt = null;
        
        if (!isSuccess) {
           nextRetryAt = new Date(Date.now() + (1 * 60 * 1000)); // 1 min exponential start
           console.warn(`[SyncEngine] Dispatch failed. Queued to SyncEventLog DLQ.`);
        } else {
           console.log(`[SyncEngine] Sync Successful: ${rule.connector.name}`);
        }

        try {
          await prisma.syncEventLog.create({
            data: {
              ruleId: rule.id,
              status,
              payload: outboundPayload,
              responseCode,
              responseBody: responseBody || {},
              attemptCount: 1,
              nextRetryAt
            }
          });
        } catch (dbErr) {
          console.error("[SyncEngine] Critical failure persisting to DLQ Database", dbErr);
        }
      }));

    } catch (e) {
      console.error("[SyncEngine] Uncaught Orchestrator Exception:", e);
    }
  }
}
