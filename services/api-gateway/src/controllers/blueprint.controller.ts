import { Request, Response } from 'express';
import prisma from '../db/client';
import { llmExecutionService } from '../services/llm-execution.service';
import { getIO, WS_EVENTS } from '../ws';
import { SchemaCompilerService } from '../services/schema.compiler';
import { WorkflowSyncService } from '../services/workflow.sync';
import { PlatformAgentsService } from '../services/platform-agents.service';
import { PhasePushService } from '../services/phase-push.service';
import { FoundationDeploymentService } from '../services/foundation-deployment.service';

// ─── Helper: safely extract string param ─────────────────────
function p(req: Request, name: string): string {
  return req.params[name] as string;
}

export function computeMigrationDiff(draftObjects: any[], activeObjects: any[]) {
  const plan: any = { added: [], modified: [], deleted: [], requiresAcknowledgement: false };

  // Find Added and Modified
  for (const dObj of draftObjects) {
    const activeObj = activeObjects.find(a => a.name === dObj.name);
    if (!activeObj) {
      plan.added.push({ name: dObj.name, description: dObj.description, fields: dObj.fields });
    } else {
      const diff: any = { name: dObj.name, changes: [] };
      
      const dFields = dObj.fields || [];
      const aFields = activeObj.fields || [];
      
      for (const df of dFields) {
        const af = aFields.find((f: any) => f.name === df.name);
        if (!af) {
          diff.changes.push({ type: 'FIELD_ADDED', field: df.name });
        } else if (af.type !== df.type || af.isList !== df.isList) {
          diff.changes.push({ type: 'FIELD_TYPE_CHANGED', field: df.name, old: af.type, new: df.type });
          plan.requiresAcknowledgement = true;
        }
      }
      
      for (const af of aFields) {
        if (!dFields.find((f: any) => f.name === af.name)) {
           diff.changes.push({ type: 'FIELD_DELETED', field: af.name });
           plan.requiresAcknowledgement = true;
        }
      }

      if (diff.changes.length > 0) {
        plan.modified.push(diff);
      }
    }
  }

  // Find Deleted
  for (const aObj of activeObjects) {
    if (!draftObjects.find(d => d.name === aObj.name)) {
      plan.deleted.push({ name: aObj.name });
      plan.requiresAcknowledgement = true;
    }
  }

  return plan;
}

