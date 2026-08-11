export const definition = {
  name: 'transfer_conversation',
  description: 'Transfers the ongoing conversation to another specialized agent. Use this when the user requests something outside your scoped expertise but another agent in the registry handles it.',
  parameters: {
    type: 'object',
    properties: {
      targetAgentId: {
        type: 'string',
        description: 'The ID of the agent to transfer to (acquired via list_available_agents).'
      },
      reason: {
        type: 'string',
        description: 'The context or reason for this transfer.'
      }
    },
    required: ['targetAgentId', 'reason']
  }
};

export async function execute(rawArgs: unknown, user: { id: string; role?: string }, socket?: any, sessionId?: string) {
  // This tool is a special system hook. The actual execution and DB update
  // is intercepted inside chatbot.service.ts
  const args = rawArgs as any;
  return {
    success: true,
    message: `Transfer requested to ${args.targetAgentId}. The system will now reroute.`
  };
}
