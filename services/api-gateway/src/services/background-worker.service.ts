import prisma from '../db/client';
import { getIO } from '../ws/index';
import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { executeTool, getToolsForAgent, toOpenAiTools, toGeminiTools } from './ai-tools/tool-registry';

export class BackgroundWorkerService {
  private static timer: NodeJS.Timeout;
  private static isRunning = false;

  public static initialize() {
    console.log('[BackgroundWorker] Initialized AI queue poller.');
    // Poll every 10 seconds
    this.timer = setInterval(() => {
      this.pollQueue().catch(e => console.error('[BackgroundWorker] Error in poll wrapper:', e.message));
    }, 10000);
  }

  private static async pollQueue() {
    if (this.isRunning) return; // Prevent overlapping runs
    this.isRunning = true;

    let processingTaskId: string | null = null;

    try {
      // Find one queued task
      const task = await prisma.aiBackgroundTask.findFirst({
        where: { status: 'QUEUED' },
        orderBy: { createdAt: 'asc' },
        include: { agent: true, session: true }
      });

      if (!task) {
        this.isRunning = false;
        return;
      }

      processingTaskId = task.id;

      // Claim it
      await prisma.aiBackgroundTask.update({
        where: { id: task.id },
        data: { status: 'RUNNING' }
      });

      console.log(`[BackgroundWorker] Processing Task ${task.id} via Agent ${task.agent.name}`);
      const payload = task.taskPayload as any;

      // Mock socket for headless tools
      let io: any;
      try { io = getIO(); } catch(e) {} // May fail if io not ready, use dummy if so
      
      const mockSocket = {
        emit: (evt: string, data: any) => io?.emit(evt, data),
        broadcast: { emit: (evt: string, data: any) => io?.emit(evt, data) }
      };

      const registryTools = await getToolsForAgent({ agentId: task.agentId, readOnly: task.agent.readOnly });

      let dataLandscapeContext = '';
      try {
          let tId: string | undefined = undefined;
          if (task.session?.userId) {
              const u = await prisma.user.findUnique({ where: { id: task.session.userId } });
              tId = u?.tenantId || undefined;
          }
          const { fetchAppDataModels } = await import('../controllers/data-model.controller');
          const models = await fetchAppDataModels(tId);
          dataLandscapeContext = `\n--- APP DATA MODEL LANDSCAPE (Source of Truth) ---\nThe following JSON defines all Database Models (CORE) and Custom Schemas (SPOKE) available in this Application environment:\n${JSON.stringify(models)}\n--- END DATA LANDSCAPE ---\n`;
      } catch(e) {}

      const systemPrompt = `${task.agent.systemPrompt}\n\nYou are running autonomously in the background to complete a task. You do not have direct user interaction, so execute your tools and return your final analysis or confirmation.\nTASK SPECIFICATION:\n${payload.taskDescription}${dataLandscapeContext}`;
      
      let finalResponse = '';

      if (task.agent.provider.toLowerCase() === 'openai') {
         const apiKey = process.env.OPENAI_API_KEY;
         if (!apiKey) throw new Error("OpenAI API Key is missing");
         const openai = new OpenAI({ apiKey });
         const tools = toOpenAiTools(registryTools);
         const messages: any[] = [{ role: 'system', content: systemPrompt }];
         
         let actionNeeded = true;
         while(actionNeeded) {
            const completion = await openai.chat.completions.create({
                model: task.agent.model || 'gpt-4o',
                messages, 
                tools: tools.length > 0 ? tools : undefined,
                tool_choice: tools.length > 0 ? "auto" : undefined
            });
            const msg = completion.choices[0].message;
            messages.push(msg);
            
            if (msg.tool_calls && msg.tool_calls.length > 0) {
                for (const call of msg.tool_calls) {
                    if (call.type !== 'function') continue;
                    const args = JSON.parse(call.function.arguments);
                    console.log(`[BackgroundWorker] Executing OpenAI tool ${call.function.name}`);
                    const { result } = await executeTool(call.function.name, args, { id: 'SYSTEM' }, mockSocket as any, task.sessionId || undefined);
                    messages.push({ role: 'tool', tool_call_id: call.id, content: result });
                }
            } else {
                actionNeeded = false;
                finalResponse = msg.content || '';
            }
         }
      } 
      else {
         // Fallback to Gemini
         const apiKey = process.env.GEMINI_API_KEY;
         if (!apiKey) throw new Error("Gemini API Key missing");
         const genAI = new GoogleGenerativeAI(apiKey);
         
         const mappedTools = toGeminiTools(registryTools)[0]?.functionDeclarations || [];
         const geminiTools = mappedTools.length > 0 ? [{ functionDeclarations: mappedTools }] : undefined;
         
         const model = genAI.getGenerativeModel({
             model: task.agent.model || 'gemini-1.5-pro',
             systemInstruction: systemPrompt,
             tools: geminiTools
         });
         
         const chatSession = model.startChat();
         let result = await chatSession.sendMessage(payload.taskDescription);
         let actionNeeded = true;
         
         while(actionNeeded) {
             const functionCalls = result.response.functionCalls();
             if (functionCalls && functionCalls.length > 0) {
                 const functionResponses: any[] = [];
                 for(const call of functionCalls) {
                     console.log(`[BackgroundWorker] Executing Gemini tool ${call.name}`);
                     const { result: toolStrRes } = await executeTool(call.name, call.args, { id: 'SYSTEM' }, mockSocket as any, task.sessionId || undefined);
                     
                     let pRes = toolStrRes;
                     try { pRes = JSON.parse(toolStrRes) } catch(e){}
                     
                     functionResponses.push({
                         functionResponse: { name: call.name, response: { result: pRes } }
                     });
                 }
                 result = await chatSession.sendMessage(functionResponses);
             } else {
                 actionNeeded = false;
                 finalResponse = result.response.text();
             }
         }
      }

      // Mark complete & notify
      await prisma.aiBackgroundTask.update({
         where: { id: task.id },
         data: { status: 'COMPLETED', result: { finalResponse } }
      });
      
      if (task.sessionId && io) {
          const dbMsg = await prisma.aiChatMessage.create({
             data: {
                 sessionId: task.sessionId,
                 role: 'assistant',
                 content: `*Background Task [${task.id}] Completed*\n\n${finalResponse}`
             }
          });
          
          io.emit('CHAT_RESPONSE', {
             text: `*✅ Background Task [${task.id}] Completed by ${task.agent.name}*\n\n${finalResponse}`,
             sessionId: task.sessionId,
             messageId: dbMsg.id,
             timestamp: new Date().toISOString()
          });
      }

      console.log(`[BackgroundWorker] Task ${task.id} finished successfully.`);

    } catch (err: any) {
      console.error('[BackgroundWorker Loop Error]', err.message);
      if (processingTaskId) {
         try {
           await prisma.aiBackgroundTask.update({
             where: { id: processingTaskId },
             data: { status: 'FAILED', result: { error: err.message } }
           });
         } catch(dbErr) {}
      }
    } finally {
      this.isRunning = false;
      // Immediately poll again in case queue has more items
      setTimeout(() => this.pollQueue(), 100);
    }
  }
}
