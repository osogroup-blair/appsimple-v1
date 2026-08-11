import { Socket } from 'socket.io';

export const pageBuilderTool = {
  definition: {
    name: 'page_builder',
    description: 'Advanced page builder tool for generating or modifying React JSX source code, registering queries, and updating stylesheets on the IDE.',
    parameters: {
      type: 'object',
      properties: {
        action: { 
          type: 'string', 
          enum: ['write_code', 'add_query', 'update_styles', 'read_context'],
          description: 'REQUIRED: The operation to perform.'
        },
        transformSource: {
          type: 'string',
          description: 'For write_code: Raw JavaScript string representing the Data Transformation code.'
        },
        returnSource: {
          type: 'string',
          description: 'For write_code: Raw JSX string representing the visual layout/UI.'
        },
        jsxString: {
          type: 'string',
          description: 'Legacy code injection parameter. Prefer returnSource and transformSource.'
        },
        cssString: {
          type: 'string',
          description: 'For update_styles: Raw CSS string to inject into the page.'
        },
        name: { type: 'string', description: 'For add_query: Human-readable name for the query.' },
        model: { type: 'string', description: 'For add_query: The database model to query (e.g., User).' },
        bindTo: { type: 'string', description: 'For add_query: The state key to bind results to.' },
        operation: { type: 'string', description: 'For add_query: The ORM operation (e.g., findMany, findFirst).' },
        parameters: { type: 'object', description: 'For add_query: Hardcoded Prisma where/orderBy arguments.' }
      },
      required: ['action']
    }
  },
  execute: async (args: any, user: any, socket?: Socket, sessionId?: string) => {
    if (!socket) {
      return `[System] Page Builder interaction requires an active web session.`;
    }

    try {
      // Defensive parsing: LLMs sometimes fail inner object mapping or drop action entirely
      let action = args.action;
      
      // Heuristic fallback if LLM omitted 'action'
      if (!action) {
        if (args.returnSource || args.transformSource || args.jsxString) action = 'write_code';
        else if (args.cssString) action = 'update_styles';
        else if (args.model || args.operation) action = 'add_query';
        else action = 'read_context';
      }

      const actionName = `builder_${action}`;
      
      // Consolidate payload from arbitrary outer LLM args
      const payload = {
        ...(args.payload || {}), // In case the LLM wrapped it anyway
        ...args
      };
      
      // Clean up internal properties so frontend gets a clean payload
      delete payload.action;
      delete payload.payload;

      console.log(`[Tool: page_builder] Dispatching ${actionName}`, payload);
      
      socket.emit('CHAT_UI_ACTION', {
        action: actionName,
        payload
      });

      return `Successfully dispatched advanced builder action '${actionName}' to the client IDE. The user's screen has been updated.`;
    } catch (error: any) {
      return `Failed to dispatch builder action: ${error.message}`;
    }
  }
};
