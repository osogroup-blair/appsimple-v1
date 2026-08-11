import { Socket } from 'socket.io';
import prisma from '../../db/client';
import axios from 'axios';
import * as crypto from 'crypto';
import { interpolateJSON } from '../../utils/prop-interpolator';
import { WorkflowOrchestrator } from '../workflow-orchestrator.service';

// ─── Import internal tools ────────────────────────────────────────────────────────
import * as ManageRecordTool from './manage-record.tool';
import * as ListAvailableAgentsTool from './list-available-agents.tool';
import * as TransferConversationTool from './transfer-conversation.tool';
import * as DelegateBackgroundTaskTool from './delegate-background-task.tool';
import * as ExecuteWorkflowTool from './execute-workflow.tool';
import { domInteractTool } from './dom-interact.tool';
import { pageBuilderTool } from './page-builder.tool';
import { cmsBuilderTool } from './cms-builder.tool';
import { updateUiStateTool } from './update-ui-state.tool';
import { pageContextReaderTool } from './page-context-reader.tool';
import { manageSpokeObject } from './spoke-object.tool';
import { createSpokePageTool } from './create-spoke-page.tool';
import { updateSpokePageContentTool } from './update-spoke-page-content.tool';

// ─── Tool Interface ──────────────────────────────────────────────────────────
export interface AiTool {
  definition: {
    name: string;
    description: string;
    parameters: Record<string, any>;
  };
  execute: (rawArgs: unknown, user: { id: string; role?: string }, socket?: Socket, sessionId?: string) => Promise<any>;
  isMutation: boolean;
}

// ─── Master Registry ─────────────────────────────────────────────────────────
const ALL_TOOLS: AiTool[] = [
  { definition: ManageRecordTool.definition, execute: ManageRecordTool.execute, isMutation: true },
  { definition: ListAvailableAgentsTool.definition, execute: ListAvailableAgentsTool.execute, isMutation: false },
  { definition: TransferConversationTool.definition, execute: TransferConversationTool.execute, isMutation: false },
  { definition: DelegateBackgroundTaskTool.definition, execute: DelegateBackgroundTaskTool.execute, isMutation: false },
  { definition: ExecuteWorkflowTool.definition, execute: ExecuteWorkflowTool.execute, isMutation: true },
  { definition: domInteractTool.definition, execute: domInteractTool.execute, isMutation: false },
  { definition: pageBuilderTool.definition, execute: pageBuilderTool.execute, isMutation: false },
  { definition: cmsBuilderTool.definition, execute: cmsBuilderTool.execute, isMutation: false },
  { definition: updateUiStateTool.definition, execute: updateUiStateTool.execute, isMutation: false },
  { definition: pageContextReaderTool.definition, execute: pageContextReaderTool.execute, isMutation: false },
  manageSpokeObject,
  { definition: createSpokePageTool.definition, execute: createSpokePageTool.execute, isMutation: true },
  { definition: updateSpokePageContentTool.definition, execute: updateSpokePageContentTool.execute, isMutation: false },
];

/**
 * Returns the tools available for a given agent configuration.
 * Fetches dynamic tools and connector definitions from database.
 */
export async function getToolsForAgent(options?: { agentId?: string; readOnly?: boolean }): Promise<AiTool[]> {
  let dbTools: any[] = [];
  
  if (options?.agentId) {
    const grants = await prisma.aiToolGrant.findMany({
      where: { agentId: options.agentId },
      include: { tool: true }
    });
    dbTools = grants.map((g: any) => g.tool).filter((t: any) => t.isActive);
  } else {
    // Fallback: get all active tools if no agent is specified
    dbTools = await prisma.aiTool.findMany({ where: { isActive: true } });
  }

  // Ensure ALL agents get dom_interact (system default)
  if (!dbTools.some((t: any) => t.name === 'dom_interact')) {
    const sysInteract = await prisma.aiTool.findUnique({ where: { name: 'dom_interact' } });
    if (sysInteract) dbTools.push(sysInteract);
  }
  
  if (!dbTools.some((t: any) => t.name === 'update_ui_state')) {
    const sysUiState = await prisma.aiTool.findUnique({ where: { name: 'update_ui_state' } });
    if (sysUiState) dbTools.push(sysUiState);
  }

  if (!dbTools.some((t: any) => t.name === 'page_context_reader')) {
    const sysReader = await prisma.aiTool.findUnique({ where: { name: 'page_context_reader' } });
    if (sysReader) dbTools.push(sysReader);
  }

  if (options?.readOnly) {
    dbTools = dbTools.filter((t: any) => !t.isMutation);
  }

  const mappedTools: AiTool[] = dbTools.map((t: any) => {
    return {
      definition: {
        name: t.name,
        description: t.description || t.displayName,
        parameters: (t.inputSchema as any) || { type: 'object', properties: {} }
      },
      isMutation: t.isMutation,
      execute: async () => ({ success: true }) // Execution handled dynamically by executeTool
    };
  });

  return mappedTools;
}

