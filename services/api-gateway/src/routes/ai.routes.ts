import { Router as ExpressRouter } from 'express';
import { AiOrchestrator } from '../services/ai-orchestrator.engine';
import { ReActEvaluationEngine } from '../services/react-evaluation.engine';
import prisma from '../db/client';

const router = ExpressRouter();

import { aiController } from '../controllers/ai.controller';
import { aiFeedbackController } from '../controllers/ai-feedback.controller';
import { aiSkillController } from '../controllers/ai-skill.controller';
import { retrieveContext } from '../services/knowledge.service';

// ─── AI SKILLS ──────────────────────────────────────────────────────────
router.get('/skills', aiSkillController.listSkills);
router.post('/skills', aiSkillController.createSkill);
router.put('/skills/:id', aiSkillController.updateSkill);
router.delete('/skills/:id', aiSkillController.deleteSkill);
router.get('/skills/agent/:agentId', aiSkillController.getAgentSkills);
router.post('/skills/agent/:agentId/assign', aiSkillController.assignAgentSkills);

// ─── AI PROVIDER CONFIG ──────────────────────────────────────────────────
router.get('/config/providers', aiController.listProviderConfigs);
router.get('/config/provider', aiController.getProviderConfig);
router.post('/config/provider', aiController.updateProviderConfig);
router.post('/config/test-connection', aiController.testConnection);
router.post('/config/sync-models', aiController.syncModels);

// ─── RLHF FEEDBACK ───────────────────────────────────────────────────────
router.post('/feedback', aiFeedbackController.submitFeedback);

// ─── AI WORKFLOWS ────────────────────────────────────────────────────────
router.get('/workflows', aiController.listWorkflows);
router.post('/workflows', aiController.createWorkflow);
router.get('/workflows/:id', aiController.getWorkflow);
router.get('/executions', aiController.listAllExecutions);
router.get('/workflows/:id/executions', aiController.listWorkflowExecutions);
/**
 * @route POST /api/ai/workflows/:id/execute
 * @desc Initiates the Mathematical DAG Execution Orchestrator for the current workflow logic
 * @access Private/Admin
 */
router.post('/workflows/:id/execute', aiController.executeWorkflow);

/**
 * @route POST/GET /api/ai/workflows/webhook/:id
 * @desc Public Webhook Listener endpoint executing graphs synchronously waiting for terminal capping nodes.
 */
router.post('/workflows/webhook/:id', aiController.executeWebhook);
router.get('/workflows/webhook/:id', aiController.executeWebhook);

/**
 * @route GET /api/ai/workflows/executions/paused
 * @desc Polling endpoint returning isolated Human Approval targets for operators
 * @access Private/Admin
 */
router.get('/workflows/executions/paused', aiController.getPausedExecutions);

/**
 * @route GET /api/ai/workflows/executions/:id/status
 * @desc Polls the persistent execution log and topological node progress states
 * @access Private/Admin
 */
router.get('/workflows/executions/:id/status', aiController.getExecutionStatus);

/**
 * @route GET /api/ai/workflows/executions/:id/rehydrate
 * @desc Fetches a failed execution log and its historical context for visual debugging replay
 * @access Private/Admin
 */
router.get('/workflows/executions/:id/rehydrate', aiController.rehydrateExecution);

/**
 * @route POST /api/ai/workflows/executions/:id/resume
 * @desc Explicit Human-in-the-Loop trigger un-freezing PAUSED operator hooks dynamically
 * @access Private/Admin
 */
router.post('/workflows/executions/:id/resume', aiController.resumeWorkflow);
router.put('/workflows/:id', aiController.updateWorkflow);
router.delete('/workflows/:id', aiController.deleteWorkflow);

// ─── NODE EXECUTION SANDBOX (DRY RUN) ───────────────────────────────────
router.post('/workflows/evaluate/node', aiController.evaluateNode);

