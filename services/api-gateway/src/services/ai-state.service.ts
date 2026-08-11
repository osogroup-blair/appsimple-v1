import prisma from '../db/client';

export class AiStateService {
  /**
   * Initializes a new Execution Tracing Log for a workflow queue.
   */
  static async initializeExecution(workflowId: string, versionId: string, payloadIn: any) {
    return await prisma.aiExecutionLog.create({
      data: {
        workflowId,
        workflowVersionId: versionId,
        status: 'RUNNING',
        payloadIn
      }
    });
  }

  /**
   * Tracks and persists the exact execution state of a particular node within the DAG.
   */
  static async upsertNodeState(logId: string, nodeId: string, params: {
    status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'PAUSED_FOR_APPROVAL',
    inputData?: any,
    outputData?: any,
    error?: string,
    completedAt?: Date
  }) {
    return await prisma.aiNodeExecutionState.upsert({
      where: { executionLogId_nodeId: { executionLogId: logId, nodeId } },
      update: {
        status: params.status,
        inputData: params.inputData,
        outputData: params.outputData,
        error: params.error,
        completedAt: params.completedAt
      },
      create: {
        executionLogId: logId,
        nodeId,
        status: params.status,
        inputData: params.inputData,
        outputData: params.outputData,
        error: params.error,
        completedAt: params.completedAt
      }
    });
  }

  /**
   * Marks the entire orchestrated workflow run as completed or failed.
   */
  static async finalizeExecution(logId: string, status: 'SUCCESS' | 'FAILED', payloadOut?: any, errorTrace?: string) {
    return await prisma.aiExecutionLog.update({
      where: { id: logId },
      data: {
        status,
        payloadOut,
        errorTrace
      }
    });
  }
}
