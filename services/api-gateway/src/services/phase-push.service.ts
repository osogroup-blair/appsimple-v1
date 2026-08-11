/**
 * PhasePushService
 * ─────────────────────────────────────────────────────────────
 * Orchestrates a phase build:
 *  1. Resolves Architecture Objects from Phase → Capabilities → L2 → Arch
 *  2. Creates a DeploymentRun + DeploymentUnit per buildable object
 *  3. Skips units that already have a runtimeId (idempotent)
 *  4. Dispatches pages and non-state workflow items to PhaseProvisionService
 *  5. Emits per-unit WebSocket events throughout
 *  6. Finalizes the run with a summary
 */

import prisma from '../db/client';
import { getIO } from '../ws';
import { provisionPage, provisionFlowItem } from './phase-provision.service';

// ─── WS Helpers ──────────────────────────────────────────────

function emitProgress(msg: string, percent: number, extra?: object) {
  try {
    getIO().to('broadcast').emit('PUBLISH_PROGRESS', { message: msg, percent, ...extra });
  } catch (e) {
    console.warn('[PhasePush] Failed to emit PUBLISH_PROGRESS:', e);
  }
}

function emitUnitEvent(event: string, payload: object) {
  try {
    getIO().to('broadcast').emit(event, payload);
  } catch (e) {
    console.warn(`[PhasePush] Failed to emit ${event}:`, e);
  }
}

// ─── Section Reader ───────────────────────────────────────────

function buildSectionReader(sections: any[]) {
  return function getSectionData(sectionKey: string): any[] {
    const sec = sections.find((s: any) => s.sectionKey === sectionKey);
    return sec && Array.isArray(sec.data) ? sec.data : [];
  };
}

// ─── Unit Resolver ────────────────────────────────────────────
// Walks Phase → capability_refs → L2 use cases/workflow steps → Architecture Objects

