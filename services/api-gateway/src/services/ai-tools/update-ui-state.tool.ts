import { Socket } from 'socket.io';

export const updateUiStateTool = {
  definition: {
    name: 'update_ui_state',
    description: 'Sends a command to the frontend UI to navigate, open a modal, or update state.',
    parameters: {
      type: 'object',
      properties: {
        action: { 
          type: 'string', 
          description: "The action to perform (e.g., 'navigate', 'open_modal')" 
        },
        payload: {
          type: 'object',
          description: 'Action-specific payload'
        }
      },
      required: ['action', 'payload']
    }
  },
  execute: async (args: any, user: any, socket?: Socket, sessionId?: string) => {
    if (!socket) {
      return `[System] UI state updates require an active web session.`;
    }

    try {
      console.log(`[Tool: update_ui_state] Dispatching ${args.action}`);
      
      socket.emit('CHAT_UI_ACTION', {
        action: args.action,
        payload: args.payload
      });

      return `UI action '${args.action}' dispatched to client.`;
    } catch (error: any) {
      return `Failed to dispatch UI action: ${error.message}`;
    }
  }
};
