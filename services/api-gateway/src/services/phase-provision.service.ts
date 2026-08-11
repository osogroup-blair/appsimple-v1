/**
 * PhaseProvisionService
 * ─────────────────────────────────────────────────────────────
 * Per-unit provisioning agents. Each function:
 *  1. Takes an Architecture Object from the blueprint
 *  2. Records every LLM call to DeploymentLlmCall (prompt in, response out, duration)
 *  3. Writes to the appropriate runtime table (SpokeTemplate, Page, AiWorkflow, AppStateMachine)
 *  4. Returns the runtime record ID so DeploymentUnit.runtimeId can be set
 */

import prisma from '../db/client';
import { llmExecutionService } from './llm-execution.service';

// ─── Helpers ──────────────────────────────────────────────────

async function recordLlmCall(
  unitId: string,
  callIndex: number,
  meta: {
    provider: string;
    model: string;
    purpose: string;
    systemPrompt: string;
    userPrompt: string;
  }
): Promise<string> {
  const record = await prisma.deploymentLlmCall.create({
    data: {
      unitId,
      callIndex,
      provider: meta.provider,
      model: meta.model,
      purpose: meta.purpose,
      systemPrompt: meta.systemPrompt,
      userPrompt: meta.userPrompt,
    } as any,
  });
  return record.id;
}

async function finalizeCall(
  callId: string,
  rawResponse: string,
  parsedOutput: any,
  success: boolean,
  durationMs: number
) {
  await prisma.deploymentLlmCall.update({
    where: { id: callId },
    data: {
      rawResponse,
      parsedOutput: parsedOutput ?? null,
      success,
      durationMs,
    },
  });
}

function stripJsonFences(raw: string): string {
  return raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/g, '')
    .trim();
}

// ─── Business Object Provisioner ─────────────────────────────

