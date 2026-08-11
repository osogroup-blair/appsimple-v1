import { Socket } from 'socket.io';

export const domInteractTool = {
  definition: {
    name: 'dom_interact',
    description: 'Universal tool for finding, clicking, filling, and scrolling interactive elements on a web page.',
    parameters: {
      type: 'object',
      properties: {
        action: { 
          type: 'string', 
          enum: ['click', 'fill', 'select', 'toggle', 'scroll', 'scan', 'read_content'],
          description: 'The DOM action to perform. Scan should be used if the page state changed and you need fresh CSS selectors. read_content returns the visible text on the page.'
        },
        selector: {
          type: 'string',
          description: 'The exact CSS selector from the interactive list (e.g., button#submit-btn)'
        },
        value: {
          type: 'string',
          description: 'The value to fill or select (only needed for fill/select actions)'
        }
      },
      required: ['action']
    }
  },
  execute: async (args: any, user: any, socket?: Socket, sessionId?: string) => {
    // This tool is purely frontend UI dispatch. It requires a WebSocket connection.
    if (!socket) {
      return `[System] DOM interaction requires an active web session. Cannot execute headlessly.`;
    }

    try {
      const actionName = `dom_${args.action}`;
      console.log(`[Tool: dom_interact] Dispatching ${actionName} for selector '${args.selector || 'none'}'`);
      
      socket.emit('CHAT_UI_ACTION', {
        action: actionName,
        payload: {
          selector: args.selector,
          value: args.value,
          requestId: sessionId // Passed for scan responses to track back to this session
        }
      });

      if (args.action === 'scan') {
        return new Promise((resolve) => {
          const timeout = setTimeout(() => {
            socket.removeAllListeners('CHAT_SCAN_RESULT');
            resolve(`[System] DOM scan request timed out. No response from frontend.`);
          }, 5000);

          const handler = (data: any) => {
            if (data.requestId === sessionId) {
              clearTimeout(timeout);
              socket.off('CHAT_SCAN_RESULT', handler);
              
              const header = 'selector|tag|type|label|value|placeholder|disabled';
              let lines = [header];
              for (const el of (data.elements || [])) {
                lines.push([
                  el.selector,
                  el.tag,
                  el.type,
                  el.label,
                  el.value,
                  el.placeholder,
                  el.disabled ? 'true' : 'false'
                ].join('|'));
              }
              resolve(`DOM Scan Results:\n${lines.join('\n')}`);
            }
          };
          socket.on('CHAT_SCAN_RESULT', handler);
        });
      } else if (args.action === 'read_content') {
        return new Promise((resolve) => {
          const timeout = setTimeout(() => {
            socket.removeAllListeners('CHAT_READ_RESULT');
            resolve(`[System] DOM read_content request timed out. No response from frontend.`);
          }, 5000);

          const handler = (data: any) => {
            if (data.requestId === sessionId) {
              clearTimeout(timeout);
              socket.off('CHAT_READ_RESULT', handler);
              resolve(`DOM Page Content:\n${data.content}`);
            }
          };
          socket.on('CHAT_READ_RESULT', handler);
        });
      } else if (args.selector) {
         return `Dispatched ${args.action} on ${args.selector} to the browser.`;
      } else {
         return `Dispatched ${args.action} to the browser.`;
      }
    } catch (error: any) {
      return `Failed to dispatch DOM interaction: ${error.message}`;
    }
  }
};
