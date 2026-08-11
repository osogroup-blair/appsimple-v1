import * as cron from 'node-cron';
import { randomUUID } from 'crypto';
import prisma from '../db/client';
import { WorkflowOrchestrator } from './workflow-orchestrator.service';
import { SpokeGarbageCollector } from './spoke-gc.service';

export class CronDaemonService {
    private static activeJobs: Map<string, cron.ScheduledTask> = new Map();

    static async initialize() {
        console.log('[CronDaemon] Bootstrapping autonomous scheduled workflows...');
        await this.reloadSchedules();

        // Boot the Spoke Garbage Collector
        SpokeGarbageCollector.sweep();
        setInterval(() => SpokeGarbageCollector.sweep(), 15 * 60 * 1000); // 15 mins
    }

    static async reloadSchedules() {
        // Stop and clear all existing mapped cron jobs to prevent duplicate executions
        for (const [workflowId, task] of this.activeJobs.entries()) {
            task.stop();
        }
        this.activeJobs.clear();

        try {
            // Find all globally ACTIVE workflows
            const activeWorkflows = await prisma.aiWorkflow.findMany({
                where: {
                    status: 'ACTIVE'
                },
                include: {
                    versions: {
                        orderBy: { versionNumber: 'desc' },
                        take: 1
                    }
                }
            });

            let loadedCount = 0;

            for (const wf of activeWorkflows) {
                const latestVersion = wf.versions[0];
                if (!latestVersion) continue;

                try {
                    const definition = typeof latestVersion.definitionJson === 'string' 
                        ? JSON.parse(latestVersion.definitionJson) 
                        : latestVersion.definitionJson;
                    
                    const nodes = definition.nodes || [];
                    // Find the trigger point mapped on the Canvas graph
                    const triggerNode = nodes.find((n: any) => n.type === 'trigger');
                    
                    // Native detection of Cron event bounds
                    if (triggerNode && triggerNode.data?.mechanism === 'cron') {
                        const cronExp = triggerNode.data.cronExpression;
                        
                        // Validate structural payload
                        if (cronExp && cron.validate(cronExp)) {
                            console.log(`[CronDaemon] Registered autonomous cron schedule: ${cronExp} for Workflow ${wf.name} (${wf.id})`);
                            
                            const task = cron.schedule(cronExp, async () => {
                                console.log(`[CronDaemon] Firing scheduled interval for ${wf.name} (${wf.id})`);
                                try {
                                    const logId = randomUUID();
                                    await WorkflowOrchestrator.executeWorkflowVersion(
                                        logId,
                                        wf.id,
                                        latestVersion.id,
                                        definition,
                                        {
                                            triggerType: 'CRON_DAEMON',
                                            firedAt: new Date().toISOString(),
                                            cronExpression: cronExp
                                        }
                                    );
                                } catch (execError) {
                                    console.error(`[CronDaemon] Execution panic on scheduled workflow ${wf.id}:`, execError);
                                }
                            });
                            
                            this.activeJobs.set(wf.id, task);
                            loadedCount++;
                        } else {
                            console.warn(`[CronDaemon] Invalid cron shape "${cronExp}" for Workflow ${wf.id}. Ignition skipped.`);
                        }
                    }
                } catch (e) {
                    console.error(`[CronDaemon] Parse integrity failed on workflow ${wf.id} definition:`, e);
                }
            }

            console.log(`[CronDaemon] Synchronized ${loadedCount} active schedule(s).`);
        } catch (dbError) {
            console.error(`[CronDaemon] DB panic during schedule reload:`, dbError);
        }
    }
}