export async function provisionBusinessObject(params: {
  unitId: string;
  blueprintBo: any;
  applicationId: string;
  tenantId: string | null;
  phaseContext: { name: string; summary: string };
  createdBy: string | null;
  requireSeedRecords?: boolean;
  seedCount?: number;
}): Promise<string> {
  const { unitId, blueprintBo, applicationId, tenantId, phaseContext, createdBy, requireSeedRecords = false, seedCount = 8 } = params;
  const boName: string = blueprintBo.name;
  const attributes: any[] = blueprintBo.attributes || blueprintBo.fields || [];

  // ── 1. Upsert ApiSchema + SpokeTemplate (no LLM needed) ──
  const sourceFields = attributes.map((f: any) => ({
    attribute_id: f.attribute_id || f.id || `attr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name: f.name,
    type: f.type || 'String',
    required: !!f.required,
    description: f.description || '',
  }));

  await prisma.apiSchema.upsert({
    where: { name: boName },
    update: { description: blueprintBo.description, openApiSpec: { schema: sourceFields } },
    create: {
      id: `schema_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: boName,
      version: '1.0.0',
      description: blueprintBo.description,
      createdAt: new Date(),
      lifecycle: 'DRAFT',
      openApiSpec: { schema: sourceFields },
    },
  });

  const mappedSchema = sourceFields.map((f: any) => ({
    id: f.attribute_id,
    name: f.name,
    type: f.type,
    required: f.required,
  }));

  let spokeTemplate = await prisma.spokeTemplate.findFirst({
    where: { applicationId, tenantId: tenantId ?? null, name: boName },
  });

  if (spokeTemplate) {
    spokeTemplate = await prisma.spokeTemplate.update({
      where: { id: spokeTemplate.id },
      data: { description: blueprintBo.description, schema: mappedSchema },
    });
  } else {
    spokeTemplate = await prisma.spokeTemplate.create({
      data: {
        name: boName,
        description: blueprintBo.description,
        schema: mappedSchema,
        applicationId,
        tenantId: tenantId ?? null,
        createdBy: createdBy ?? 'SYSTEM',
      },
    });
  }

  const templateId = spokeTemplate.id;

  // ── Auto-provision Studio API Collection for Developer Studio ──
  let collection = await prisma.studioCollection.findFirst({
    where: { name: boName, applicationId }
  });
  
  if (!collection) {
    const count = await prisma.studioCollection.count({ where: { applicationId } });
    collection = await prisma.studioCollection.create({
      data: {
        name: boName,
        description: `API Endpoints for ${boName}`,
        orderIndex: count,
        applicationId
      }
    });
  }

  const endpoints = [
    { name: 'List Records', method: 'GET', url: `{{baseUrl}}/api/admin/data/${boName}` },
    { name: 'Create Record', method: 'POST', url: `{{baseUrl}}/api/admin/data/${boName}`, body: "{}" },
    { name: 'Get Record', method: 'GET', url: `{{baseUrl}}/api/admin/data/${boName}/{{id}}` },
    { name: 'Update Record', method: 'PATCH', url: `{{baseUrl}}/api/admin/data/${boName}/{{id}}`, body: "{}" },
    { name: 'Delete Record', method: 'DELETE', url: `{{baseUrl}}/api/admin/data/${boName}/{{id}}` }
  ];

  for (let i = 0; i < endpoints.length; i++) {
    const ep = endpoints[i];
    const existingReq = await prisma.studioRequest.findFirst({
      where: { collectionId: collection.id, name: ep.name, method: ep.method }
    });
    
    if (!existingReq) {
      await prisma.studioRequest.create({
        data: {
          collectionId: collection.id,
          name: ep.name,
          method: ep.method,
          url: ep.url,
          body: ep.body || null,
          orderIndex: i
        }
      });
    } else {
      await prisma.studioRequest.update({
        where: { id: existingReq.id },
        data: { url: ep.url, body: ep.body || null }
      });
    }
  }

  const existingSeedCount = await prisma.spokeObjectStore.count({
    where: { kind: boName, applicationId, tenantId: tenantId ?? null },
  });
  if (existingSeedCount > 0) {
    return templateId;
  }

  const insertSeedRecords = async (records: any[]) => {
    for (const record of records) {
      await prisma.spokeObjectStore.create({
        data: {
          kind: boName,
          applicationId,
          tenantId: tenantId ?? null,
          envelope: record,
          createdBy: 'SYSTEM_SEED',
        }
      });
    }
  };

  const buildFallbackSeedRecords = () => {
    return Array.from({ length: seedCount }, (_, idx) => {
      const row: Record<string, any> = {};
      for (const field of sourceFields) {
        if (field.name === 'id') continue;
        const lowerName = String(field.name).toLowerCase();
        if (['Float', 'Int', 'number'].includes(field.type)) {
          row[field.name] = field.type === 'Int' ? idx + 1 : Number((idx + 1 + 0.25).toFixed(2));
        } else if (['Boolean', 'boolean'].includes(field.type)) {
          row[field.name] = idx % 2 === 0;
        } else if (['DateTime', 'datetime', 'date'].includes(field.type)) {
          row[field.name] = new Date(Date.UTC(2026, 0, idx + 1)).toISOString();
        } else if (lowerName.includes('email')) {
          row[field.name] = `${boName.toLowerCase().replace(/[^a-z0-9]+/g, '.')}.${idx + 1}@seed.local`;
        } else if (lowerName.includes('name') || lowerName.includes('title')) {
          row[field.name] = `${boName} ${idx + 1}`;
        } else if (lowerName.includes('status')) {
          row[field.name] = idx % 2 === 0 ? 'Active' : 'Pending';
        } else {
          row[field.name] = `${field.name} ${idx + 1}`;
        }
      }
      return row;
    });
  };

  // ── 2. Generate 8 seed records via Gemini ─────────────────
  const systemPrompt = `You are a Data Seeder Agent building realistic demo data for a production-quality app.

BUSINESS CONTEXT:
- Phase: "${phaseContext.name}" — ${phaseContext.summary}
- Object: "${boName}"
- Description: ${blueprintBo.description || 'N/A'}
- Object Type: ${blueprintBo.object_type || 'Master'}

RULES:
- Generate exactly ${seedCount} records as a JSON array.
- Use realistic, domain-accurate values (proper business names, valid emails, realistic numbers, etc.)
- No "lorem ipsum", no "test", no "example.com" unless the domain is email testing.
- All string fields must be non-empty with real values.
- Do not include an "id" field — the database generates it.
- Return ONLY the JSON array, no markdown fences.`;

  const promptSchema: any = { type: 'array', items: { type: 'object', properties: {}, required: [] } };
  for (const field of sourceFields) {
    if (field.name === 'id') continue;
    let jsonType = 'string';
    if (['Float', 'Int', 'number'].includes(field.type)) jsonType = 'number';
    if (['Boolean', 'boolean'].includes(field.type)) jsonType = 'boolean';
    promptSchema.items.properties[field.name] = { type: jsonType, description: field.description };
    if (field.required) promptSchema.items.required.push(field.name);
  }

  const userPrompt = `Generate ${seedCount} realistic seed records for "${boName}". Schema: ${JSON.stringify(promptSchema.items.properties)}`;

  const callId = await recordLlmCall(unitId, 1, {
    provider: 'GEMINI',
    model: 'gemini-2.5-flash',
    purpose: 'seed_data',
    systemPrompt,
    userPrompt,
  });

  const t0 = Date.now();
  let rawResponse = '';
  let success = false;

  try {
    rawResponse = await llmExecutionService.executePrompt(
      'GEMINI', 'gemini-2.5-flash', systemPrompt, userPrompt,
      { outputSchema: JSON.stringify(promptSchema) }
    );

    const records = JSON.parse(stripJsonFences(rawResponse));
    if (Array.isArray(records) && records.length > 0) {
      await insertSeedRecords(records);
      await finalizeCall(callId, rawResponse, records, true, Date.now() - t0);
      success = true;
    } else {
      await finalizeCall(callId, rawResponse, null, false, Date.now() - t0);
      if (requireSeedRecords) {
        throw new Error(`Seed generator returned no records for business object "${boName}".`);
      }
    }
  } catch (err: any) {
    await finalizeCall(callId, rawResponse || err.message, null, false, Date.now() - t0);
    console.error(`[PhaseProvision] seed_data failed for ${boName}:`, err.message);
    if (requireSeedRecords) {
      const fallbackRecords = buildFallbackSeedRecords();
      await insertSeedRecords(fallbackRecords);
      success = true;
    }
  }

  if (requireSeedRecords && !success) {
    throw new Error(`Seed records could not be created for business object "${boName}".`);
  }

  return templateId;
}