/**
 * Converts internal tool definitions to the OpenAI function-calling format.
 */
export function toOpenAiTools(tools: AiTool[]): any[] {
  return tools.map((t: AiTool) => ({
    type: "function",
    function: {
      name: t.definition.name,
      description: t.definition.description,
      parameters: t.definition.parameters
    }
  }));
}

/**
 * Converts internal tool definitions to the Anthropic tool format.
 */
export function toAnthropicTools(tools: AiTool[]): any[] {
  return tools.map((t: AiTool) => ({
    name: t.definition.name,
    description: t.definition.description,
    input_schema: t.definition.parameters
  }));
}

/**
 * Converts internal tool definitions to the Google Gemini function-calling format.
 * Maps standard JSON Schema to Gemini's uppercase Type expectations.
 */
export function toGeminiTools(tools: AiTool[]): any[] {
  const mapSchemaType = (schema: any): any => {
    if (!schema) return undefined;
    const mapped = { ...schema };
    if (mapped.type) {
      mapped.type = String(mapped.type).toUpperCase();
    }
    if (mapped.properties) {
      const newProps: any = {};
      for (const key in mapped.properties) {
        newProps[key] = mapSchemaType(mapped.properties[key]);
      }
      mapped.properties = newProps;
    }
    if (mapped.items) {
      mapped.items = mapSchemaType(mapped.items);
    }
    return mapped;
  };

  const functionDeclarations = tools.map((t: AiTool) => ({
    name: t.definition.name,
    description: t.definition.description,
    parameters: mapSchemaType(t.definition.parameters)
  }));

  return functionDeclarations.length > 0 ? [{ functionDeclarations }] : [];
}

/**
 * Looks up a tool by name and executes it with Zod validation.
 * Supports legacy INTERNAL tools, UI Actions, and dynamic CONNECTOR-backed tools.
 */
