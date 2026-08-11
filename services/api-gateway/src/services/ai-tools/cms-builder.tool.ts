import { Socket } from 'socket.io';

export const cmsBuilderTool = {
  definition: {
    name: 'cms_builder',
    description: 'CMS page builder tool for adding, updating, or reordering structural content blocks on CMS pages.',
    parameters: {
      type: 'object',
      properties: {
        action: { 
          type: 'string', 
          enum: ['add_block', 'update_block', 'reorder_blocks'],
          description: 'REQUIRED: The CMS structural action to perform.'
        },
        blockType: { type: 'string', description: 'For add_block: The type of block to add (e.g. Hero, Features, TextContent)' },
        blockId: { type: 'string', description: 'For update_block: The UUID of the block to modify' },
        props: { type: 'object', description: 'For add_block/update_block: The properties for the block component' },
        updates: { type: 'object', description: 'For update_block: Key-value pairs to update on the block' }
      },
      required: ['action']
    }
  },
  execute: async (args: any, user: any, socket?: Socket, sessionId?: string) => {
    if (!socket) {
      return `[System] CMS Builder interaction requires an active web session.`;
    }

    try {
      let action = args.action;
      
      // Fallback heuristics if the LLM drops the action property
      if (!action) {
        if (args.blockType) action = 'add_block';
        else if (args.blockId || args.updates) action = 'update_block';
      }

      const actionName = `cms_${action}`;
      
      const payload = {
        ...(args.payload || {}),
        ...args
      };
      
      delete payload.action;
      delete payload.payload;

      console.log(`[Tool: cms_builder] Dispatching ${actionName}`, payload);
      
      socket.emit('CHAT_UI_ACTION', {
        action: actionName,
        payload
      });

      return `Successfully dispatched CMS builder action '${actionName}' to the client. The CMS blocks have been updated linearly.`;
    } catch (error: any) {
      return `Failed to dispatch CMS builder action: ${error.message}`;
    }
  }
};