// ─── Page Provisioner ────────────────────────────────────────

export async function provisionPage(params: {
  unitId: string;
  blueprintPage: any;
  applicationId: string;
  tenantId: string | null;
  phaseContext: { name: string; summary: string };
  relatedBos: any[];         // Blueprint BusinessObjects linked via use case
  linkedUseCase: any | null; // L2 UseCase that references this page
  linkedUserStories: any[];  // L3 User Stories under that use case
}): Promise<string> {
  const { unitId, blueprintPage, applicationId, phaseContext, relatedBos, linkedUseCase, linkedUserStories } = params;

  const pageName: string = blueprintPage.name || blueprintPage.title || 'Untitled Page';
  const rawSlug: string = blueprintPage.slug || blueprintPage.route_path ||
    pageName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const finalSlug = rawSlug.startsWith('/') ? rawSlug : `/${rawSlug}`;

  const boList = relatedBos.map((bo: any) => `${bo.name}: ${bo.description || ''}`).join('\n');
  const storyList = linkedUserStories.map((us: any) => `- ${us.name}: ${us.description || ''}`).join('\n') || 'N/A';

  const systemPrompt = `You are an expert React Advanced Page Engineer building for the AppSimple platform.

CRITICAL CONSTRAINTS:
1. You MUST generate an AgentFirstPageData structure with these exact keys: page_code, page_data, page_config, view_config
2. The code MUST use components from '@appsimple/ui' (Card, Button, Input, Table, Badge, Separator, Select, Dialog) and TailwindCSS for layout.
3. The code runs via 'react-live' inside: function AdvancedPage({ data }) { [transformSource] return ([returnSource]); }
4. 'transformSource': ONLY raw React hooks, prefixed with 'React.' (e.g. React.useState). No imports/exports. No function wrapper.
5. 'returnSource': ONLY raw JSX. AppSimple UI components MUST be prefixed with 'UI.' (e.g. <UI.Card>). Icons MUST be prefixed 'Lucide.' No imports/exports/return keyword.
6. The 'data' prop contains the result of view_config queries (e.g. data.getRecords).
7. Make a PRODUCTION-QUALITY, fully functional layout — not a stub.

AVAILABLE DATA MODELS:
${boList || 'None specified'}

PHASE CONTEXT: "${phaseContext.name}" — ${phaseContext.summary}`;

  const userPrompt = `Generate an advanced page for:
Page Name: ${pageName}
Route: ${finalSlug}
Purpose: ${blueprintPage.purpose || 'Standard business page'}
Required Roles: ${(blueprintPage.required_roles || []).join(', ') || 'Any'}
Use Case: ${linkedUseCase?.name || 'N/A'} — ${linkedUseCase?.description || ''}
User Stories:
${storyList}
Primary Data Model: ${relatedBos[0]?.name || 'None'}`;

  const outputSchema = `{
    "page_code": {
      "engine": "react",
      "source": "export default function Output() { return <div/>; }",
      "transformSource": "",
      "returnSource": "",
      "dependencies": {}
    },
    "page_data": { "schema": {}, "dynamic_bindings": [], "mock_payload": {}, "queries": [] },
    "page_config": { "seo": { "title": "...", "description": "..." }, "security": { "public": false, "roles": [] } },
    "view_config": { "getRecords": { "model": "ModelName", "action": "findMany", "take": 50 } }
  }`;

  const callId = await recordLlmCall(unitId, 1, {
    provider: 'GEMINI',
    model: 'gemini-2.5-flash',
    purpose: 'page_build',
    systemPrompt,
    userPrompt,
  });

  // Upsert a stub page first so we have a DB ID
  const stubPage = await prisma.page.upsert({
    where: { applicationId_slug: { applicationId, slug: finalSlug } },
    update: { title: pageName },
    create: {
      applicationId,
      slug: finalSlug,
      title: pageName,
      status: 'DRAFT',
      component: 'advanced',
      content: { blocks: [] },
    },
  });
  const pageId = stubPage.id;

  const t0 = Date.now();
  let rawResponse = '';

  try {
    rawResponse = await llmExecutionService.executePrompt(
      'GEMINI', 'gemini-2.5-flash', systemPrompt, userPrompt,
      { outputSchema }
    );

    const rawPayload = JSON.parse(stripJsonFences(rawResponse));
    const { view_config, ...finalContent } = rawPayload;

    await prisma.page.update({
      where: { id: pageId },
      data: {
        component: 'advanced',
        status: 'LIVE',
        content: finalContent,
        viewConfig: view_config || null,
      },
    });

    await finalizeCall(callId, rawResponse, rawPayload, true, Date.now() - t0);
  } catch (err: any) {
    await finalizeCall(callId, rawResponse || err.message, null, false, Date.now() - t0);
    console.error(`[PhaseProvision] page_build failed for ${finalSlug}:`, err.message);
    // Page stub still exists — not fatal
  }

  return pageId;
}