function resolveUnits(phase: any, sections: any[]): Array<{
  type: 'business_object' | 'page' | 'flow_item';
  artifactId: string;
  artifactName: string;
  artifact: any;
  linkedUseCase: any | null;
  linkedUserStories: any[];
  relatedBos: any[];
}> {
  const get = buildSectionReader(sections);

  const phaseCapabilitySet = new Set<string>(phase.capability_refs || []);

  // L2 collections
  const allUseCases: any[]      = get('functions/use_cases');
  const allWorkflowSteps: any[] = get('functions/workflow_steps');

  // Architecture collections
  const allBos: any[]       = get('business_objects');
  const allPages: any[]     = get('pages');
  const allFlowItems: any[] = get('flow_items');

  // L3 details (for use case context)
  const allUserStories: any[] = get('user_stories');

  // ── Filter L2 by phase capability membership ──────────────
  const phaseUseCases = allUseCases.filter((uc: any) =>
    phaseCapabilitySet.has(uc.capability_ref) ||
    (Array.isArray(uc.phase_ref_id) ? uc.phase_ref_id.includes(phase.phase_id) : uc.phase_ref_id === phase.phase_id)
  );

  const phaseWorkflowSteps = allWorkflowSteps.filter((ws: any) =>
    phaseCapabilitySet.has(ws.capability_ref) ||
    (Array.isArray(ws.phase_ref_id) ? ws.phase_ref_id.includes(phase.phase_id) : ws.phase_ref_id === phase.phase_id)
  );

  // ── Collect all artifact refs from L2 items ───────────────
  const boRefIds    = new Set<string>();
  const pageRefIds  = new Set<string>();
  const fiRefIds    = new Set<string>();

  for (const uc of phaseUseCases) {
    (uc.business_object_refs || []).forEach((r: string) => boRefIds.add(r));
    (uc.pages || []).forEach((p: any) => {
      if (typeof p === 'string') pageRefIds.add(p);
      else if (p.page_id) pageRefIds.add(p.page_id);
      else if (p.id) pageRefIds.add(p.id);
    });
    (uc.flow_item_refs || []).forEach((r: string) => fiRefIds.add(r));
  }

  for (const ws of phaseWorkflowSteps) {
    (ws.business_object_refs || []).forEach((r: string) => boRefIds.add(r));
    (ws.input_object_refs || []).forEach((r: string) => boRefIds.add(r));
    (ws.output_object_refs || []).forEach((r: string) => boRefIds.add(r));
    (ws.flow_item_refs || []).forEach((r: string) => fiRefIds.add(r));
    (ws.input_flow_item_refs || []).forEach((r: string) => fiRefIds.add(r));
    (ws.output_flow_item_refs || []).forEach((r: string) => fiRefIds.add(r));
  }

  // Also include BOs and FlowItems with direct phase_ref_id
  allBos.forEach((bo: any) => {
    const refs = Array.isArray(bo.phase_ref_id) ? bo.phase_ref_id : [bo.phase_ref_id];
    if (refs.includes(phase.phase_id)) boRefIds.add(bo.object_id || bo.id || bo.name);
  });
  allFlowItems.forEach((fi: any) => {
    const refs = Array.isArray(fi.phase_ref_id) ? fi.phase_ref_id : [fi.phase_ref_id];
    if (refs.includes(phase.phase_id)) fiRefIds.add(fi.flow_item_id || fi.id);
  });

  // ── Resolve Architecture Objects ──────────────────────────
  const units: ReturnType<typeof resolveUnits> = [];

  // -- Business Objects --
  const resolvedBos = allBos.filter((bo: any) =>
    boRefIds.has(bo.object_id) || boRefIds.has(bo.id) || boRefIds.has(bo.name)
  );
  // Deduplicate by name
  const seenBoNames = new Set<string>();
  for (const bo of resolvedBos) {
    if (seenBoNames.has(bo.name)) continue;
    seenBoNames.add(bo.name);
    units.push({
      type: 'business_object',
      artifactId: bo.object_id || bo.id || bo.name,
      artifactName: bo.name,
      artifact: bo,
      linkedUseCase: null,
      linkedUserStories: [],
      relatedBos: [],
    });
  }

  // -- Pages --
  const resolvedPages = allPages.filter((pg: any) =>
    pageRefIds.has(pg.page_id) || pageRefIds.has(pg.id) || pageRefIds.has(pg.name)
  );
  for (const pg of resolvedPages) {
    // Find the use case that references this page
    const linkedUc = phaseUseCases.find((uc: any) =>
      (uc.pages || []).some((p: any) =>
        p === pg.page_id || p === pg.id || p?.page_id === pg.page_id || p?.id === pg.id
      )
    );
    // Gather BOs linked via data_object_refs or use case business_object_refs
    const pageBos = allBos.filter((bo: any) =>
      (pg.data_object_refs || []).some((ref: string) =>
        ref === bo.object_id || ref === bo.id || ref === bo.name
      ) ||
      (linkedUc?.business_object_refs || []).some((ref: string) =>
        ref === bo.object_id || ref === bo.id || ref === bo.name
      )
    );
    const linkedStories = allUserStories.filter((us: any) => us.function_ref === linkedUc?.function_id);

    units.push({
      type: 'page',
      artifactId: pg.page_id || pg.id || pg.name,
      artifactName: pg.name || pg.title || 'Untitled Page',
      artifact: pg,
      linkedUseCase: linkedUc || null,
      linkedUserStories: linkedStories,
      relatedBos: pageBos.length > 0 ? pageBos : resolvedBos,
    });
  }

  // -- Flow Items --
  const resolvedFis = allFlowItems.filter((fi: any) =>
    fiRefIds.has(fi.flow_item_id) || fiRefIds.has(fi.id)
  );
  for (const fi of resolvedFis) {
    const relatedFiBos = allBos.filter((bo: any) =>
      (fi.business_object_refs || []).some((ref: string) =>
        ref === bo.object_id || ref === bo.id || ref === bo.name
      )
    );
    units.push({
      type: 'flow_item',
      artifactId: fi.flow_item_id || fi.id,
      artifactName: fi.name,
      artifact: fi,
      linkedUseCase: null,
      linkedUserStories: [],
      relatedBos: relatedFiBos.length > 0 ? relatedFiBos : resolvedBos,
    });
  }

  return units;
}

// ─── Main Push Orchestrator ───────────────────────────────────