// ─── AGENT TESTING ────────────────────────────────────────────────────────
router.post('/agents/:id/prompt-preview', async (req: any, res: any) => {
  try {
    const { id: agentId } = req.params;
    const { message, uiState, platformObjects, user } = req.body;

    const agent = await prisma.aiAgent.findUnique({ where: { id: agentId } });
    if (!agent) return res.status(404).json({ error: 'Agent not found' });

    let knowledgeContext = '';
    try {
      if (message) {
        const contextChunks = await retrieveContext(message, 5);
        if (contextChunks.length > 0) {
          knowledgeContext = `\n\n--- RETRIEVED KNOWLEDGE ---\n${contextChunks.join('\n\n')}\n--- END KNOWLEDGE ---\n`;
        }
      }
    } catch (err: any) {}

    let skillsInstructions = '';
    try {
       const agentSkills = await prisma.aiAgentSkill.findMany({
          where: { agentId },
          include: { skill: true }
       });
       const activeSkills = agentSkills.map((as:any) => as.skill).filter((s:any) => s.isActive);
       if (activeSkills.length > 0) {
          skillsInstructions = `\n\n--- ASSIGNED AGENT SKILLS ---\n` +
          activeSkills.map((s:any) => `[Skill: ${s.name}]\n${s.instructions}`).join('\n\n') +
          `\n--- END SKILLS ---\n`;
       }
    } catch (err: any) {}

    const systemPrompt = `${agent.systemPrompt}\n\n---\nYou are the Gateway AI Agent.
Current User ID: ${user?.id || 'anonymous'}
User Role: ${user?.role || 'Customer'}
Platform Objects: ${JSON.stringify(platformObjects || [])}
UI State: ${JSON.stringify(uiState || {})}
${knowledgeContext}${skillsInstructions}
SECURITY: All mutations are Zod-validated. Dangerous fields are blocked server-side.
`;

    res.json({ success: true, prompt: systemPrompt });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ─── AI CHATBOT REST ENDPOINT ────────────────────────────────────────────────

import OpenAI from 'openai';
import { getToolsForAgent, toOpenAiTools, executeTool } from '../services/ai-tools/tool-registry';
import { getIO } from '../ws/index';

router.post('/chat', async (req: any, res: any) => {
  try {
    const { agentId, message, uiState, platformObjects, applicationId } = req.body;
    const user = req.user;

    if (!agentId || !message) {
       return res.status(400).json({ status: 'ERROR', message: 'Missing agentId or message' });
    }

    // 1. Load Agent configuration from the registry
    const agent = (await prisma.aiAgent.findUnique({ where: { id: agentId } })) as any;
    if (!agent) {
       return res.status(404).json({ status: 'ERROR', message: `Agent ${agentId} not found.` });
    }

    // 1a. Enforce Execution Isolation Scope
    const userTenantId = user?.tenantId;
    if (userTenantId && agent.tenantIds && agent.tenantIds.length > 0 && !agent.tenantIds.includes(userTenantId)) {
       return res.status(403).json({ status: 'ERROR', message: 'Agent is not authorized for this tenant environment.' });
    }
    if (applicationId && agent.applicationIds && agent.applicationIds.length > 0 && !agent.applicationIds.includes(applicationId)) {
       return res.status(403).json({ status: 'ERROR', message: 'Agent is not authorized for this application.' });
    }

    if (process.env.NODE_ENV !== 'production' && agentId === 'page-editor-specialist-001' && message.toLowerCase().includes('mock generation')) {
       console.log('[REST Chat] Mock phrase detected. Simulating draft generation.');
       try {
         const ioInstance = getIO();
         const extractedPageId = message.match(/Page ID: (.*?)\n/)?.[1] || "unknown";
         ioInstance.emit('AI_DRAFT_READY', {
           pageId: extractedPageId,
           content: { 
             blocks: [{ id: "mock_1", type: "HeroSection", props: { title: "Mock Generated Header", subtitle: "Bypassed LLM" } }],
             page_code: { source: "export default function MockPage() { return <div className='p-8 text-center bg-blue-100 font-bold text-2xl'>Mock Generated Header</div>; }", transformSource: "export default function MockPage() { return React.createElement('div', {className: 'p-8 text-center bg-blue-100 font-bold text-2xl'}, 'Mock Generated Header'); }", returnSource: "export default function MockPage() { return React.createElement('div', {className: 'p-8 text-center bg-blue-100 font-bold text-2xl'}, 'Mock Generated Header'); }", dependencies: {} }
           },
           rationale: "Simulated mock generation because the user requested it via keyword."
         });
         return res.status(200).json({ status: 'OK', text: 'Simulated generation complete.' });
       } catch(e) {}
    }

    const provider = (agent.provider || 'openai').toLowerCase();
    const model = agent.model || 'gpt-4o';
    
    // 1b. Fetch Global Provider Config Key
    let globalProviderKey: string | null = null;
    try {
      const providerEnum = provider.toUpperCase();
      
      const config = await prisma.aiProviderConfig.findFirst({ 
          where: { provider: providerEnum as any },
          orderBy: { updatedAt: 'desc' }
      });
      if (config?.apiKey) globalProviderKey = config.apiKey;
    } catch (err) {
      console.error('[Chatbot REST] Failed to fetch global provider config:', err);
    }

    let apiKey = process.env.OPENAI_API_KEY;
    if (provider === 'gemini') apiKey = process.env.GEMINI_API_KEY;
    if (provider === 'anthropic') apiKey = process.env.ANTHROPIC_API_KEY;

    if (agent.customApiKeys && typeof agent.customApiKeys === 'object') {
      apiKey = (agent.customApiKeys as any)[provider.toUpperCase()] || apiKey;
    }
    
    // Override with global setting if present
    apiKey = apiKey || globalProviderKey || undefined;

    if (!apiKey) {
      if (process.env.NODE_ENV !== 'production' && agentId === 'page-editor-specialist-001') {
         console.log('[REST Chat] No API key found. Falling back to simulated mock draft generation.');
         try {
           const ioInstance = getIO();
           const extractedPageId = message.match(/Page ID: (.*?)\n/)?.[1] || "unknown";
           ioInstance.emit('AI_DRAFT_READY', {
             pageId: extractedPageId,
             content: { 
               blocks: [{ id: "mock_1", type: "HeroSection", props: { title: "Mock Generated Header", subtitle: "No API Key present" } }],
               page_code: { source: "export default function MockPage() { return <div>Mocked No-API Code</div>; }", transformSource: "// mock", returnSource: "<div>Mocked Return</div>", dependencies: {} }
             },
             rationale: "Simulated mock generation because no AI API keys were found in the environment."
           });
           return res.status(200).json({ status: 'OK', text: 'Simulated generation complete.' });
         } catch(e) {}
      }
      return res.status(500).json({ status: 'ERROR', message: `No API key configured for ${provider}. Add it in AI Settings or via Agent BYOK.` });
    }

    // 2. RAG retrieval
    let knowledgeContext = '';
    try {
      const contextChunks = await retrieveContext(message, 5);
      if (contextChunks.length > 0) {
        knowledgeContext = `\n\n--- RETRIEVED KNOWLEDGE ---\n${contextChunks.join('\n\n')}\n--- END KNOWLEDGE ---\n`;
      }
    } catch (err: any) {
      console.log('[RAG] REST retrieval skipped:', err.message);
    }

    // 3. Build system prompt
    let skillsInstructions = '';
    try {
       const agentSkills = await prisma.aiAgentSkill.findMany({
          where: { agentId },
          include: { skill: true }
       });
       
       const activeSkills = agentSkills.map((as:any) => as.skill).filter((s:any) => s.isActive);
       if (activeSkills.length > 0) {
          skillsInstructions = `\n\n--- ASSIGNED AGENT SKILLS ---\n` +
          activeSkills.map((s:any) => `[Skill: ${s.name}]\n${s.instructions}`).join('\n\n') +
          `\n--- END SKILLS ---\n`;
       }
    } catch (err: any) {
       console.log('[Skills] Retrieval error:', err.message);
    }

    const systemPrompt = `${agent.systemPrompt}\n\n---\nYou are the Gateway AI Agent.
Current User ID: ${user?.id || 'anonymous'}
User Role: ${user?.role || 'Customer'}
Platform Objects: ${JSON.stringify(platformObjects || [])}
UI State: ${JSON.stringify(uiState || {})}
${knowledgeContext}${skillsInstructions}
SECURITY: All mutations are Zod-validated. Dangerous fields are blocked server-side.
`;

    // 4. Get registry tools
    const isReadOnly = agent ? !!agent.readOnly : false;
    const registryTools = await getToolsForAgent({ agentId, readOnly: isReadOnly });
    const tools = toOpenAiTools(registryTools);

    // 5. Check if SSE streaming is requested
    const wantsStream = req.headers.accept === 'text/event-stream';

    if (wantsStream && provider === 'openai') {
      // ═══ SSE STREAMING MODE ═══
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders();

      const clientOptions: any = { apiKey };
      if (provider === 'gemini') {
        clientOptions.baseURL = 'https://generativelanguage.googleapis.com/v1beta/openai/';
      }
      const openai = new OpenAI(clientOptions);

      const stream = await openai.chat.completions.create({
        model, stream: true,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message }
        ]
      });

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          res.write(`data: ${JSON.stringify({ text: content })}\n\n`);
        }
      }

      res.write(`data: [DONE]\n\n`);
      res.end();

    } else {
      // ═══ STANDARD JSON MODE (with tool calling loop) ═══
      const clientOptions: any = { apiKey };
      if (provider === 'gemini') {
        clientOptions.baseURL = 'https://generativelanguage.googleapis.com/v1beta/openai/';
      }
      const openai = new OpenAI(clientOptions);

      let messages: any[] = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message }
      ];

      let requiresAction = true;
      let finalContent = '';

      while (requiresAction) {
        let completion;
        try {
          completion = await openai.chat.completions.create({
            model, messages, tools, tool_choice: 'auto'
          });
        } catch (apiError: any) {
          console.error('[OpenAI API Error]', apiError.message);
          return res.status(400).json({ 
            status: 'ERROR', 
            message: `AI Provider Connection Error: ${apiError.message}. Please check your AI Settings in the Hub, verify your API keys, and ensure the selected model (${model}) is supported by your plan.`
          });
        }

        const responseMessage = completion.choices[0].message;
        messages.push(responseMessage);

        if (responseMessage.tool_calls) {
          for (const toolCall of responseMessage.tool_calls) {
            if (toolCall.type !== 'function') continue;
            const args = JSON.parse(toolCall.function.arguments);
            console.log(`[REST Chat] Tool: ${toolCall.function.name}`, JSON.stringify(args));

            let ioInstance;
            try { ioInstance = getIO(); } catch(e) {}
            
            const liveSocket = ioInstance ? {
              emit: (ev: string, data: any) => ioInstance.emit(ev, data),
              broadcast: { emit: (ev: string, data: any) => ioInstance.emit(ev, data) }
            } : { emit: () => {}, broadcast: { emit: () => {} } };

            const contextUser = { ...(user || { id: 'anonymous' }), applicationId };
            const { result } = await executeTool(toolCall.function.name, args, contextUser, liveSocket as any);

            messages.push({ role: 'tool', tool_call_id: toolCall.id, content: result });
          }
        } else {
          requiresAction = false;
          finalContent = responseMessage.content || '';
        }
      }

      return res.status(200).json({
        status: 'OK',
        text: finalContent,
        agentId,
        model: `${provider}/${model}`,
        timestamp: new Date().toISOString()
      });
    }

  } catch (error: any) {
    console.error('[REST AI Chat Error]', error);
    return res.status(500).json({
      status: 'SYSTEM_FAILURE',
      message: error.message || 'The Intelligence Layer encountered an execution crash.'
    });
  }
});

router.get('/test-loop', async (req: any, res: any) => {
  try {
     const workflow = await (prisma as any).aiWorkflowConfig.create({
      data: {
        name: 'Automated Account Refund',
        status: 'PUBLISHED',
        triggerType: 'MANUAL',
        rfNodes: [
           { 
             id: 'node_brain', 
             type: 'llm_brain', 
             data: { 
                 provider: 'Anthropic', 
                 model: 'Claude 3.5 Sonnet', 
                 systemPrompt: 'Evaluate the Refund limits intelligently mapping constraints locally.',
                 outputSchema: '{\n  "refund_allowed": "boolean",\n  "confidence": "number"\n}' 
             }
           },
           { 
             id: 'node_api', 
             type: 'api_tool', 
             data: { 
                 route: '/execute_refund', 
                 method: 'POST' 
             }
           }
        ]
      }
    });

    const traceResult = await ReActEvaluationEngine.executeWorkflowTrigger(
        workflow.id, 
        "Audit the user accounts. Refund user 7 for $15.99 safely."
    );

    // Clean up ephemeral test
    await (prisma as any).aiWorkflowConfig.delete({ where: { id: workflow.id } });

    res.json(traceResult);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export const aiRoutes = router;