// ─── Flow Item Provisioner ────────────────────────────────────
// Routes to workflow DAG builder or state machine builder based on flow item type

export async function provisionFlowItem(params: {
  unitId: string;
  blueprintFlowItem: any;
  blueprintStateModels: any[];   // All state_models from architecture
  applicationId: string;
  tenantId: string | null;
  blueprintId: string;
  phaseId: string;
  phaseContext: { name: string; summary: string };
  relatedBos: any[];
  phaseWorkflowSteps: any[];     // L2 workflow steps that reference this flow item
}): Promise<string> {
  const {
    unitId, blueprintFlowItem, blueprintStateModels, applicationId, tenantId,
    blueprintId, phaseId, phaseContext, relatedBos, phaseWorkflowSteps
  } = params;

  const flowName: string = blueprintFlowItem.name;
  // Determine routing: state machine items reference a state_model
  const hasStateModel = !!(
    blueprintFlowItem.state_model_ref ||
    blueprintStateModels.some((sm: any) =>
      sm.applies_to_ref === blueprintFlowItem.flow_item_id ||
      sm.applies_to_ref === blueprintFlowItem.id
    )
  );

  if (hasStateModel) {
    return provisionStateMachine({
      unitId, blueprintFlowItem, blueprintStateModels,
      applicationId, tenantId: tenantId ?? null, blueprintId, phaseId, phaseContext
    });
  } else {
    return provisionWorkflowDag({
      unitId, blueprintFlowItem, applicationId, phaseContext, relatedBos, phaseWorkflowSteps
    });
  }
}

// ─── Workflow DAG Builder ─────────────────────────────────────