export class PhasePushService {
  static async getPhasePushPlan(blueprintId: string, phaseId: string) {
    const { blueprint, version } = await this.getActiveBlueprintVersion(blueprintId);
    const phase = this.getPhase(version.sections, phaseId);
    const stateModels = buildSectionReader(version.sections)('state_models');
    const resolvedUnits = this.filterPhaseBuildUnits(resolveUnits(phase, version.sections), stateModels);

    return {
      blueprintId,
      blueprintVersionId: version.id,
      phaseId,
      units: resolvedUnits.map(u => ({
        unitType: u.type,
        artifactId: u.artifactId,
        artifactName: u.artifactName,
      })),
      counts: {
        pages: resolvedUnits.filter(u => u.type === 'page').length,
        flowItems: resolvedUnits.filter(u => u.type === 'flow_item').length,
      },
      canBuild: resolvedUnits.length > 0,
      applicationId: blueprint.application.id,
    };
  }

  private static async getActiveBlueprintVersion(blueprintId: string) {
    const blueprint = await prisma.blueprint.findFirst({
      where: { id: blueprintId },
      include: { application: true },
    });
    if (!blueprint) throw new Error('Blueprint not found');
    if (blueprint.application.id === 'admin-app') throw new Error('Cannot build phases for the admin app');
    if (!blueprint.application.activeBlueprintVersionId) {
      throw new Error('Blueprint foundation must be activated before phases can be built');
    }

    const version = await prisma.blueprintVersion.findFirst({
      where: {
        id: blueprint.application.activeBlueprintVersionId,
        blueprintId,
        status: 'PUBLISHED',
      },
      include: { sections: true },
    });
    if (!version) throw new Error('Active published version not found for this blueprint');

    return { blueprint, version };
  }

  private static getPhase(sections: any[], phaseId: string) {
    const get = buildSectionReader(sections);
    const phase = get('phases').find((p: any) => p.phase_id === phaseId);
    if (!phase) throw new Error(`Phase ${phaseId} not found in active blueprint`);
    return phase;
  }

  private static filterPhaseBuildUnits(units: ReturnType<typeof resolveUnits>, stateModels: any[]) {
    return units.filter(u => {
      if (u.type === 'business_object') return false;
      if (u.type !== 'flow_item') return true;
      const flowItem = u.artifact || {};
      return !flowItem.state_model_ref && !stateModels.some((sm: any) =>
        sm.applies_to_ref === flowItem.flow_item_id ||
        sm.applies_to_ref === flowItem.id
      );
    });
  }

