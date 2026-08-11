import prisma from '../db/client';

export const WorkflowSyncService = {
  /**
   * Synchronizes the design-time workflows from a blueprint into the runtime AiWorkflow tables.
   */
  async syncWorkflows(blueprint: any) {
    if (!blueprint || !blueprint.requirements || !blueprint.requirements.workflows) {
      console.log('[Workflow Sync] No workflows found in blueprint to sync.');
      return;
    }

    const workflows = blueprint.requirements.workflows;
    console.log(`[Workflow Sync] Found ${workflows.length} workflows to sync.`);

    for (const wf of workflows) {
      try {
        // Upsert the core AiWorkflow
        const workflowRecord = await prisma.aiWorkflow.upsert({
          where: { id: wf.capability_id },
          update: {
            name: wf.name || 'Unnamed Workflow',
            description: wf.description || '',
            triggerType: wf.trigger_type || 'MANUAL',
            status: 'ACTIVE',
          },
          create: {
            id: wf.capability_id,
            name: wf.name || 'Unnamed Workflow',
            description: wf.description || '',
            triggerType: wf.trigger_type || 'MANUAL',
            status: 'ACTIVE',
          }
        });

        // Determine next version number
        const lastVersion = await prisma.aiWorkflowVersion.findFirst({
          where: { workflowId: workflowRecord.id },
          orderBy: { versionNumber: 'desc' }
        });
        const nextVersionNumber = lastVersion ? lastVersion.versionNumber + 1 : 1;

        // Map steps to store in the version definition
        const mappedSteps = (wf.steps || []).map((step: any) => ({
          step_id: step.function_id,
          sequence: step.sequence || 1,
          name: step.name,
          trigger_condition: step.trigger_condition,
          automation_level: step.automation_level,
          actor_type: step.actor_type,
          actor_ref_id: step.actor_ref_id,
          input_object_refs: step.input_object_refs || [],
          output_object_refs: step.output_object_refs || [],
          error_handling: step.error_handling || [],
          audit_event: step.audit_event
        }));

        // Sort steps by sequence
        mappedSteps.sort((a: any, b: any) => a.sequence - b.sequence);

        // Store the exact steps in the runtime Version table
        await prisma.aiWorkflowVersion.create({
          data: {
            workflowId: workflowRecord.id,
            versionNumber: nextVersionNumber,
            definitionJson: {
              capability_id: wf.capability_id,
              steps: mappedSteps
            },
            publishedAt: new Date()
          }
        });

        console.log(`[Workflow Sync] Synced Workflow ${workflowRecord.id} (Version ${nextVersionNumber})`);
      } catch (err: any) {
        console.error(`[Workflow Sync] Error syncing workflow ${wf.capability_id}: ${err.message}`);
      }
    }
    
    return { success: true };
  },

  /**
   * Synchronizes only the workflows belonging to a specific phase and uses the LLM to 
   * generate an executable ReactFlow DAG from the L1 workflow and its L2 steps.
   */
  async syncPhaseWorkflows(phaseWorkflows: any[], phaseWorkflowSteps: any[]) {
    if (!phaseWorkflows || phaseWorkflows.length === 0) {
      return { success: true };
    }

    console.log(`[Workflow Sync] Found ${phaseWorkflows.length} phase workflows to sync.`);
    const { llmExecutionService } = require('./llm-execution.service');

    for (const wf of phaseWorkflows) {
      try {
        const workflowRecord = await prisma.aiWorkflow.upsert({
          where: { id: wf.capability_id },
          update: {
            name: wf.name || 'Unnamed Workflow',
            description: wf.description || '',
            triggerType: wf.trigger_type || 'MANUAL',
            status: 'ACTIVE',
          },
          create: {
            id: wf.capability_id,
            name: wf.name || 'Unnamed Workflow',
            description: wf.description || '',
            triggerType: wf.trigger_type || 'MANUAL',
            status: 'ACTIVE',
          }
        });

        const lastVersion = await prisma.aiWorkflowVersion.findFirst({
          where: { workflowId: workflowRecord.id },
          orderBy: { versionNumber: 'desc' }
        });
        const nextVersionNumber = lastVersion ? lastVersion.versionNumber + 1 : 1;

        // Gather all steps for this workflow
        const steps = phaseWorkflowSteps.filter((step: any) => step.capability_ref === wf.capability_id || (wf.function_refs || []).includes(step.function_id));
        steps.sort((a: any, b: any) => (a.sequence || 1) - (b.sequence || 1));

        // Use LLM to generate the DAG
        const systemPrompt = `You are an expert Workflow Engineer building ReactFlow DAGs for the AppSimple platform orchestrator.
CRITICAL CONSTRAINTS:
1. You must return a valid JSON object matching this schema:
   {
     "nodes": [{ "id": "string", "type": "string", "data": {}, "position": {"x":0,"y":0} }],
     "edges": [{ "id": "string", "source": "string", "target": "string", "sourceHandle": "string?" }]
   }
2. The graph MUST start with a trigger node: { "id": "trigger_1", "type": "trigger", "data": { "mechanism": "manual" } }
3. Map the provided high-level steps into executable nodes. Supported node types:
   - data_query: {"operation": "findMany|create|update|delete", "modelTarget": "ModelName", "queryFilter": "{}"}
   - llm_brain: {"provider": "gemini", "model": "gemini-2.5-flash", "systemPrompt": "...", "promptTemplate": "..."}
   - api_tool: {"method": "GET|POST", "route": "/...", "integrationId": "..."}
   - send_notification: {"recipient": "...", "subject": "...", "body": "..."}
   - ifElse: {"condition": "state.output.value > 10"}
4. Connect the nodes with edges. Use "sourceHandle": "true" or "false" for ifElse nodes.
5. Provide X, Y coordinates to lay out the nodes horizontally.
`;
        
        const prompt = `Generate a DAG for workflow "${wf.name}" (${wf.description}). 
Trigger: ${wf.trigger_type}
Steps:
${JSON.stringify(steps.map(s => ({ name: s.name, type: s.actor_type, description: s.description })), null, 2)}`;

        const schema = `{ "nodes": [{ "id": "", "type": "", "data": {}, "position": {"x":0,"y":0} }], "edges": [{ "id": "", "source": "", "target": "", "sourceHandle": "" }] }`;

        const aiResponse = await llmExecutionService.executePrompt("GEMINI", "gemini-2.5-flash", systemPrompt, prompt, { outputSchema: schema });
        let definitionJson = { capability_id: wf.capability_id, nodes: [], edges: [] };
        
        try {
           const parsed = JSON.parse(aiResponse);
           definitionJson = { capability_id: wf.capability_id, nodes: parsed.nodes || [], edges: parsed.edges || [] };
        } catch (e) {
           console.error('[Workflow Sync] Failed to parse generated DAG', e);
        }

        await prisma.aiWorkflowVersion.create({
          data: {
            workflowId: workflowRecord.id,
            versionNumber: nextVersionNumber,
            definitionJson: definitionJson,
            publishedAt: new Date()
          }
        });

        console.log(`[Workflow Sync] Synced Phase Workflow ${workflowRecord.id} (Version ${nextVersionNumber})`);
      } catch (err: any) {
        console.error(`[Workflow Sync] Error syncing phase workflow ${wf.capability_id}: ${err.message}`);
      }
    }
    
    return { success: true };
  }
};