async function provisionWorkflowDag(params: {
  unitId: string;
  blueprintFlowItem: any;
  applicationId: string;
  phaseContext: { name: string; summary: string };
  relatedBos: any[];
  phaseWorkflowSteps: any[];
}): Promise<string> {
  const { unitId, blueprintFlowItem, applicationId, phaseContext, relatedBos, phaseWorkflowSteps } = params;
  const flowName: string = blueprintFlowItem.name;

  // Find steps that reference this flow item
  const relevantSteps = phaseWorkflowSteps.filter((step: any) =>
    (step.input_flow_item_refs || []).includes(blueprintFlowItem.flow_item_id) ||
    (step.output_flow_item_refs || []).includes(blueprintFlowItem.flow_item_id) ||
    (step.flow_item_refs || []).includes(blueprintFlowItem.flow_item_id)
  );

  const systemPrompt = `You are an expert Workflow Engineer building ReactFlow DAGs for the AppSimple platform orchestrator.

CRITICAL CONSTRAINTS:
1. Return ONLY a valid JSON object with this schema:
   { "nodes": [{ "id": "", "type": "", "data": {}, "position": {"x":0,"y":0} }], "edges": [{ "id": "", "source": "", "target": "", "sourceHandle": "" }] }
2. Start with a trigger node: { "id": "trigger_1", "type": "trigger", "data": { "mechanism": "manual" } }
3. Supported node types:
   - data_query: {"operation": "findMany|create|update|delete", "modelTarget": "ModelName", "queryFilter": "{}"}
   - llm_brain: {"provider": "gemini", "model": "gemini-2.5-flash", "systemPrompt": "...", "promptTemplate": "..."}
   - api_tool: {"method": "GET|POST", "route": "/...", "integrationId": "..."}
   - send_notification: {"recipient": "...", "subject": "...", "body": "..."}
   - ifElse: {"condition": "state.output.value > 10"}
4. Connect nodes with edges. Use "sourceHandle": "true" or "false" for ifElse nodes.
5. Lay out nodes horizontally with increasing X positions (200px spacing).

DATA MODELS AVAILABLE: ${relatedBos.map((bo: any) => bo.name).join(', ') || 'None'}
PHASE: "${phaseContext.name}" — ${phaseContext.summary}`;

  const userPrompt = `Generate a DAG for flow item:
Name: "${flowName}"
Description: ${blueprintFlowItem.description || 'N/A'}
Type: ${blueprintFlowItem.flow_item_type || 'Process'}
Source: ${blueprintFlowItem.source_type || 'System'} → Destination: ${blueprintFlowItem.destination_type || 'System'}
Related steps:
${JSON.stringify(relevantSteps.map((s: any) => ({ name: s.name, actor: s.actor_type, description: s.description })), null, 2)}`;

  const callId = await recordLlmCall(unitId, 1, {
    provider: 'GEMINI',
    model: 'gemini-2.5-flash',
    purpose: 'workflow_dag',
    systemPrompt,
    userPrompt,
  });

  // Upsert the AiWorkflow record
  const workflowId = blueprintFlowItem.flow_item_id || blueprintFlowItem.id || `fi_${Date.now()}`;
  const workflowRecord = await prisma.aiWorkflow.upsert({
    where: { id: workflowId },
    update: { name: flowName, description: blueprintFlowItem.description || '', status: 'ACTIVE' },
    create: {
      id: workflowId,
      name: flowName,
      description: blueprintFlowItem.description || '',
      triggerType: 'MANUAL',
      status: 'ACTIVE',
      applicationIds: [applicationId],
    },
  });

  const t0 = Date.now();
  let rawResponse = '';

  try {
    rawResponse = await llmExecutionService.executePrompt(
      'GEMINI', 'gemini-2.5-flash', systemPrompt, userPrompt,
      { outputSchema: '{ "nodes": [], "edges": [] }' }
    );

    const parsed = JSON.parse(stripJsonFences(rawResponse));
    const definitionJson = {
      flow_item_id: workflowId,
      nodes: parsed.nodes || [],
      edges: parsed.edges || [],
    };

    const lastVersion = await prisma.aiWorkflowVersion.findFirst({
      where: { workflowId: workflowRecord.id },
      orderBy: { versionNumber: 'desc' },
    });
    const nextVersion = lastVersion ? lastVersion.versionNumber + 1 : 1;

    await prisma.aiWorkflowVersion.create({
      data: { workflowId: workflowRecord.id, versionNumber: nextVersion, definitionJson, publishedAt: new Date() },
    });

    await finalizeCall(callId, rawResponse, definitionJson, true, Date.now() - t0);
  } catch (err: any) {
    await finalizeCall(callId, rawResponse || err.message, null, false, Date.now() - t0);
    console.error(`[PhaseProvision] workflow_dag failed for ${flowName}:`, err.message);
  }

  return workflowRecord.id;
}

