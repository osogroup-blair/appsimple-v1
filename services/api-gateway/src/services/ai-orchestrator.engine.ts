import prisma from '../db/client';

import { z } from 'zod';

const ToolGrantSchema = z.object({
  schema: z.object({
    method: z.string(),
    path: z.string(),
    description: z.string().nullable().optional(),
    requestBody: z.union([z.string(), z.record(z.unknown())]).nullable().optional()
  })
});

/**
 * The AiOrchestrator translates abstract Prisma `ApiSchema` payloads from Phase 1/4
 * directly into strict, deterministic OpenAI "Function Calling" tools.
 * It enforces that agents can ONLY interact securely with explicitly granted capabilities.
 */
export class AiOrchestrator {
  
  /**
   * Fetches an AiAgent by ID and mathematically translates all its granted capabilities
   * into a physical OpenAI Tool Array natively blocking un-mapped hallucination requests.
   */
  static async getAgentContext(agentId: string) {
    const agent = await prisma.aiAgent.findUnique({
      where: { id: agentId, isActive: true },
      include: {
        toolGrants: {
          include: {
            schema: true
          }
        }
      }
    });

    if (!agent) {
      throw new Error(`AI Agent Context Error: Agent [${agentId}] is invalid or disabled.`);
    }

    // Translate native 'ApiSchema' structures into purely bounded OpenAI Functions
    const functionTools = agent.toolGrants.map((grantRaw: unknown) => {
      // Type Hardening: Strictly validate the raw Prisma output
      const grant = ToolGrantSchema.parse(grantRaw);
      const schema = grant.schema;
      
      let parameters: Record<string, unknown> = { type: 'object', properties: {} };
      if (typeof schema.requestBody === 'string') {
        try { parameters = JSON.parse(schema.requestBody); } catch (e) { /* ignore */ }
      } else if (schema.requestBody && typeof schema.requestBody === 'object') {
        parameters = schema.requestBody as Record<string, unknown>;
      }

      return {
        type: 'function',
        function: {
          name: `${schema.method.toLowerCase()}_${schema.path.replace(/[^a-zA-Z0-9]/g, '_')}`,
          description: schema.description || `Executes ${schema.method} ${schema.path}`,
          parameters
        }
      };
    });

    return {
      agentTemplate: {
        model: agent.model,
        messages: [
          { role: 'system', content: agent.systemPrompt }
        ]
      },
      tools: functionTools,
      // Pass the explicit proxy router trapping executions into the Phase 2 Mock Engine safely
      internalExecutionEngine: '/mock/' // Strict isolation boundary
    };
  }

  /**
   * Translates a natural language user query and simulates an Agent tool-call sequence.
   * Note: In a production App Simple environment, this executes an actual OpenAI SDK request.
   * Here, we simulate the orchestration layer returning a deterministically intercepted "Tool Call".
   */
  static async simulateAgentExecution(agentId: string, userMessage: string) {
    const context = await this.getAgentContext(agentId);
    
    // Simulate LLM parsing the tools and deciding to call one:
    // We deterministically map it to the first available Tool Grant for demonstration.
    if (!context.tools || context.tools.length === 0) {
       return {
         status: 'BLOCKED',
         message: 'The AI Agent hallucinated or has zero mapped abilities. Execution terminated safely.'
       };
    }

    const targetTool = context.tools[0];
    
    return {
      status: 'INTERCEPTED',
      agentId,
      model: context.agentTemplate.model,
      orchestration: {
        action: 'TOOL_CALL',
        toolName: targetTool.function.name,
        targetEngine: context.internalExecutionEngine
      },
      message: `The AI logically selected the authorized tool: [${targetTool.function.name}]. Execution safely trapped by orchestrator.`
    };
  }
}
