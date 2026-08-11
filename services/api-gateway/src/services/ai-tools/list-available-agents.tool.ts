import prisma from '../../db/client';

export const definition = {
  name: 'list_available_agents',
  description: 'Returns a list of all active AI agents in the system and their descriptions. Use this to determine if you should transfer the user to a more specialized agent.',
  parameters: {
    type: 'object',
    properties: {
      allowedAgentIds: {
        type: 'array',
        items: { type: 'string' },
        description: 'Optional whitelist of agent IDs. If provided, only these agents are returned. If empty/omitted, all active agents are returned.'
      }
    }
  }
};

export async function execute(rawArgs: unknown, user: { id: string; role?: string }, socket?: any, sessionId?: string) {
  try {
    const args = rawArgs as { allowedAgentIds?: string[] };
    const agents = await prisma.aiAgent.findMany({
      where: {
        isActive: true,
        ...(args?.allowedAgentIds?.length ? { id: { in: args.allowedAgentIds } } : {})
      },
      select: {
        id: true,
        name: true,
        description: true,
        provider: true
      }
    });
    
    return {
      success: true,
      agents
    };
  } catch (error: any) {
    return {
      success: false,
      error: `Failed to fetch agents: ${error.message}`
    };
  }
}