// ─── State Machine Builder ────────────────────────────────────

async function provisionStateMachine(params: {
  unitId: string;
  blueprintFlowItem: any;
  blueprintStateModels: any[];
  applicationId: string;
  tenantId: string | null;
  blueprintId: string;
  phaseId: string;
  phaseContext: { name: string; summary: string };
}): Promise<string> {
  const { unitId, blueprintFlowItem, blueprintStateModels, applicationId, tenantId, blueprintId, phaseId, phaseContext } = params;
  const flowName: string = blueprintFlowItem.name;

  // Find the associated state model from the blueprint
  const stateModel = blueprintStateModels.find((sm: any) =>
    sm.applies_to_ref === blueprintFlowItem.flow_item_id ||
    sm.applies_to_ref === blueprintFlowItem.id ||
    sm.state_model_id === blueprintFlowItem.state_model_ref
  );

  const systemPrompt = `You are a State Machine Architect. Generate a canonical state machine definition for an app-wide registry.

Return ONLY a JSON object with this schema:
{
  "states": [{ "state_id": "string", "name": "string", "type": "Open|Closed|Transient|Terminal", "description": "string" }],
  "transitions": [{ "transition_id": "string", "from_state": "string", "to_state": "string", "trigger": "string", "action": "string", "guard": "string" }],
  "initial_state": "state_id_string"
}

The state machine must be complete, internally consistent, and production-ready.
PHASE: "${phaseContext.name}" — ${phaseContext.summary}`;

  const userPrompt = stateModel
    ? `Generate the state machine for flow item "${flowName}" (${blueprintFlowItem.description || 'N/A'}).
Blueprint state model: ${JSON.stringify({ name: stateModel.name, states: stateModel.states, transitions: stateModel.transitions }, null, 2)}`
    : `Generate a sensible state machine for flow item "${flowName}" (${blueprintFlowItem.description || 'N/A'}).
Flow type: ${blueprintFlowItem.flow_item_type || 'Process'}. Source: ${blueprintFlowItem.source_type} → ${blueprintFlowItem.destination_type}.
Infer appropriate states and transitions from the name and description.`;

  const callId = await recordLlmCall(unitId, 1, {
    provider: 'GEMINI',
    model: 'gemini-2.5-flash',
    purpose: 'state_machine',
    systemPrompt,
    userPrompt,
  });

  const t0 = Date.now();
  let rawResponse = '';
  let stateMachineId = '';

  try {
    rawResponse = await llmExecutionService.executePrompt(
      'GEMINI', 'gemini-2.5-flash', systemPrompt, userPrompt,
      { outputSchema: '{ "states": [], "transitions": [], "initial_state": "" }' }
    );

    const definition = JSON.parse(stripJsonFences(rawResponse));

    const existing = await prisma.appStateMachine.findFirst({
      where: { applicationId, name: flowName },
    });

    if (existing) {
      await prisma.appStateMachine.update({
        where: { id: existing.id },
        data: {
          definition,
          appliesToType: blueprintFlowItem.flow_item_type === 'State Machine' ? 'Flow Item' : 'Flow Item',
          appliesToRef: blueprintFlowItem.flow_item_id || blueprintFlowItem.id,
          phaseId,
          blueprintId,
          description: blueprintFlowItem.description || '',
        },
      });
      stateMachineId = existing.id;
    } else {
      const created = await prisma.appStateMachine.create({
        data: {
          applicationId,
          name: flowName,
          description: blueprintFlowItem.description || '',
          appliesToType: 'Flow Item',
          appliesToRef: blueprintFlowItem.flow_item_id || blueprintFlowItem.id,
          phaseId,
          blueprintId,
          definition,
        },
      });
      stateMachineId = created.id;
    }

    await finalizeCall(callId, rawResponse, definition, true, Date.now() - t0);
  } catch (err: any) {
    await finalizeCall(callId, rawResponse || err.message, null, false, Date.now() - t0);
    console.error(`[PhaseProvision] state_machine failed for ${flowName}:`, err.message);
    stateMachineId = `failed_${unitId}`;
  }

  return stateMachineId;
}