  static async pushPhase(blueprintId: string, phaseId: string, userId: string | null) {
    emitProgress(`Initializing push for phase ${phaseId}...`, 5);

    // ── Load Active Published Blueprint ───────────────────────
    const { blueprint, version } = await this.getActiveBlueprintVersion(blueprintId);
    const get = buildSectionReader(version.sections);

    // ── Find Phase ────────────────────────────────────────────
    const phase = this.getPhase(version.sections, phaseId);

    const phaseContext = { name: phase.name, summary: phase.summary || '' };

    // ── Resolve Architecture Units ────────────────────────────
    emitProgress('Resolving architecture objects for phase...', 10);
    const stateModels = get('state_models');
    const resolvedUnits = this.filterPhaseBuildUnits(resolveUnits(phase, version.sections), stateModels);

    if (resolvedUnits.length === 0) {
      const noopRun = await prisma.deploymentRun.create({
        data: {
          blueprintId,
          blueprintVersionId: version.id,
          applicationId: blueprint.application.id,
          phaseId,
          type: 'PHASE_BUILD',
          status: 'NOOP',
          triggeredBy: userId ?? 'SYSTEM',
          completedAt: new Date(),
          summary: { unitsTotal: 0, unitsComplete: 0, unitsFailed: 0 },
        },
      });
      return {
        success: false,
        runId: noopRun.id,
        status: 'NOOP',
        message: 'No phase build units resolved. Pages and non-state workflow flow items are built from Solution Intent; data objects and state machines are handled by activation.',
        schemasCreated: 0,
        pagesCreated: 0,
        workflowsCreated: 0,
        seedTemplates: 0,
        summary: { unitsTotal: 0, unitsComplete: 0, unitsFailed: 0 },
        units: [],
      };
    }

    // ── Create DeploymentRun ───────────────────────────────────
    const run = await prisma.deploymentRun.create({
      data: {
        blueprintId,
        blueprintVersionId: version.id,
        phaseId,
        applicationId: blueprint.application.id,
        type: 'PHASE_BUILD',
        status: 'RUNNING',
        triggeredBy: userId ?? 'SYSTEM',
        summary: { unitsTotal: resolvedUnits.length, unitsComplete: 0, unitsFailed: 0 },
      },
    });

    emitProgress(`Phase ${phaseId}: ${resolvedUnits.length} units queued`, 15, { runId: run.id });

    const phaseWorkflowSteps = get('functions/workflow_steps').filter((ws: any) =>
      (phase.capability_refs || []).some((capId: string) => ws.capability_ref === capId) ||
      (Array.isArray(ws.phase_ref_id) ? ws.phase_ref_id.includes(phaseId) : ws.phase_ref_id === phaseId)
    );

    let unitsComplete = 0;
    let unitsFailed = 0;

    const unitResults: Array<{ unitId: string; type: string; artifactName: string; status: string; runtimeId?: string; error?: string }> = [];

    // ── Provision Each Unit ───────────────────────────────────
    for (let i = 0; i < resolvedUnits.length; i++) {
      const u = resolvedUnits[i];
      const percent = 15 + Math.floor(((i) / resolvedUnits.length) * 75);

      // Check for existing unit with this artifactId in any prior run for this phase
      const existingUnit = await prisma.deploymentUnit.findFirst({
        where: {
          run: { phaseId, blueprintId },
          artifactId: u.artifactId,
          status: 'COMPLETE',
          runtimeId: { not: null },
        },
      });

      // Create DB unit record
      const dbUnit = await prisma.deploymentUnit.create({
        data: {
          runId: run.id,
          unitType: u.type,
          artifactId: u.artifactId,
          artifactName: u.artifactName,
          status: existingUnit ? 'SKIPPED' : 'PENDING',
          runtimeId: existingUnit?.runtimeId ?? null,
        },
      });

      if (existingUnit) {
        emitUnitEvent('PHASE_UNIT_START', { runId: run.id, unitId: dbUnit.id, unitType: u.type, artifactName: u.artifactName, status: 'SKIPPED' });
        unitResults.push({ unitId: dbUnit.id, type: u.type, artifactName: u.artifactName, status: 'SKIPPED', runtimeId: existingUnit.runtimeId! });
        unitsComplete++;
        continue;
      }

      // Mark RUNNING
      await prisma.deploymentUnit.update({ where: { id: dbUnit.id }, data: { status: 'RUNNING', startedAt: new Date() } });
      emitUnitEvent('PHASE_UNIT_START', { runId: run.id, unitId: dbUnit.id, unitType: u.type, artifactName: u.artifactName });
      emitProgress(`[${u.type}] ${u.artifactName}...`, percent, { runId: run.id, unitId: dbUnit.id });

      let runtimeId: string | null = null;

      try {
        if (u.type === 'page') {
          runtimeId = await provisionPage({
            unitId: dbUnit.id,
            blueprintPage: u.artifact,
            applicationId: blueprint.application.id,
            tenantId: blueprint.tenantId ?? null,
            phaseContext,
            relatedBos: u.relatedBos,
            linkedUseCase: u.linkedUseCase,
            linkedUserStories: u.linkedUserStories,
          });
        } else if (u.type === 'flow_item') {
          runtimeId = await provisionFlowItem({
            unitId: dbUnit.id,
            blueprintFlowItem: u.artifact,
            blueprintStateModels: stateModels,
            applicationId: blueprint.application.id,
            tenantId: blueprint.tenantId ?? null,
            blueprintId,
            phaseId,
            phaseContext,
            relatedBos: u.relatedBos,
            phaseWorkflowSteps,
          });
        }

        await prisma.deploymentUnit.update({
          where: { id: dbUnit.id },
          data: { status: 'COMPLETE', runtimeId: runtimeId ?? undefined, completedAt: new Date() },
        });

        emitUnitEvent('PHASE_UNIT_COMPLETE', { runId: run.id, unitId: dbUnit.id, artifactName: u.artifactName, runtimeId });
        unitResults.push({ unitId: dbUnit.id, type: u.type, artifactName: u.artifactName, status: 'COMPLETE', runtimeId: runtimeId ?? undefined });
        unitsComplete++;
      } catch (err: any) {
        const errMsg = err?.message || 'Unknown error';
        await prisma.deploymentUnit.update({
          where: { id: dbUnit.id },
          data: { status: 'FAILED', errorMessage: errMsg, completedAt: new Date() },
        });

        emitUnitEvent('PHASE_UNIT_FAILED', { runId: run.id, unitId: dbUnit.id, artifactName: u.artifactName, error: errMsg });
        unitResults.push({ unitId: dbUnit.id, type: u.type, artifactName: u.artifactName, status: 'FAILED', error: errMsg });
        unitsFailed++;
        console.error(`[PhasePush] Unit FAILED: ${u.artifactName} (${u.type})`, err);
        // Continue to next unit — non-blocking
      }
    }

    // ── Finalize Run ──────────────────────────────────────────
    const finalStatus = unitsFailed === 0 ? 'COMPLETE' : unitsComplete > 0 ? 'PARTIAL_FAILURE' : 'FAILED';
    const summary = { unitsTotal: resolvedUnits.length, unitsComplete, unitsFailed };

    await prisma.deploymentRun.update({
      where: { id: run.id },
      data: { status: finalStatus, completedAt: new Date(), summary },
    });

    if (finalStatus === 'COMPLETE') {
      try {
        const draft = await prisma.blueprintVersion.findFirst({
          where: { blueprintId, status: 'DRAFT' },
          include: { sections: true }
        });
        if (draft) {
          const phasesSec = draft.sections.find((s: any) => s.sectionKey === 'phases');
          const phases = (Array.isArray(phasesSec?.data) ? phasesSec.data : []) as any[];
          const phaseHistorySec = draft.sections.find((s: any) => s.sectionKey === 'phase_history');
          const phaseHistory = (Array.isArray(phaseHistorySec?.data) ? phaseHistorySec.data : []) as any[];
          
          const historyEntry = phaseHistory.find((h: any) => h.phase_id === phaseId);
          if (historyEntry) {
            historyEntry.status = 'COMPLETE';
          } else {
            phaseHistory.push({ phase_id: phaseId, status: 'COMPLETE', completed_at: new Date().toISOString() });
          }

          let nextPhaseId = phaseId;
          const currentIndex = phases.findIndex((p: any) => p.phase_id === phaseId);
          if (currentIndex !== -1 && currentIndex + 1 < phases.length) {
            nextPhaseId = phases[currentIndex + 1].phase_id;
          }

          const tx = [];
          if (phaseHistorySec) {
            tx.push(prisma.blueprintSection.update({
              where: { id: phaseHistorySec.id },
              data: { data: phaseHistory }
            }));
          } else {
            tx.push(prisma.blueprintSection.create({
              data: { versionId: draft.id, sectionType: 'solution_intent', sectionKey: 'phase_history', data: phaseHistory }
            }));
          }

          const activePhaseSec = draft.sections.find((s: any) => s.sectionKey === 'active_phase_id');
          if (activePhaseSec) {
            tx.push(prisma.blueprintSection.update({
              where: { id: activePhaseSec.id },
              data: { data: nextPhaseId }
            }));
          } else {
            tx.push(prisma.blueprintSection.create({
              data: { versionId: draft.id, sectionType: 'solution_intent', sectionKey: 'active_phase_id', data: nextPhaseId }
            }));
          }
          await prisma.$transaction(tx);
          console.log(`[PhasePush] Marked phase ${phaseId} COMPLETE in draft and advanced active phase to ${nextPhaseId}`);
        }
      } catch (e) {
        console.error('[PhasePush] Failed to update draft phase history/active_phase_id:', e);
      }
    }

    emitProgress('Phase push completed!', 100, { runId: run.id, summary });

    return {
      success: finalStatus === 'COMPLETE',
      runId: run.id,
      status: finalStatus,
      summary,
      units: unitResults,
      schemasCreated: 0,
      pagesCreated: unitResults.filter(u => u.type === 'page' && u.status === 'COMPLETE').length,
      workflowsCreated: unitResults.filter(u => u.type === 'flow_item' && u.status === 'COMPLETE').length,
      seedTemplates: 0,
    };
  }
}
