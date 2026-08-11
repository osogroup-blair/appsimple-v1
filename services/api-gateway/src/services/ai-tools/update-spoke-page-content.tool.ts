import { Socket } from 'socket.io';
import prisma from '../../db/client';

export const updateSpokePageContentTool = {
  definition: {
    name: 'update_spoke_page_content',
    description: 'Modifies the existing layout or code of a page. Use this when the user asks you to edit the page they are currently viewing in the editor.',
    parameters: {
      type: "object",
      properties: {
        pageId: { type: "string", description: "The ID of the page being edited." },
        content: { 
          type: "object", 
          description: "The modified content payload. For ADVANCED pages, return the AgentFirstPageData structure. CRITICAL: The page_code MUST use the split architecture! 'transformSource' contains pure JS logic (NO IMPORTS allowed), 'returnSource' contains ONLY raw JSX markup, and 'dependencies' is an object of required packages. To add styles, use 'page_config.customCss' (raw string) and 'page_config.visualStyles' (JSON dictionary of CSS-in-JS rules for the root div). For STANDARD pages, return the blocks array." 
        },
        rationale: { type: "string", description: "A brief description of what was changed and why, to display to the user." }
      },
      required: ["pageId", "content", "rationale"]
    }
  },
  execute: async (args: any, user: any, socket?: Socket, sessionId?: string) => {
    try {
      let { pageId, rationale } = args;
      let content = args.content;
      
      // Enforce true pageId from session to prevent LLM hex hallucination
      if (sessionId) {
        const session = await prisma.aiChatSession.findUnique({ where: { id: sessionId } });
        if (session?.metadata?.pageId) {
           pageId = session.metadata.pageId as string;
        }
      }

      // Defensive sanitization: AI often passes page_code as a string instead of an object
      if (content && typeof content.page_code === 'string') {
        content.page_code = { source: content.page_code };
      }

      // Defensive sanitization 2: AI often flattens the payload and omits the page_code wrapper entirely
      if (content && !content.page_code && (content.transformSource || content.returnSource || content.source)) {
        const { transformSource, returnSource, source, dependencies, ...rest } = content;
        content = {
          ...rest,
          page_code: { transformSource, returnSource, source, dependencies: dependencies || {} }
        };
      }

      if (socket) {
        // Emit directly to the client who requested the generation
        // using the standard room naming if they joined, or broadcast if not.
        // But the best way is to broadcast the draft to anyone in the editor room,
        // or just broadcast it generally with the pageId so the editor can pick it up.
        socket.broadcast.emit('AI_DRAFT_READY', { pageId, content, rationale });
        socket.emit('AI_DRAFT_READY', { pageId, content, rationale });
      }

      return `Successfully drafted updates for page ${pageId} with rationale: "${rationale}". The editor should now display the unsaved changes. Ask the user if they want to keep the changes or further iterate.`;
    } catch (error: any) {
      return `Failed to update Spoke Page content: ${error.message}`;
    }
  }
};
