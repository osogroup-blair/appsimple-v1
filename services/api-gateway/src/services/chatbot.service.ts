import { Socket } from 'socket.io';
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';
import prisma from '../db/client';
import { getToolsForAgent, toOpenAiTools, toAnthropicTools, toGeminiTools, executeTool } from './ai-tools/tool-registry';
import { retrieveContext } from './knowledge.service';
import { LlmFactory } from './llm-factory.service';
import { AiProviderType } from '@prisma/client';

// Types
export interface PlatformObject {
  id: string;
  type: string;
  [key: string]: any;
}

export interface ChatContextPayload {
  message: string;
  sessionId?: string;
  agentId?: string;
  pageId?: string;
  route?: string;
  platformObjects?: PlatformObject[];
  uiState?: any;
  interactiveElements?: string;
  agentMeta?: {
    systemInstructions?: string;
    allowedDelegationAgents?: string[];
    [key: string]: any;
  };
  availableActions?: Array<{ id: string; label: string; description: string }>;
  provider?: 'openai' | 'anthropic' | 'gemini' | 'open_source';
  model?: string;
  apiKeys?: {
    openai?: string;
    anthropic?: string;
    gemini?: string;
    open_source?: string;
  };
  isTest?: boolean;
}

export function handleChatConnection(socket: Socket) {
  socket.on('CHAT_MESSAGE', async (payload: ChatContextPayload) => {
    try {
      const user = (socket as any).user;
      const { 
        message, 
        pageId, 
        route, 
        platformObjects,
        agentId,
        agentMeta,
        availableActions
      } = payload;

      let provider = payload.provider as string | undefined;
      let model = payload.model as string | undefined;
      let agentSystemPrompt = '';
      let agentApiKey: string | null = null;
      let agent: any = null;

      if (!agentId) {
        // Try to fetch system default if none provided
        const defaultAgent = await prisma.aiAgent.findFirst({
           where: { isSystemDefault: true, isActive: true }
        });
        if (defaultAgent) agentId = defaultAgent.id;
      }

      if (agentId) {
        agent = await prisma.aiAgent.findUnique({ where: { id: agentId } });
        if (agent) {
          provider = agent.provider.toLowerCase();
          model = agent.model;
          agentSystemPrompt = agent.systemPrompt + '\n\n---\n';
          if (agent.customApiKeys && typeof agent.customApiKeys === 'object') {
             agentApiKey = (agent.customApiKeys as any)[provider.toUpperCase()] || null;
          }
        } else {
          console.warn(`[Chatbot] Agent ${agentId} not found. Falling back to default routing.`);
        }
      }

      // If no provider resolved from payload or agent, find the first active configured provider
      if (!provider) {
        const activeConfig = await prisma.aiProviderConfig.findFirst({
           where: { isActive: true },
           orderBy: { createdAt: 'desc' }
        });
        provider = activeConfig?.provider.toLowerCase() || 'openai';
        model = activeConfig?.defaultModel || 'gpt-4o';
      }

      // Ensure provider is a string representation for map lookup
      const resolvedProvider = provider.toLowerCase();

      // ─── Fetch Global Provider Config Key as Fallback ──────────────────
      let globalProviderKey: string | null = null;
      try {
        const strictProviderMap: Record<string, AiProviderType> = {
          openai: AiProviderType.OPENAI,
          gemini: AiProviderType.GEMINI,
          anthropic: AiProviderType.ANTHROPIC,
          open_source: AiProviderType.OPEN_SOURCE
        };
        const enumType = strictProviderMap[resolvedProvider];
        if (enumType) {
          const config = await LlmFactory.getConfig(enumType);
          globalProviderKey = config?.apiKey || null;
        }
      } catch (err) {
        console.error('[Chatbot] Failed to fetch global provider config from Factory:', err);
      }

      console.log(`[Chatbot] Received message from ${user?.id} via ${resolvedProvider} (${model})`);
      console.log(`[Chatbot Context] Page: ${pageId}, Route: ${route}, Objects: ${platformObjects?.length || 0}`);

      // ─── Get tools from the centralized registry ─────────────────────────
      const isReadOnly = agentId ? !!(await prisma.aiAgent.findUnique({ where: { id: agentId } }) as any)?.readOnly : false;
      const registryTools = await getToolsForAgent({ agentId, readOnly: isReadOnly });

      // ─── RAG: Retrieve relevant knowledge context ────────────────────────
      let knowledgeContext = '';
      try {
        const allowedSources = agent?.allowedKnowledge || [];
        
        // ONLY perform vector search if this agent is explicitly granted knowledge sources
        if (allowedSources.length > 0) {
          const contextChunks = await retrieveContext(message, 5, allowedSources);
          if (contextChunks.length > 0) {
            knowledgeContext = `\n\n--- RETRIEVED KNOWLEDGE (from your business database) ---\n${contextChunks.join('\n\n')}\n--- END KNOWLEDGE ---\n`;
          }
        } else {
          console.log(`[RAG] Skipping vector search. Agent has no configured knowledge sources.`);
        }
      } catch (err: any) {
        // RAG is optional — if pgvector isn't installed, silently skip
        console.log('[RAG] Retrieval skipped:', err.message);
      }

      // ─── Short-Term Memory: Session & History Management ─────────────────
      let activeSessionId = payload.sessionId;
      let chatHistory: any[] = [];
      let responseMessageId: string | undefined;
      
      const sessionModel = payload.isTest ? prisma.aiTestChatSession : prisma.aiChatSession;
      const messageModel = payload.isTest ? prisma.aiTestChatMessage : prisma.aiChatMessage;

      if (activeSessionId) {
        const session = await (sessionModel as any).findUnique({ 
          where: { id: activeSessionId }, 
          include: { messages: { orderBy: { createdAt: 'asc' } } } 
        });
        if (session) {
          chatHistory = session.messages.map((m: any) => {
            const base: any = { role: m.role, content: m.content };
            if (m.role === 'assistant' && m.toolCalls) base.tool_calls = m.toolCalls;
            if (m.role === 'tool' && m.toolCalls?.id) base.tool_call_id = m.toolCalls.id;
            return base;
          });
        } else {
          activeSessionId = undefined; // Session not found, create new
        }
      }

      if (!activeSessionId) {
        const newSession = await (sessionModel as any).create({
          data: {
            title: `Chat with ${agent?.name || 'Gateway Agent'}`,
            userId: user?.id,
            agentId: agentId || null,
            metadata: { route, pageId, initialMessage: message, isTest: payload.isTest }
          }
        });
        activeSessionId = newSession.id;
      }

      // Save the incoming user message to memory
      await (messageModel as any).create({
        data: {
          sessionId: activeSessionId!,
          role: 'user',
          content: message
        }
      });

      let dataLandscapeContext = '';
      try {
          const { fetchAppDataModels } = await import('../controllers/data-model.controller');
          const models = await fetchAppDataModels(user?.tenantId);
          dataLandscapeContext = `\n--- APP DATA MODEL LANDSCAPE (Source of Truth) ---\nThe following JSON defines all rigid Database Models (CORE) and fluid Custom Schemas (SPOKE) available in this Application environment:\n${JSON.stringify(models)}\n--- END DATA LANDSCAPE ---\n`;
      } catch (e) { console.error('[Chatbot] Failed to fetch data landscape', e); }

      // ─── Build system prompt with context ────────────────────────────────
      const interactiveElements = payload.interactiveElements || '';
      const systemPrompt = `${agentSystemPrompt}You are the Gateway Chatbot, a context-aware AI assistant.
Current User ID: ${user?.id}
User Role: ${user?.role || 'Customer'}
Current App Route: ${route || 'Unknown'}
Platform Objects in view: ${JSON.stringify(platformObjects || [])}
UI State: ${JSON.stringify(payload.uiState || {})}
${dataLandscapeContext}
${interactiveElements ? `
--- INTERACTIVE PAGE ELEMENTS ---
The following is a pipe-delimited snapshot of interactive elements on the current page. Each line represents one element.
You can use dom_click, dom_fill, dom_select, dom_toggle, and dom_scroll tools to interact with these elements using their CSS selector (the first column).
${interactiveElements}
--- END INTERACTIVE ELEMENTS ---
` : ''}
${knowledgeContext}
${agentMeta?.systemInstructions ? `
--- PAGE-SPECIFIC INSTRUCTIONS (from page admin) ---
${agentMeta.systemInstructions}
--- END PAGE INSTRUCTIONS ---
` : ''}
${availableActions && availableActions.length > 0 ? `
--- AVAILABLE PAGE ACTIONS ---
The following actions are registered by this page and can be triggered:
${availableActions.map(a => `- ${a.id}: ${a.label} — ${a.description}`).join('\n')}
--- END PAGE ACTIONS ---
` : ''}
${agentMeta?.allowedDelegationAgents !== undefined && agentMeta.allowedDelegationAgents.length > 0 ? `
--- DELEGATION SCOPE ---
On this page, you are restricted to delegating ONLY to these agent IDs:
${JSON.stringify(agentMeta.allowedDelegationAgents)}
When calling list_available_agents, you MUST pass { allowedAgentIds: ${JSON.stringify(agentMeta.allowedDelegationAgents)} }
--- END DELEGATION SCOPE ---
` : ''}
IMPORTANT SECURITY RULES:
- You have access to tools that can read and modify the database.
- All mutations are Zod-validated and security-sensitive fields are automatically blocked.
- The current user's identity is enforced server-side. You cannot act on behalf of other users.
- If a tool returns a validation error, correct your arguments and retry.
- When using DOM tools, always use the exact CSS selector from the interactive elements list.
- After filling inputs or clicking buttons, you may want to use dom_scan to see updated page state.
`;

      let responseText = '';
      
      // Shared Telemetry Trackers
      const startTime = Date.now();
      let totalPromptTokens = 0;
      let totalCompletionTokens = 0;
      const toolsInvoked: string[] = [];
      let rawRequestLog: any = null;

      // ═══════════════════════════════════════════════════════════════════════
      // OPENAI & OPEN SOURCE (COMPATIBLE ENDPOINTS)
      // ═══════════════════════════════════════════════════════════════════════
      if (resolvedProvider === 'openai' || resolvedProvider === 'open_source') {
        let openai: OpenAI;
        
        if (resolvedProvider === 'openai') {
          const apiKey = agentApiKey || payload.apiKeys?.openai || globalProviderKey || process.env.OPENAI_API_KEY;
          if (!apiKey) throw new Error("OpenAI API Key is missing. Add it in AI Settings or provide it via Agent BYOK.");
          openai = await LlmFactory.getOpenAI(apiKey);
        } else {
          const apiKey = agentApiKey || payload.apiKeys?.open_source || globalProviderKey || 'open-source-dummy-key';
          openai = await LlmFactory.getOpenSource(undefined, apiKey);
        }
        
        // Tools are now exclusively sourced from the Tool Registry (including composites)
        const tools = toOpenAiTools(registryTools);

        let messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
          { role: 'system', content: systemPrompt },
          ...chatHistory,
          { role: 'user', content: message }
        ];
        rawRequestLog = [...messages];

        let requiresAction = true;
        let finalContent = '';

        while (requiresAction) {
          const completion = await openai.chat.completions.create({
            model, messages, tools, tool_choice: "auto"
          });

          if (completion.usage) {
             totalPromptTokens += completion.usage.prompt_tokens;
             totalCompletionTokens += completion.usage.completion_tokens;
          }

          const responseMessage = completion.choices[0].message;
          messages.push(responseMessage);

          if (responseMessage.tool_calls) {
            await (messageModel as any).create({
              data: {
                sessionId: activeSessionId!,
                role: 'assistant',
                content: responseMessage.content || '',
                toolCalls: responseMessage.tool_calls as any
              }
            });

            for (const toolCall of responseMessage.tool_calls) {
              if (toolCall.type !== 'function') continue;
              toolsInvoked.push(toolCall.function.name);

              const args = JSON.parse(toolCall.function.arguments);
              console.log(`[Chatbot] Tool Call: ${toolCall.function.name}`, JSON.stringify(args));
              
              const { result } = await executeTool(toolCall.function.name, args, user, socket, activeSessionId);

              messages.push({
                role: 'tool',
                tool_call_id: toolCall.id,
                content: result
              });

              await (messageModel as any).create({
                 data: {
                    sessionId: activeSessionId!,
                    role: 'tool',
                    content: result,
                    toolCalls: { id: toolCall.id } as any
                 }
              });
            }
          } else {
            requiresAction = false;
            finalContent = responseMessage.content || '';
            
            await (messageModel as any).create({
              data: {
                sessionId: activeSessionId!,
                role: 'assistant',
                content: finalContent
              }
            });
          }
        }
        responseText = finalContent;
      } 

      // ═══════════════════════════════════════════════════════════════════════
      // ANTHROPIC PROVIDER
      // ═══════════════════════════════════════════════════════════════════════
      else if (resolvedProvider === 'anthropic') {
        const apiKey = agentApiKey || payload.apiKeys?.anthropic || globalProviderKey || process.env.ANTHROPIC_API_KEY;
        if (!apiKey) throw new Error("Anthropic API Key is missing. Add it in AI Settings or provide it via Agent BYOK.");
        
        const anthropic = await LlmFactory.getAnthropic(apiKey);

        // Tools are now exclusively sourced from the Tool Registry
        const tools = toAnthropicTools(registryTools);

        // Best effort text extraction for Anthropic (to maintain thread state without complex tuple mapping)
        const anthropicHistory = chatHistory
           .filter(h => h.role === 'user' || h.role === 'assistant')
           .map(h => ({ role: h.role, content: h.content }));

        let messages: Anthropic.MessageParam[] = [
          ...anthropicHistory,
          { role: 'user', content: message }
        ];
        rawRequestLog = [...messages];

        let requiresAction = true;
        let finalContent = '';

        while (requiresAction) {
          const completion = await anthropic.messages.create({
            model, max_tokens: 4096, system: systemPrompt, messages, tools
          });
          
          totalPromptTokens += completion.usage.input_tokens;
          totalCompletionTokens += completion.usage.output_tokens;

          messages.push({ role: 'assistant', content: completion.content });

          const toolCalls = completion.content.filter((c): c is Anthropic.ToolUseBlock => c.type === 'tool_use');
          
          if (toolCalls.length > 0) {
            await (messageModel as any).create({
              data: { sessionId: activeSessionId!, role: 'assistant', content: '', toolCalls: toolCalls as any }
            });

            const toolResults: Anthropic.ToolResultBlockParam[] = [];

            for (const toolCall of toolCalls) {
              toolsInvoked.push(toolCall.name);
              const args = toolCall.input as any;
              console.log(`[Chatbot] Anthropic Tool: ${toolCall.name}`, JSON.stringify(args));
              
              const { result } = await executeTool(toolCall.name, args, user, socket, activeSessionId);

              toolResults.push({
                type: 'tool_result',
                tool_use_id: toolCall.id,
                content: result
              });
            }

            messages.push({ role: 'user', content: toolResults });
          } else {
            requiresAction = false;
            const textContent = completion.content.find(c => c.type === 'text') as Anthropic.TextBlock;
            finalContent = textContent ? textContent.text : '';

            const dbMsg = await (messageModel as any).create({
              data: { sessionId: activeSessionId!, role: 'assistant', content: finalContent }
            });
            responseMessageId = dbMsg.id;
          }
        }
        responseText = finalContent;
      }

      // ═══════════════════════════════════════════════════════════════════════
      // GEMINI PROVIDER
      // ═══════════════════════════════════════════════════════════════════════
      else if (resolvedProvider === 'gemini') {
        const apiKey = agentApiKey || payload.apiKeys?.gemini || globalProviderKey || process.env.GEMINI_API_KEY;
        if (!apiKey) throw new Error("Google Gemini API Key is missing. Add it in AI Settings or provide it via Agent BYOK.");
        
        const genAI = await LlmFactory.getGemini(apiKey);

        // Tools are now exclusively sourced from the Tool Registry
        const allFunctionDeclarations = toGeminiTools(registryTools)[0]?.functionDeclarations || [];
        let geminiTools: any = undefined;
        if (allFunctionDeclarations.length > 0) {
            geminiTools = [{ functionDeclarations: allFunctionDeclarations }];
        }

        const geminiModel = genAI.getGenerativeModel({ 
            model, 
            systemInstruction: systemPrompt,
            tools: geminiTools
        });

        const history: any[] = chatHistory.map(h => {
             if (h.role === 'user') return { role: 'user', parts: [{ text: h.content }] };
             if (h.role === 'assistant') return { role: 'model', parts: [{ text: h.content }] };
             // Note: Tool interactions from previous history are typically stripped for simple context windows
             return null;
        }).filter(Boolean);

        const chatSession = geminiModel.startChat({ history });
        rawRequestLog = { message, toolsConfigured: allFunctionDeclarations.map((t: any) => t.name) };
        
        let result = await chatSession.sendMessage(message);
        let requiresAction = true;
        let finalContent = '';

        while (requiresAction) {
           const functionCalls = result.response.functionCalls();
           if (functionCalls && functionCalls.length > 0) {
               const functionResponses: any[] = [];
               
               for (const call of functionCalls) {
                   toolsInvoked.push(call.name);
                   console.log(`[Chatbot] Gemini Tool Call: ${call.name}`, JSON.stringify(call.args));
                   
                   const { result: toolStrResult } = await executeTool(call.name, call.args, user, socket, activeSessionId);

                   await (messageModel as any).create({
                      data: {
                         sessionId: activeSessionId!,
                         role: 'tool',
                         content: toolStrResult,
                         toolCalls: { name: call.name, args: call.args } as any
                      }
                   });

                   let parsedResult = toolStrResult;
                   try { parsedResult = JSON.parse(toolStrResult); } catch(e: any) {}

                   functionResponses.push({
                      functionResponse: {
                         name: call.name,
                         response: { result: parsedResult }
                      }
                   });
               }
               result = await chatSession.sendMessage(functionResponses);
           } else {
               requiresAction = false;
               finalContent = result.response.text();

               const dbMsg = await (messageModel as any).create({
                  data: { sessionId: activeSessionId!, role: 'assistant', content: finalContent }
               });
               responseMessageId = dbMsg.id;
           }
        }
        responseText = finalContent;
      }
      else {
        throw new Error(`Unsupported provider: ${resolvedProvider}`);
      }

      // Background telemetry logging
      if (!payload.isTest) {
        prisma.aiInvocationLog.create({
          data: {
             sessionId: activeSessionId!,
             agentId: agentId || null,
             durationMs: Date.now() - startTime,
             promptTokens: totalPromptTokens,
             completionTokens: totalCompletionTokens,
             toolsInvoked: toolsInvoked,
             rawRequest: rawRequestLog,
             rawResponse: { content: responseText }
          }
        }).catch((e: any) => console.error("[Chatbot] Telemetry error:", e.message));
      } else {
        socket.emit('CHAT_TELEMETRY', {
          durationMs: Date.now() - startTime,
          promptTokens: totalPromptTokens,
          completionTokens: totalCompletionTokens,
          toolsInvoked: toolsInvoked
        });
      }

      socket.emit('CHAT_RESPONSE', {
        text: responseText,
        sessionId: activeSessionId,
        messageId: responseMessageId,
        originalMessage: message,
        timestamp: new Date().toISOString()
      });

    } catch (error: any) {
      console.error('[Chatbot Error]', error);
      socket.emit('CHAT_ERROR', { error: error.message || 'Failed to process chat message' });
    }
  });
}
