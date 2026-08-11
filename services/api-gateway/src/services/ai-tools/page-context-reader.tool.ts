import { Socket } from 'socket.io';
import prisma from '../../db/client';

export const pageContextReaderTool = {
  definition: {
    name: 'page_context_reader',
    description: 'Reads structured metadata, data bindings, and configured queries for the active CMS page.',
    parameters: {
      type: 'object',
      properties: {
        pageId: { 
          type: 'string', 
          description: 'The UUID of the CMS page to inspect (usually injected automatically or requested from user Context).' 
        }
      },
      // Note: we can allow pageId to be optional in case the LLM doesn't have it, we fallback to session metadata
    }
  },
  execute: async (args: any, user: any, socket?: Socket, sessionId?: string) => {
    try {
      let pageId = args.pageId;

      // If pageId wasn't passed by the agent, attempt to retrieve from session metadata
      if (!pageId && sessionId) {
        const session = await prisma.aiChatSession.findUnique({ where: { id: sessionId } });
        if (session && session.metadata && typeof session.metadata === 'object' && (session.metadata as any).pageId) {
          pageId = (session.metadata as any).pageId;
        }
      }

      if (!pageId) {
        return JSON.stringify({ error: "No pageId provided or found in active chat session." });
      }

      // Fetch deep page metadata
      const page = await prisma.page.findUnique({
        where: { id: pageId },
        select: {
          id: true,
          title: true,
          slug: true,
          content: true,
          viewConfig: true
        }
      });

      if (!page) {
        return JSON.stringify({ error: `Page not found: ${pageId}` });
      }

      // Avoid returning massive arrays of raw code, summarize the structure
      const summary = {
        title: page.title,
        routePath: `/${page.slug}`,
        hasCustomCss: !!(page.viewConfig as any)?.customCss,
        definedQueries: (page.content as any)?.queries?.map((q: any) => ({
           id: q.id,
           name: q.name,
           model: q.model,
           operation: q.operation,
           bindTo: q.bindTo
        })) || [],
        mockPayloadKeys: Object.keys((page.content as any)?.mock_payload || {}),
        agentHints: (page.content as any)?.contextHints || {}
      };

      console.log(`[Tool: page_context_reader] Read context for page ${pageId}`);
      return JSON.stringify(summary, null, 2);

    } catch (error: any) {
      return JSON.stringify({ error: `Failed to read page context: ${error.message}` });
    }
  }
};
