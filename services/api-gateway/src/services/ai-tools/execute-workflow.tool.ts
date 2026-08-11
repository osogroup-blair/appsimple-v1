import { z } from 'zod';
import prisma from '../../db/client';
import { WorkflowOrchestrator } from '../workflow-orchestrator.service';
import * as crypto from 'crypto';

// ─── Zod Input Schema ────────────────────────────────────────────────────────
export const ExecuteWorkflowSchema = z.object({
  workflowId: z.string().uuid("Must be a valid workflow UUID"),
  payload: z.record(z.string(), z.any()).optional().default({})
});

// ─── JSON Schema for LLM Tool Definition ─────────────────────────────────────
export const definition = {
  name: "execute_workflow",
  description: "Triggers an AI Workflow by its ID. Workflows are multi-step automated processes (DAGs) that can include LLM calls, API requests, data queries, branching logic, and more. Use list_records on the 'aiWorkflow' model to discover available workflows. Provide an optional payload object that will be passed as the trigger data.",
  parameters: {
    type: "object" as const,
    properties: {
      workflowId: { type: "string", description: "The UUID of the workflow to execute" },
      payload: { type: "object", description: "Optional key-value data to pass as the trigger payload to the workflow (e.g., { email: 'user@example.com', subject: 'Follow up' })" }
    },
    required: ["workflowId"]
  }
};

// ─── Executor ────────────────────────────────────────────────────────────────
export async function execute(rawArgs: unknown, user: { id: string; role?: string }, socket?: any, sessionId?: string) {
  const parsed = ExecuteWorkflowSchema.safeParse(rawArgs);
  if (!parsed.success) {
    return { error: `Validation failed: ${parsed.error.issues.map(i => i.message).join(', ')}` };
  }

  const { workflowId, payload } = parsed.data;

  // Step 1: Lookup the workflow
  const workflow = await prisma.aiWorkflow.findUnique({
    where: { id: workflowId },
    include: { versions: { orderBy: { createdAt: 'desc' as const }, take: 1 } }
  });

  if (!workflow) {
    return { error: `Workflow "${workflowId}" not found.` };
  }

  if (workflow.status !== 'ACTIVE' && workflow.status !== 'PASSIVE') {
    return { error: `Workflow "${workflow.name}" is in ${workflow.status} status and cannot be executed. Only ACTIVE or PASSIVE workflows can be triggered.` };
  }

  // Step 2: Get the latest version
  const latestVersion = workflow.versions[0];
  if (!latestVersion) {
    return { error: `Workflow "${workflow.name}" has no published versions.` };
  }

  // Step 3: Create execution log
  const logId = crypto.randomUUID();
  await prisma.aiExecutionLog.create({
    data: {
      id: logId,
      workflowId: workflow.id,
      workflowVersionId: latestVersion.id,
      status: 'RUNNING',
      payloadIn: payload
    }
  });

  // Step 4: Execute the workflow
  try {
    const context = await WorkflowOrchestrator.executeWorkflowVersion(
      logId,
      workflow.id,
      latestVersion.id,
      latestVersion.definitionJson,
      payload
    );

    return {
      success: true,
      message: `Workflow "${workflow.name}" executed successfully.`,
      executionLogId: logId,
      result: context
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Workflow "${workflow.name}" execution failed.`,
      executionLogId: logId,
      error: err.message
    };
  }
}