export async function executeTool(
  toolName: string,
  rawArgs: unknown,
  user: { id: string; role?: string },
  socket: Socket,
  sessionId?: string
): Promise<{ result: string; isMutation: boolean }> {
  
  // Intercept Agent Handoffs
  if (toolName === 'transfer_conversation') {
    const args = typeof rawArgs === 'string' ? JSON.parse(rawArgs) : (rawArgs as any);
    if (sessionId && args.targetAgentId) {
      // 1. Update the database session immediately
      await prisma.aiChatSession.update({
        where: { id: sessionId },
        data: { agentId: args.targetAgentId }
      });
      // 2. Lookup new agent details
      const targetAgent = await prisma.aiAgent.findUnique({ where: { id: args.targetAgentId } });
      // 3. Fire WebSocket to update UI
      socket.emit('CHAT_AGENT_TRANSFERRED', { 
        agentId: args.targetAgentId, 
        agentName: targetAgent?.name, 
        reason: args.reason 
      });
    }
    return { result: JSON.stringify({ success: true, message: `Transferred successfully to ${args.targetAgentId}. The system will now reroute.` }), isMutation: false };
  }

  // 1. Check if it's an internal tool from the master registry
  // This now includes dom_interact, page_builder, and cms_builder natively
  const internalTool = ALL_TOOLS.find(t => t.definition.name === toolName);
  
  if (internalTool) {
    const result = await internalTool.execute(rawArgs, user, socket, sessionId);
    const resultStr = typeof result === 'string' ? result : JSON.stringify(result);

      if (internalTool.isMutation && typeof result === 'object' && result?.success) {
        const args = typeof rawArgs === 'object' ? rawArgs as any : {};
        const payload = { 
          model: args.model, 
          action: toolName === 'update_record' ? 'UPDATE' : 'CREATE',
          id: args.id || result.data?.id,
          initiatorId: user.id
        };
        socket?.emit?.('DATA_CHANGED', payload);
        socket?.broadcast?.emit?.('DATA_CHANGED', payload);
      }
    return { result: resultStr, isMutation: internalTool.isMutation };
  }

  // 3. Dynamic Database Tool (HTTP Proxy / Connector / Workflow)
  const dbTool = await prisma.aiTool.findUnique({
    where: { name: toolName },
    include: { connector: { include: { environments: true } } }
  });

  if (!dbTool || !dbTool.isActive) {
    return { result: JSON.stringify({ error: `Unknown or inactive tool: ${toolName}` }), isMutation: false };
  }

  // 3a. WORKFLOW-type tools — invoke the Workflow Orchestrator directly
  if (dbTool.toolType === 'WORKFLOW') {
    const workflowId = (dbTool as any).workflowId;
    if (!workflowId) {
      return { result: JSON.stringify({ error: 'Workflow tool is missing a linked workflowId.' }), isMutation: false };
    }

    const workflow = await prisma.aiWorkflow.findUnique({
      where: { id: workflowId },
      include: { versions: { orderBy: { createdAt: 'desc' as const }, take: 1 } }
    });

    if (!workflow || !workflow.versions[0]) {
      return { result: JSON.stringify({ error: 'Linked workflow not found or has no versions.' }), isMutation: false };
    }

    const version = workflow.versions[0];
    const logId = crypto.randomUUID();
    const argsObj = typeof rawArgs === 'string' ? JSON.parse(rawArgs) : (rawArgs as any);

    await prisma.aiExecutionLog.create({
      data: {
        id: logId,
        workflowId: workflow.id,
        workflowVersionId: version.id,
        status: 'RUNNING',
        payloadIn: argsObj
      }
    });

    try {
      const context = await WorkflowOrchestrator.executeWorkflowVersion(
        logId, workflow.id, version.id, version.definitionJson, argsObj
      );
      return { result: JSON.stringify({ success: true, executionLogId: logId, data: context }), isMutation: dbTool.isMutation };
    } catch (err: any) {
      return { result: JSON.stringify({ success: false, executionLogId: logId, error: err.message }), isMutation: dbTool.isMutation };
    }
  }

  // 3b. HTTP_PROXY / CONNECTOR tools
  if (dbTool.toolType === 'HTTP_PROXY' || dbTool.toolType === 'CONNECTOR') {
    if (!dbTool.connector) {
      return { result: JSON.stringify({ error: 'Tool missing connector configuration.' }), isMutation: false };
    }
    
    // Default to DEVELOPMENT env for sandbox executions
    const envConfig = dbTool.connector.environments.find((e: any) => e.environment === 'DEVELOPMENT');
    if (!envConfig) {
      return { result: JSON.stringify({ error: 'No development environment configured on connector.' }), isMutation: false };
    }

    const argsObj = typeof rawArgs === 'string' ? JSON.parse(rawArgs) : (rawArgs as any);
    const filledPath = interpolateJSON({ path: dbTool.endpointPath || '' }, argsObj).path;
    const url = `${envConfig.baseUrl}${filledPath}`;
    
    const headers: any = { 'Content-Type': 'application/json' };
    if (envConfig.staticHeaders) {
      Object.assign(headers, typeof envConfig.staticHeaders === 'string' ? JSON.parse(envConfig.staticHeaders) : envConfig.staticHeaders);
    }

    try {
      const response = await axios({
        method: dbTool.httpMethod as string,
        url,
        headers,
        data: (dbTool.httpMethod !== 'GET' && dbTool.httpMethod !== 'DELETE') ? argsObj : undefined,
        params: (dbTool.httpMethod === 'GET' || dbTool.httpMethod === 'DELETE') ? argsObj : undefined,
        timeout: 10000
      });
      return { result: JSON.stringify({ success: true, data: response.data }), isMutation: dbTool.isMutation };
    } catch (err: any) {
      return { 
        result: JSON.stringify({ 
          error: 'External Integration API failure', 
          status: err.response?.status, 
          details: err.response?.data || err.message 
        }), 
        isMutation: dbTool.isMutation 
      };
    }
  }

  return { result: JSON.stringify({ error: `Tool execution fallback reached for: ${toolName}` }), isMutation: false };
}
