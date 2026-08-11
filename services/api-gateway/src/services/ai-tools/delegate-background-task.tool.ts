import prisma from '../../db/client';

export const definition = {
  name: 'delegate_background_task',
  description: 'Delegates a long-running subtask to yourself or another specialized agent to run in the background. Use this when asked to iterate over large datasets or perform time-consuming research. Return immediately to the user while the system processes the queue.',
  parameters: {
    type: 'object',
    properties: {
      targetAgentId: {
        type: 'string',
        description: 'The ID of the agent to perform the task (can be your own ID or one from list_available_agents).'
      },
      taskDescription: {
        type: 'string',
        description: 'A highly detailed explanation of what the background agent needs to accomplish.'
      }
    },
    required: ['targetAgentId', 'taskDescription']
  }
};

export async function execute(rawArgs: unknown, user: { id: string; role?: string }, socket?: any, sessionId?: string) {
  try {
    const args = typeof rawArgs === 'string' ? JSON.parse(rawArgs) : (rawArgs as any);
    
    const targetAgent = await prisma.aiAgent.findUnique({ where: { id: args.targetAgentId } });
    if (!targetAgent) {
      return { success: false, error: 'Target agent not found in the registry.' };
    }

    const taskRecord = await prisma.aiBackgroundTask.create({
      data: {
        agentId: args.targetAgentId,
        sessionId: sessionId || null,
        status: 'QUEUED',
        taskPayload: {
          taskDescription: args.taskDescription
        }
      }
    });

    return {
      success: true,
      message: `Background task [${taskRecord.id}] successfully queued for Agent [${targetAgent.name}]. It is running asynchronously. Tell the user you have started the background job.`
    };

  } catch (error: any) {
    return {
      success: false,
      error: `Failed to queue background task: ${error.message}`
    };
  }
}