// ─── List Blueprints ─────────────────────────────────────────
export async function listBlueprints(req: Request, res: Response) {
  try {
    const { applicationId, tenantId } = req.query;
    const where: any = {};
    if (applicationId) where.applicationId = applicationId;
    if (tenantId) where.tenantId = tenantId;

    const blueprints = await prisma.blueprint.findMany({
      where,
      include: {
        versions: {
          select: { id: true, version: true, status: true, label: true, createdAt: true, publishedAt: true },
          orderBy: { version: 'desc' as const },
        },
        application: { select: { id: true, name: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json(blueprints);
  } catch (err: any) {
    console.error('[Blueprint] listBlueprints error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Create Blueprint ────────────────────────────────────────
export async function createBlueprint(req: Request, res: Response) {
  try {
    const { applicationId, tenantId, name, description } = req.body;
    if (!applicationId || !name) {
      return res.status(400).json({ error: 'applicationId and name are required' });
    }

    const blueprint = await prisma.blueprint.create({
      data: {
        applicationId,
        tenantId: tenantId || null,
        name,
        description: description || null,
      },
    });

    // Auto-create v1 DRAFT
    const version = await prisma.blueprintVersion.create({
      data: {
        blueprintId: blueprint.id,
        version: 1,
        status: 'DRAFT',
        createdBy: (req as any).user?.userId || null,
      },
    });

    res.status(201).json({ ...blueprint, versions: [version] });
  } catch (err: any) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'A blueprint with that name already exists for this application' });
    }
    console.error('[Blueprint] createBlueprint error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Get Blueprint ───────────────────────────────────────────
export async function getBlueprint(req: Request, res: Response) {
  try {
    const id = p(req, 'id');
    const bp = await prisma.blueprint.findUnique({
      where: { id },
      include: {
        versions: {
          select: { id: true, version: true, status: true, label: true, createdAt: true, publishedAt: true },
          orderBy: { version: 'desc' as const },
        },
        application: { select: { id: true, name: true } },
      },
    });
    if (!bp) return res.status(404).json({ error: 'Blueprint not found' });
    res.json(bp);
  } catch (err: any) {
    console.error('[Blueprint] getBlueprint error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Delete Blueprint ────────────────────────────────────────
export async function deleteBlueprint(req: Request, res: Response) {
  try {
    const id = p(req, 'id');
    await prisma.blueprint.delete({ where: { id } });
    res.json({ success: true });
  } catch (err: any) {
    console.error('[Blueprint] deleteBlueprint error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── List Versions ───────────────────────────────────────────
export async function listVersions(req: Request, res: Response) {
  try {
    const blueprintId = p(req, 'id');
    const versions = await prisma.blueprintVersion.findMany({
      where: { blueprintId },
      include: { _count: { select: { sections: true } } },
      orderBy: { version: 'desc' as const },
    });
    res.json(versions);
  } catch (err: any) {
    console.error('[Blueprint] listVersions error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Get Version (with all sections) ─────────────────────────
export async function getVersion(req: Request, res: Response) {
  try {
    const blueprintId = p(req, 'id');
    const vid = p(req, 'vid');
    const version = await prisma.blueprintVersion.findFirst({
      where: { blueprintId, id: vid },
      include: { sections: true },
    });
    if (!version) return res.status(404).json({ error: 'Version not found' });
    res.json(version);
  } catch (err: any) {
    console.error('[Blueprint] getVersion error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Migration AST Planner ───────────────────────────────────────────
export async function getMigrationPlan(req: Request, res: Response) {
  try {
    const blueprintId = p(req, 'id');
    const vid = p(req, 'vid');

    const draftVersion = await prisma.blueprintVersion.findFirst({
      where: { blueprintId, id: vid },
      include: { sections: true }
    });
    if (!draftVersion) return res.status(404).json({ error: 'Draft version not found' });

    const blueprint = await prisma.blueprint.findFirst({
      where: { id: blueprintId },
      include: { application: true }
    });
    if (!blueprint) return res.status(404).json({ error: 'Blueprint not found' });

    let activeVersion = null;
    if (blueprint.application && blueprint.application.activeBlueprintVersionId) {
       activeVersion = await prisma.blueprintVersion.findUnique({
         where: { id: blueprint.application.activeBlueprintVersionId },
         include: { sections: true }
       });
    }

    const draftObjects = (draftVersion.sections.find(s => s.sectionKey === 'business_objects')?.data as any[]) || [];
    const activeObjects = (activeVersion?.sections.find(s => s.sectionKey === 'business_objects')?.data as any[]) || [];

    const plan = computeMigrationDiff(draftObjects, activeObjects);

    res.json({ draftVersion: draftVersion.version, activeVersion: activeVersion?.version || null, plan });

  } catch (err: any) {
    console.error('[Blueprint] getMigrationPlan error:', err);
    res.status(500).json({ error: err.message });
  }
}



// ─── Activate Blueprint (Design Lock) ───────────────────────────
export async function getActivationPlan(req: Request, res: Response) {
  try {
    const id = p(req, 'id');
    const vid = p(req, 'vid');
    const plan = await FoundationDeploymentService.getActivationPlan(id, vid);
    res.json(plan);
  } catch (err: any) {
    console.error('[Blueprint] getActivationPlan error:', err);
    res.status(500).json({ error: err.message });
  }
}

export async function activateBlueprint(req: Request, res: Response) {
  try {
    const id = p(req, 'id');
    const vid = p(req, 'vid');
    const userId = (req as any).user?.id || null;
    const result = await FoundationDeploymentService.activateFoundation(id, vid, userId, req.body.label);
    res.json(result);
  } catch (err: any) {
    console.error('[Blueprint] activateBlueprint error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Phase-Scoped Publish ─────────────────────────────────────
export async function pushPhaseToRuntime(req: Request, res: Response) {
  try {
    const id = p(req, 'id');
    const phaseId = p(req, 'phaseId');
    const userId = (req as any).user?.id || null;

    const result = await PhasePushService.pushPhase(id, phaseId, userId);
    res.json(result);
  } catch (err: any) {
    console.error('[Blueprint] pushPhaseToRuntime error:', err);
    res.status(500).json({ error: err.message });
  }
}

export async function getPhasePushPlan(req: Request, res: Response) {
  try {
    const id = p(req, 'id');
    const phaseId = p(req, 'phaseId');
    const result = await PhasePushService.getPhasePushPlan(id, phaseId);
    res.json(result);
  } catch (err: any) {
    console.error('[Blueprint] getPhasePushPlan error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Deactivate Blueprint ────────────────────────────────────
export async function deactivateBlueprint(req: Request, res: Response) {
  try {
    const id = p(req, 'id');
    const blueprint = await prisma.blueprint.findFirst({
      where: { id },
      include: { application: true }
    });
    if (!blueprint) return res.status(404).json({ error: 'Blueprint not found' });
    
    if (blueprint.application && blueprint.application.activeBlueprintVersionId) {
      // Find the version to check if it belongs to this blueprint
      const activeVersion = await prisma.blueprintVersion.findUnique({
        where: { id: blueprint.application.activeBlueprintVersionId }
      });
      
      if (activeVersion && activeVersion.blueprintId === id) {
        // Detach from application
        await prisma.application.update({
          where: { id: blueprint.application.id },
          data: { activeBlueprintVersionId: null }
        });
        
        // Archive the previously active version
        await prisma.blueprintVersion.update({
          where: { id: activeVersion.id },
          data: { status: 'ARCHIVED' }
        });
        
        // Also broadcast the deactivation so clients can update their UI if needed
        try {
          getIO().to('broadcast').emit(WS_EVENTS.BLUEPRINT_PUBLISHED, { 
            applicationId: blueprint.application.id,
            blueprintId: null,
            version: null
          });
        } catch (e) {
          console.warn('[Blueprint Sync] Failed to emit BLUEPRINT_PUBLISHED event for deactivation:', e);
        }
      }
    }
    res.json({ success: true, message: 'Blueprint deactivated successfully' });
  } catch (err: any) {
    console.error('[Blueprint] deactivateBlueprint error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Get Synced Runtime Assets ────────────────────────────────
export async function getSyncedAssets(req: Request, res: Response) {
  try {
    const blueprintId = p(req, 'id');
    // We only care about assets if this blueprint has a PUBLISHED (or any DRAFT) version 
    // that describes them. Let's find the latest draft or published version.
    const version = await prisma.blueprintVersion.findFirst({
      where: { blueprintId },
      orderBy: { version: 'desc' as const },
      include: { sections: true },
    });
    
    if (!version) return res.json({ schemas: [], pages: [] });

    // Extract names and slugs
    const schemaNames: string[] = [];
    const pageSlugs: string[] = [];

    const objectsSec = version.sections.find((s: any) => s.sectionKey === 'business_objects');
    if (objectsSec && Array.isArray(objectsSec.data)) {
      schemaNames.push(...objectsSec.data.map((o: any) => o.name));
    }

    const expSec = version.sections.find((s: any) => s.sectionKey === 'capabilities/experiences');
    if (expSec && Array.isArray(expSec.data)) {
      pageSlugs.push(...expSec.data.map((e: any) => e.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')));
    }

    // Attempt to query the actual records inside the database
    const [schemas, pages] = await Promise.all([
      schemaNames.length > 0 ? prisma.apiSchema.findMany({ where: { name: { in: schemaNames } }, select: { id: true, name: true, description: true } }) : Promise.resolve([]),
      pageSlugs.length > 0 ? prisma.page.findMany({ where: { slug: { in: pageSlugs } }, select: { id: true, title: true, slug: true, status: true } }) : Promise.resolve([])
    ]);

    res.json({ schemas, pages });
  } catch (err: any) {
    console.error('[Blueprint] getSyncedAssets error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Get All Sections (for latest draft) ─────────────────────
export async function getAllSections(req: Request, res: Response) {
  try {
    const blueprintId = p(req, 'id');
    // Find the latest DRAFT version for this blueprint
    const draft = await prisma.blueprintVersion.findFirst({
      where: { blueprintId, status: 'DRAFT' },
      orderBy: { version: 'desc' as const },
      include: { sections: true },
    });
    if (!draft) return res.status(404).json({ error: 'No draft version found' });

    res.json({
      versionId: draft.id,
      version: draft.version,
      status: draft.status,
      sections: draft.sections,
    });
  } catch (err: any) {
    console.error('[Blueprint] getAllSections error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Get One Section ─────────────────────────────────────────
export async function getSection(req: Request, res: Response) {
  try {
    const id = p(req, 'id');
    const type = p(req, 'type');
    const key = p(req, 'key');

    // Find latest DRAFT
    const draft = await prisma.blueprintVersion.findFirst({
      where: { blueprintId: id, status: 'DRAFT' },
      orderBy: { version: 'desc' as const },
    });
    if (!draft) return res.status(404).json({ error: 'No draft version found' });

    const section = await prisma.blueprintSection.findUnique({
      where: {
        versionId_sectionType_sectionKey: {
          versionId: draft.id,
          sectionType: type,
          sectionKey: key,
        },
      },
    });
    if (!section) return res.status(404).json({ error: 'Section not found' });

    res.json(section);
  } catch (err: any) {
    console.error('[Blueprint] getSection error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Upsert One Section ─────────────────────────────────────
export async function putSection(req: Request, res: Response) {
  try {
    const id = p(req, 'id');
    const type = p(req, 'type');
    const key = p(req, 'key');
    const { data } = req.body;
    if (data === undefined) return res.status(400).json({ error: 'data field is required' });

    // Find latest DRAFT
    const draft = await prisma.blueprintVersion.findFirst({
      where: { blueprintId: id, status: 'DRAFT' },
      orderBy: { version: 'desc' as const },
    });
    if (!draft) return res.status(404).json({ error: 'No draft version found' });

    const section = await prisma.blueprintSection.upsert({
      where: {
        versionId_sectionType_sectionKey: {
          versionId: draft.id,
          sectionType: type,
          sectionKey: key,
        },
      },
      update: { data },
      create: {
        versionId: draft.id,
        sectionType: type,
        sectionKey: key,
        data,
      },
    });

    res.json(section);
  } catch (err: any) {
    console.error('[Blueprint] putSection error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Delete One Section ──────────────────────────────────────
export async function deleteSection(req: Request, res: Response) {
  try {
    const id = p(req, 'id');
    const type = p(req, 'type');
    const key = p(req, 'key');

    const draft = await prisma.blueprintVersion.findFirst({
      where: { blueprintId: id, status: 'DRAFT' },
      orderBy: { version: 'desc' as const },
    });
    if (!draft) return res.status(404).json({ error: 'No draft version found' });

    await prisma.blueprintSection.delete({
      where: {
        versionId_sectionType_sectionKey: {
          versionId: draft.id,
          sectionType: type,
          sectionKey: key,
        },
      },
    });

    res.json({ success: true });
  } catch (err: any) {
    console.error('[Blueprint] deleteSection error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Generate Blueprint with AI ──────────────────────────────
export async function generateBlueprint(req: Request, res: Response) {
  try {
    const { applicationId, tenantId, prompt } = req.body;
    if (!applicationId || !prompt) {
      return res.status(400).json({ error: 'applicationId and prompt are required' });
    }

    const agent = await prisma.aiAgent.findFirst({
      where: { id: 'blueprint-architect' }
    });

    if (!agent) {
      return res.status(500).json({ error: 'Blueprint Architect Agent not configured on this environment.' });
    }

    const systemPrompt = agent.systemPrompt || '';

    const jsonStr = await llmExecutionService.executePrompt("GEMINI", "gemini-2.5-flash", systemPrompt, prompt, {
      outputSchema: "{ type: 'object' }" // Hinting we want object
    });

    let projectData;
    try {
      let cleanJson = jsonStr.trim();
      if (cleanJson.startsWith('```json')) cleanJson = cleanJson.replace(/^```json/, '');
      if (cleanJson.startsWith('```')) cleanJson = cleanJson.replace(/^```/, '');
      if (cleanJson.endsWith('```')) cleanJson = cleanJson.replace(/```$/, '');
      cleanJson = cleanJson.trim();
      projectData = JSON.parse(cleanJson);
    } catch(e) {
      console.warn("Failed to natively parse Gemini JSON output, falling back to safe defaults.", e);
      projectData = {
        project_name: "Generated App",
        strategy: { solution_statement: prompt, capabilities: { experiences: [] } },
        architecture: { business_objects: [] },
        solution_intent: { details: { user_stories: [] } }
      };
    }

    // 1. Create Blueprint
    const blueprint = await prisma.blueprint.create({
      data: {
        applicationId,
        tenantId: tenantId || null,
        name: `${projectData.project_name || "Generated App"} - ${Math.random().toString(36).substring(2, 6)}`,
        description: projectData.strategy?.solution_statement || "AI Generated Blueprint",
      },
    });

    // 2. We can just reuse importBlueprint logic technically, but let's just create draft directly here
    const draft = await prisma.blueprintVersion.create({
      data: {
        blueprintId: blueprint.id,
        version: 1,
        status: 'DRAFT',
        createdBy: (req as any).user?.userId || null,
      },
    });

    // Decompose sections
    const sections: any[] = [];
    sections.push({ sectionType: 'metadata', sectionKey: 'project', data: { project_name: projectData.project_name } });
    if (projectData.strategy) {
      sections.push({ sectionType: 'strategy', sectionKey: 'context', data: { problem_statement: projectData.strategy.problem_statement, solution_statement: projectData.strategy.solution_statement } });
      sections.push({ sectionType: 'strategy', sectionKey: 'user_groups', data: projectData.strategy.user_groups || [] });
      sections.push({ sectionType: 'strategy', sectionKey: 'capabilities/experiences', data: projectData.strategy.capabilities?.experiences || [] });
    }
    if (projectData.architecture) {
      sections.push({ sectionType: 'architecture', sectionKey: 'business_objects', data: projectData.architecture.business_objects || [] });
    }
    if (projectData.solution_intent) {
      sections.push({ sectionType: 'solution_intent', sectionKey: 'user_stories', data: projectData.solution_intent.details?.user_stories || [] });
    }

    await prisma.blueprintSection.createMany({
      data: sections.map((s) => ({
        versionId: draft.id,
        sectionType: s.sectionType,
        sectionKey: s.sectionKey,
        data: s.data,
      })),
    });

    res.json({ id: blueprint.id, name: blueprint.name });
  } catch (err: any) {
    console.error('[Blueprint] generateBlueprint error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Import Full Blueprint ───────────────────────────────────
// Accepts a full DesignTimeProject and decomposes into sections
export async function importBlueprint(req: Request, res: Response) {
  try {
    const id = p(req, 'id');
    const { project } = req.body;
    if (!project) return res.status(400).json({ error: 'project payload is required' });

    // Find or create DRAFT
    let draft = await prisma.blueprintVersion.findFirst({
      where: { blueprintId: id, status: 'DRAFT' },
      orderBy: { version: 'desc' as const },
    });
    if (!draft) {
      // Find the max version
      const maxVer = await prisma.blueprintVersion.findFirst({
        where: { blueprintId: id },
        orderBy: { version: 'desc' as const },
      });
      draft = await prisma.blueprintVersion.create({
        data: {
          blueprintId: id,
          version: (maxVer?.version || 0) + 1,
          status: 'DRAFT',
          createdBy: (req as any).user?.userId || null,
        },
      });
    }

    // Clear existing sections for this draft
    await prisma.blueprintSection.deleteMany({ where: { versionId: draft.id } });

    // Decompose into sections
    const sections: { sectionType: string; sectionKey: string; data: any }[] = [];

    // Metadata
    sections.push({
      sectionType: 'metadata',
      sectionKey: 'project',
      data: {
        project_id: project.project_id,
        project_name: project.project_name,
        metadata: project.metadata,
      },
    });

    // Strategy
    if (project.strategy) {
      const s = project.strategy;
      sections.push({ sectionType: 'strategy', sectionKey: 'context', data: { problem_statement: s.problem_statement, solution_statement: s.solution_statement, introduction: s.introduction } });
      sections.push({ sectionType: 'strategy', sectionKey: 'user_groups', data: s.user_groups || [] });
      sections.push({ sectionType: 'strategy', sectionKey: 'value_streams', data: s.value_streams || [] });
      sections.push({ sectionType: 'strategy', sectionKey: 'constraints', data: s.constraints || [] });
      sections.push({ sectionType: 'strategy', sectionKey: 'success_measures', data: s.success_measures || [] });
      if (s.capabilities) {
        sections.push({ sectionType: 'strategy', sectionKey: 'capabilities/experiences', data: s.capabilities.experiences || [] });
        sections.push({ sectionType: 'strategy', sectionKey: 'capabilities/agents', data: s.capabilities.agents || [] });
        sections.push({ sectionType: 'strategy', sectionKey: 'capabilities/workflows', data: s.capabilities.workflows || [] });
        sections.push({ sectionType: 'strategy', sectionKey: 'capabilities/integrations', data: s.capabilities.integrations || [] });
        sections.push({ sectionType: 'strategy', sectionKey: 'capabilities/foundations', data: s.capabilities.foundations || [] });
      }
      if (s.functions) {
        sections.push({ sectionType: 'strategy', sectionKey: 'functions/use_cases', data: s.functions.use_cases || [] });
        sections.push({ sectionType: 'strategy', sectionKey: 'functions/skills', data: s.functions.skills || [] });
        sections.push({ sectionType: 'strategy', sectionKey: 'functions/workflow_steps', data: s.functions.workflow_steps || [] });
        sections.push({ sectionType: 'strategy', sectionKey: 'functions/systems', data: s.functions.systems || [] });
        sections.push({ sectionType: 'strategy', sectionKey: 'functions/subsystems', data: s.functions.subsystems || [] });
      }
      if (s.details) {
        sections.push({ sectionType: 'solution_intent', sectionKey: 'user_stories', data: s.details.user_stories || [] });
        sections.push({ sectionType: 'solution_intent', sectionKey: 'agent_tools', data: s.details.agent_tools || [] });
        sections.push({ sectionType: 'solution_intent', sectionKey: 'workflow_actions', data: s.details.workflow_actions || [] });
        sections.push({ sectionType: 'solution_intent', sectionKey: 'specs', data: s.details.specs || [] });
        sections.push({ sectionType: 'solution_intent', sectionKey: 'configurations', data: s.details.configurations || [] });
      }
    }

    // Architecture
    if (project.architecture) {
      const a = project.architecture;
      sections.push({ sectionType: 'architecture', sectionKey: 'pages', data: a.pages || [] });
      sections.push({ sectionType: 'architecture', sectionKey: 'business_objects', data: a.business_objects || [] });
      sections.push({ sectionType: 'architecture', sectionKey: 'flow_items', data: a.flow_items || [] });
      sections.push({ sectionType: 'architecture', sectionKey: 'state_models', data: a.state_models || [] });
      sections.push({ sectionType: 'architecture', sectionKey: 'system_components', data: a.system_components || [] });
    }

    // Solution Intent
    if (project.solution_intent) {
      const si = project.solution_intent;
      sections.push({ sectionType: 'solution_intent', sectionKey: 'test_cases', data: si.test_cases || [] });
      sections.push({ sectionType: 'solution_intent', sectionKey: 'phases', data: si.phases || [] });
      sections.push({ sectionType: 'solution_intent', sectionKey: 'demos', data: si.demos || [] });
      sections.push({ sectionType: 'solution_intent', sectionKey: 'phase_capability_map', data: si.phase_capability_map || [] });
      sections.push({ sectionType: 'solution_intent', sectionKey: 'active_phase_id', data: si.active_phase_id || '' });
      sections.push({ sectionType: 'solution_intent', sectionKey: 'phase_history', data: si.phase_history || [] });
    }

    // Bulk insert
    await prisma.blueprintSection.createMany({
      data: sections.map((s) => ({
        versionId: draft!.id,
        sectionType: s.sectionType,
        sectionKey: s.sectionKey,
        data: s.data,
      })),
    });

    res.json({
      blueprintId: id,
      versionId: draft.id,
      version: draft.version,
      sectionsCreated: sections.length,
      sectionKeys: sections.map((s) => `${s.sectionType}/${s.sectionKey}`),
    });
  } catch (err: any) {
    console.error('[Blueprint] importBlueprint error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Export Full Blueprint ───────────────────────────────────
// Reassembles sections into a DesignTimeProject
export async function exportBlueprint(req: Request, res: Response) {
  try {
    const id = p(req, 'id');
    const versionId = req.query.versionId as string | undefined;

    // Find version (specific or latest draft)
    let version;
    if (versionId) {
      version = await prisma.blueprintVersion.findFirst({
        where: { id: versionId, blueprintId: id },
        include: { sections: true },
      });
    } else {
      version = await prisma.blueprintVersion.findFirst({
        where: { blueprintId: id, status: 'DRAFT' },
        orderBy: { version: 'desc' as const },
        include: { sections: true },
      });
    }
    if (!version) return res.status(404).json({ error: 'Version not found' });

    // Build a lookup
    const sectionMap = new Map<string, any>();
    for (const s of version.sections) {
      const data = typeof s.data === 'string' ? JSON.parse(s.data) : s.data;
      sectionMap.set(`${s.sectionType}/${s.sectionKey}`, data);
    }

    const get = (type: string, key: string, fallback: any = []) => sectionMap.get(`${type}/${key}`) ?? fallback;
    const meta = get('metadata', 'project', {});
    const ctx = get('strategy', 'context', {});

    const project = {
      project_id: meta.project_id || id,
      project_name: meta.project_name || 'Unnamed Blueprint',
      strategy: {
        problem_statement: ctx.problem_statement || '',
        solution_statement: ctx.solution_statement || '',
        introduction: ctx.introduction || '',
        user_groups: get('strategy', 'user_groups'),
        value_streams: get('strategy', 'value_streams'),
        constraints: get('strategy', 'constraints'),
        success_measures: get('strategy', 'success_measures'),
        capabilities: {
          experiences: get('strategy', 'capabilities/experiences'),
          agents: get('strategy', 'capabilities/agents'),
          workflows: get('strategy', 'capabilities/workflows'),
          integrations: get('strategy', 'capabilities/integrations'),
          foundations: get('strategy', 'capabilities/foundations'),
        },
        functions: {
          use_cases: get('strategy', 'functions/use_cases'),
          skills: get('strategy', 'functions/skills'),
          workflow_steps: get('strategy', 'functions/workflow_steps'),
          systems: get('strategy', 'functions/systems'),
          subsystems: get('strategy', 'functions/subsystems'),
        },
        details: {
          user_stories: get('solution_intent', 'user_stories'),
          agent_tools: get('solution_intent', 'agent_tools'),
          workflow_actions: get('solution_intent', 'workflow_actions'),
          specs: get('solution_intent', 'specs'),
          configurations: get('solution_intent', 'configurations'),
        },
      },
      architecture: {
        pages: get('architecture', 'pages'),
        business_objects: get('architecture', 'business_objects'),
        flow_items: get('architecture', 'flow_items'),
        state_models: get('architecture', 'state_models'),
        system_components: get('architecture', 'system_components'),
      },
      solution_intent: {
        test_cases: get('solution_intent', 'test_cases'),
        phases: get('solution_intent', 'phases'),
        demos: get('solution_intent', 'demos'),
        phase_capability_map: get('solution_intent', 'phase_capability_map', []),
        active_phase_id: get('solution_intent', 'active_phase_id', ''),
        phase_history: get('solution_intent', 'phase_history', []),
      },
      metadata: meta.metadata || {
        created_date: new Date().toISOString().split('T')[0],
        status: 'Draft',
        blueprint_owner: '',
        version: `${version.version}.0.0`,
        created_by: '',
        last_updated: new Date().toISOString().split('T')[0],
      },
    };

    res.json({
      blueprintId: id,
      versionId: version.id,
      version: version.version,
      status: version.status,
      project,
    });
  } catch (err: any) {
    console.error('[Blueprint] exportBlueprint error:', err);
    res.status(500).json({ error: err.message });
  }
}

// "?"?"? AI Page Generation "?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?
export async function generatePageDesign(req: Request, res: Response) {
  try {
    const blueprintId = p(req, 'id');
    const pageId = p(req, 'pageId');
    const { prompt, editorType } = req.body;

    if (!prompt) return res.status(400).json({ error: 'Missing prompt text.' });

    const page = await prisma.page.findUnique({ where: { id: pageId } });
    if (!page) return res.status(404).json({ error: 'Page not found.' });

    let finalContent = null;
    let finalComponentType = editorType === 'block' ? 'cms-page' : 'advanced-page';

    if (editorType === 'block') {
      const systemPrompt = `You are an expert UI block builder. Convert the user's design instructions into an array of ASTBlock JSON objects representing the page layout.
Available blocks:
- "Grid Header": props: { title, subtitle }
- "Grid Body": props: { columns: "1"|"2"|"3" }
- "Text Block": props: { content }
- "Data Table": props: { items: "{{items}}", columns: "[{key, label}]" }
- "Kanban Board": props: { items, stages, stageField, titleField }
Each block should look like: { id: "unique_id", type: "Block Name", props: {...}, children: [...] }. Ensure there is one root wrapping layout block (e.g., Grid Body) if it makes sense.`;

      const schema = `[{ "id": "string", "type": "string", "props": {}, "children": [] }]`;
      const aiResponse = await llmExecutionService.executePrompt("OPENAI", "gpt-4o", systemPrompt, prompt, { outputSchema: schema });
      
      try {
        finalContent = JSON.parse(aiResponse);
      } catch (e) {
        return res.status(500).json({ error: 'AI failed to output valid JSON layout.' });
      }
    } else {
      const systemPrompt = `You are an expert React Advanced Page Engineer. Translate the user's layout demands into an AgentFirstPageData structure. The source must contain an executable React component matching AppSimple UI components heavily utilizing TailwindCSS.`;
      const schema = `{ "page_code": { "engine": "react", "source": "export default function Output() { return <div>My Page</div>; }", "transformSource": "", "returnSource": "", "dependencies": {} }, "page_data": { "schema": {}, "dynamic_bindings": [], "mock_payload": {}, "queries": [] }, "page_config": { "seo": { "title": "...", "description": "..." }, "security": { "public": false, "roles": [] } } }`;
      
      const aiResponse = await llmExecutionService.executePrompt("OPENAI", "gpt-4o", systemPrompt, prompt, { outputSchema: schema });
      
      try {
        finalContent = JSON.parse(aiResponse);
      } catch (e) {
        return res.status(500).json({ error: 'AI failed to output valid AgentFirst json structure.' });
      }
    }

    await prisma.page.update({
      where: { id: pageId },
      data: {
        component: finalComponentType,
        content: finalContent
      }
    });

    res.json({ success: true });
  } catch (err: any) {
    console.error('generatePageDesign error:', err);
    res.status(500).json({ error: err.message || 'Internal error during generation.' });
  }
}

// ─── Cleanup: Detached Schemas ────────────────────────────────
export async function getDetachedSchemas(req: Request, res: Response) {
  try {
    const templates = await prisma.spokeTemplate.findMany({
      include: { application: true }
    });

    const apps = await prisma.application.findMany({
      where: { activeBlueprintVersionId: { not: null } },
      include: {
        activeBlueprintVersion: {
          include: { sections: true }
        }
      }
    });

    const activeObjectsPerApp: Record<string, Set<string>> = {};
    for (const app of apps) {
      const boSection = app.activeBlueprintVersion?.sections.find((s: any) => s.sectionKey === 'business_objects');
      const objects = (boSection?.data as any[]) || [];
      activeObjectsPerApp[app.id] = new Set(objects.map(o => o.name));
    }

    const detached = templates.filter(t => {
      const activeObjects = activeObjectsPerApp[t.applicationId];
      if (!activeObjects) return true;
      return !activeObjects.has(t.name);
    });

    res.json(detached);
  } catch (err: any) {
    console.error('[Blueprint] getDetachedSchemas error:', err);
    res.status(500).json({ error: err.message });
  }
}

export async function purgeDetachedSchema(req: Request, res: Response) {
  try {
    const id = p(req, 'id');
    const template = await prisma.spokeTemplate.findUnique({ where: { id } });
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    await prisma.spokeTemplate.delete({ where: { id } });

    await prisma.apiSchema.deleteMany({
      where: { name: template.name }
    });

    await prisma.modelMetadata.deleteMany({
      where: { modelName: template.name }
    });

    res.json({ success: true, message: `Successfully purged detached schema: ${template.name}` });
  } catch (err: any) {
    console.error('[Blueprint] purgeDetachedSchema error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Push History ─────────────────────────────────────────────
export async function getPushHistory(req: Request, res: Response) {
  try {
    const blueprintId = p(req, 'id');
    const phaseId = p(req, 'phaseId');

    const runs = await prisma.deploymentRun.findMany({
      where: { blueprintId, phaseId },
      orderBy: { startedAt: 'desc' },
      include: {
        units: {
          select: {
            id: true, unitType: true, artifactName: true, status: true,
            runtimeId: true, errorMessage: true, startedAt: true, completedAt: true,
            _count: { select: { llmCalls: true } },
          },
          orderBy: { startedAt: 'asc' },
        },
      },
    });

    res.json(runs);
  } catch (err: any) {
    console.error('[Blueprint] getPushHistory error:', err);
    res.status(500).json({ error: err.message });
  }
}

// ─── Push Run Detail ──────────────────────────────────────────
export async function getPushRun(req: Request, res: Response) {
  try {
    const runId = p(req, 'runId');

    const run = await prisma.deploymentRun.findUnique({
      where: { id: runId },
      include: {
        units: {
          orderBy: { startedAt: 'asc' },
          include: {
            llmCalls: {
              orderBy: { callIndex: 'asc' },
            },
          },
        },
      },
    });

    if (!run) return res.status(404).json({ error: 'Push run not found' });
    res.json(run);
  } catch (err: any) {
    console.error('[Blueprint] getPushRun error:', err);
    res.status(500).json({ error: err.message });
  }
}
