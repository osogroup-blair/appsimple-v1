import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import prisma from '../db/client';
import { getIO, WS_EVENTS } from '../ws';
import { SchemaCompilerService } from './schema.compiler';
import { provisionBusinessObject } from './phase-provision.service';

type DeploymentUnitPlan = {
  unitType: 'schema_compile' | 'business_object' | 'state_model' | 'state_flow_item';
  artifactId: string;
  artifactName: string;
  artifactHash: string;
  artifact: any;
};

function stableHash(value: any) {
  return crypto.createHash('sha256').update(JSON.stringify(value ?? null)).digest('hex');
}

function sectionData(version: any, sectionKey: string): any[] {
  const section = version.sections.find((s: any) => s.sectionKey === sectionKey);
  return section && Array.isArray(section.data) ? section.data : [];
}

function validateBusinessObject(bo: any) {
  const errors: string[] = [];
  if (!bo.name?.trim()) errors.push('Business object name is required.');
  const attrs = bo.attributes || bo.fields || [];
  for (const attr of attrs) {
    if (!attr.name?.trim()) errors.push(`Business object "${bo.name || bo.object_id}" has an attribute without a name.`);
  }
  return errors;
}

function validateStateModel(sm: any) {
  const errors: string[] = [];
  if (!sm.name?.trim()) errors.push('State model name is required.');
  if (!sm.applies_to_ref?.trim()) errors.push(`State model "${sm.name || sm.state_model_id}" must target a business object or flow item.`);
  if (!Array.isArray(sm.states) || sm.states.length === 0) errors.push(`State model "${sm.name || sm.state_model_id}" must define at least one state.`);
  return errors;
}

function buildStateMachineDefinition(sm: any) {
  const states = (sm.states || []).map((state: any) => ({
    state_id: state.state_id || state.id || state.name,
    name: state.name,
    type: state.type || 'Open',
    description: state.description || '',
  }));

  const transitions = (sm.transitions || []).map((transition: any) => ({
    transition_id: transition.transition_id || transition.id || `${transition.from_state_name || transition.from_state}-${transition.to_state_name || transition.to_state}`,
    from_state: transition.from_state || transition.from_state_id || transition.from_state_name,
    to_state: transition.to_state || transition.to_state_id || transition.to_state_name,
    trigger: transition.trigger || transition.name || '',
    action: transition.action || '',
    guard: transition.guard || '',
  }));

  const initial = states.find((state: any) => state.type === 'Initial') || states[0];
  return { states, transitions, initial_state: initial?.state_id || null };
}

function schedulePrismaGenerateAndReboot(onProgress?: (msg: string, percent: number) => void) {
  setTimeout(() => {
    const rootDir = path.join(__dirname, '../../');
    const enginePath = path.join(rootDir, 'node_modules/.prisma/client/query_engine-windows.dll.node');
    if (fs.existsSync(enginePath)) {
      try {
        fs.renameSync(enginePath, `${enginePath}.old.${Date.now()}`);
      } catch (e) {
        console.warn('[Activation Foundation] Failed to rename locked Prisma engine (non-fatal):', e);
      }
    }

    exec('npx prisma generate', { cwd: rootDir }, (err) => {
      if (err) console.error('[Activation Foundation] Prisma Generate Error:', err);
      const indexTsPath = path.join(__dirname, '../index.ts');
      if (fs.existsSync(indexTsPath)) {
        onProgress?.('Restarting Application Gateway...', 100);
        fs.appendFileSync(indexTsPath, `\n// foundation-reboot-trigger-${Date.now()}\n`);
      }
    });
  }, 1500);
}

export class FoundationDeploymentService {
  static buildActivationPlan(version: any) {
    const businessObjects = sectionData(version, 'business_objects');
    const stateModels = sectionData(version, 'state_models');
    const flowItems = sectionData(version, 'flow_items');
    const stateFlowItems = flowItems.filter((flowItem: any) => !!flowItem.state_model_ref);

    const errors = [
      ...businessObjects.flatMap(validateBusinessObject),
      ...stateModels.flatMap(validateStateModel),
      ...stateFlowItems.flatMap((flowItem: any) => {
        const stateModelExists = stateModels.some((sm: any) => sm.state_model_id === flowItem.state_model_ref);
        return stateModelExists ? [] : [`Flow item "${flowItem.name || flowItem.flow_item_id}" references missing state model "${flowItem.state_model_ref}".`];
      }),
    ];

    const units: DeploymentUnitPlan[] = [
      ...businessObjects.map((bo: any) => ({
        unitType: 'business_object' as const,
        artifactId: bo.object_id || bo.id || bo.name,
        artifactName: bo.name || 'Untitled Object',
        artifactHash: stableHash(bo),
        artifact: bo,
      })),
      ...stateModels.map((sm: any) => ({
        unitType: 'state_model' as const,
        artifactId: sm.state_model_id || sm.id || sm.name,
        artifactName: sm.name || 'Untitled State Model',
        artifactHash: stableHash(sm),
        artifact: sm,
      })),
      ...stateFlowItems.map((flowItem: any) => ({
        unitType: 'state_flow_item' as const,
        artifactId: flowItem.flow_item_id || flowItem.id || flowItem.name,
        artifactName: flowItem.name || 'Untitled State Flow',
        artifactHash: stableHash(flowItem),
        artifact: flowItem,
      })),
    ];

    return {
      units,
      errors,
      counts: {
        businessObjects: businessObjects.length,
        stateModels: stateModels.length,
        stateFlowItems: stateFlowItems.length,
      },
    };
  }

  static async getActivationPlan(blueprintId: string, versionId: string) {
    const version = await prisma.blueprintVersion.findFirst({
      where: { id: versionId, blueprintId },
      include: { sections: true },
    });
    if (!version) throw new Error('Blueprint version not found');

    const plan = this.buildActivationPlan(version);
    return {
      blueprintId,
      versionId,
      status: version.status,
      units: plan.units.map(({ artifact, ...unit }) => unit),
      errors: plan.errors,
      counts: plan.counts,
      canActivate: plan.errors.length === 0,
    };
  }

  static async activateFoundation(blueprintId: string, versionId: string, userId: string | null, label?: string) {
    const draft = await prisma.blueprintVersion.findFirst({
      where: { id: versionId, blueprintId, status: 'DRAFT' },
      include: { sections: true, blueprint: { include: { application: true } } },
    });
    if (!draft) throw new Error('Draft version not found');

    const blueprint = draft.blueprint;
    if (!blueprint) throw new Error('Blueprint not found');
    if (blueprint.application.id === 'admin-app') throw new Error('Cannot activate foundation for the admin app');

    const plan = this.buildActivationPlan(draft);
    if (plan.errors.length > 0) {
      throw new Error(`Activation preflight failed: ${plan.errors.join(' ')}`);
    }

    const run = await prisma.deploymentRun.create({
      data: {
        blueprintId,
        blueprintVersionId: versionId,
        applicationId: blueprint.application.id,
        phaseId: null,
        type: 'ACTIVATION_FOUNDATION',
        status: 'RUNNING',
        triggeredBy: userId ?? 'SYSTEM',
        summary: { unitsTotal: plan.units.length + 1, unitsComplete: 0, unitsFailed: 0 },
      },
    });

    let unitsComplete = 0;
    let unitsFailed = 0;
    const unitResults: any[] = [];

    const createUnit = async (unit: DeploymentUnitPlan) => prisma.deploymentUnit.create({
      data: {
        runId: run.id,
        unitType: unit.unitType,
        artifactId: unit.artifactId,
        artifactName: unit.artifactName,
        artifactHash: unit.artifactHash,
        status: 'RUNNING',
        startedAt: new Date(),
      },
    });

    const markComplete = async (id: string, runtimeId: string | null) => {
      await prisma.deploymentUnit.update({
        where: { id },
        data: { status: 'COMPLETE', runtimeId: runtimeId ?? undefined, completedAt: new Date() },
      });
      unitsComplete++;
    };

    const failRun = async (unitId: string | null, message: string) => {
      unitsFailed++;
      if (unitId) {
        await prisma.deploymentUnit.update({
          where: { id: unitId },
          data: { status: 'FAILED', errorMessage: message, completedAt: new Date() },
        });
      }
      await prisma.deploymentRun.update({
        where: { id: run.id },
        data: {
          status: 'FAILED',
          completedAt: new Date(),
          summary: { unitsTotal: plan.units.length + 1, unitsComplete, unitsFailed },
        },
      });
    };

    let currentUnitId: string | null = null;

    try {
      const schemaUnit = await createUnit({
        unitType: 'schema_compile',
        artifactId: versionId,
        artifactName: `Blueprint v${draft.version} Schema`,
        artifactHash: stableHash(sectionData(draft, 'business_objects')),
        artifact: null,
      });
      currentUnitId = schemaUnit.id;

      const compilerResult = await SchemaCompilerService.compileBlueprintVersionSchemas(blueprint.application.id, versionId);
      await markComplete(schemaUnit.id, versionId);
      currentUnitId = null;
      unitResults.push({ unitId: schemaUnit.id, type: 'schema_compile', artifactName: schemaUnit.artifactName, status: 'COMPLETE', runtimeId: versionId });

      for (const unit of plan.units) {
        const dbUnit = await createUnit(unit);
        currentUnitId = dbUnit.id;
        let runtimeId: string | null = null;

        if (unit.unitType === 'business_object') {
          runtimeId = await provisionBusinessObject({
            unitId: dbUnit.id,
            blueprintBo: unit.artifact,
            applicationId: blueprint.application.id,
            tenantId: blueprint.tenantId,
            phaseContext: {
              name: 'Activation Foundation',
              summary: 'Create the runtime data foundation required before Solution Intent phases build pages and flows.',
            },
            createdBy: userId,
            requireSeedRecords: true,
            seedCount: 8,
          });
        } else if (unit.unitType === 'state_model') {
          runtimeId = await this.deployStateModel(unit.artifact, blueprint.application.id, blueprint.tenantId, blueprintId, null);
        } else if (unit.unitType === 'state_flow_item') {
          const stateModels = sectionData(draft, 'state_models');
          const stateModel = stateModels.find((sm: any) => sm.state_model_id === unit.artifact.state_model_ref);
          runtimeId = await this.deployStateFlowItem(unit.artifact, stateModel, blueprint.application.id, blueprint.tenantId, blueprintId);
        }

        await markComplete(dbUnit.id, runtimeId);
        currentUnitId = null;
        unitResults.push({ unitId: dbUnit.id, type: unit.unitType, artifactName: unit.artifactName, status: 'COMPLETE', runtimeId });
      }

      const app = await prisma.application.findUnique({ where: { id: blueprint.application.id } });
      if (app?.activeBlueprintVersionId && app.activeBlueprintVersionId !== versionId) {
        await prisma.blueprintVersion.update({
          where: { id: app.activeBlueprintVersionId },
          data: { status: 'ARCHIVED' },
        });
      }

      await prisma.application.update({
        where: { id: blueprint.application.id },
        data: { activeBlueprintVersionId: versionId },
      });

      await prisma.blueprintVersion.update({
        where: { id: versionId },
        data: {
          status: 'PUBLISHED',
          label: label || `v${draft.version}`,
          publishedAt: new Date(),
        },
      });

      const newVersion = await prisma.blueprintVersion.create({
        data: {
          blueprintId,
          version: draft.version + 1,
          status: 'DRAFT',
          createdBy: userId,
        },
      });

      if (draft.sections.length > 0) {
        await prisma.blueprintSection.createMany({
          data: draft.sections.map((section: any) => ({
            versionId: newVersion.id,
            sectionType: section.sectionType,
            sectionKey: section.sectionKey,
            data: section.data as any,
          })),
        });
      }

      await prisma.deploymentRun.update({
        where: { id: run.id },
        data: {
          status: 'COMPLETE',
          completedAt: new Date(),
          summary: { unitsTotal: plan.units.length + 1, unitsComplete, unitsFailed: 0 },
        },
      });

      try {
        getIO().to('broadcast').emit(WS_EVENTS.BLUEPRINT_PUBLISHED, {
          applicationId: blueprint.application.id,
          blueprintId,
          version: draft.version,
        });
      } catch (e) {
        console.warn('[Activation Foundation] Failed to emit BLUEPRINT_PUBLISHED event:', e);
      }

      if ((compilerResult as any)?.requiresReboot) schedulePrismaGenerateAndReboot();

      return {
        success: true,
        runId: run.id,
        activated: { id: versionId, version: draft.version, status: 'PUBLISHED' },
        newDraft: { id: newVersion.id, version: newVersion.version, status: 'DRAFT' },
        summary: { unitsTotal: plan.units.length + 1, unitsComplete, unitsFailed: 0 },
        units: unitResults,
        schemasCreated: plan.counts.businessObjects,
        pagesCreated: 0,
        workflowsCreated: plan.counts.stateFlowItems,
        seedTemplates: 0,
      };
    } catch (err: any) {
      await failRun(currentUnitId, err.message || 'Activation failed');
      throw err;
    }
  }

  private static async deployStateModel(stateModel: any, applicationId: string, tenantId: string | null, blueprintId: string, phaseId: string | null) {
    const definition = buildStateMachineDefinition(stateModel);
    const existing = await prisma.appStateMachine.findFirst({
      where: { applicationId, blueprintId, appliesToRef: stateModel.applies_to_ref },
    });

    if (existing) {
      const updated = await prisma.appStateMachine.update({
        where: { id: existing.id },
        data: {
          name: stateModel.name,
          description: stateModel.description || '',
          tenantId: tenantId ?? null,
          phaseId,
          appliesToType: stateModel.applies_to_type || 'Business Object',
          appliesToRef: stateModel.applies_to_ref,
          definition,
          config: definition,
        },
      });
      return updated.id;
    }

    const created = await prisma.appStateMachine.create({
      data: {
        applicationId,
        tenantId: tenantId ?? null,
        blueprintId,
        phaseId,
        name: stateModel.name,
        description: stateModel.description || '',
        appliesToType: stateModel.applies_to_type || 'Business Object',
        appliesToRef: stateModel.applies_to_ref,
        definition,
        config: definition,
      },
    });
    return created.id;
  }

  private static async deployStateFlowItem(flowItem: any, stateModel: any, applicationId: string, tenantId: string | null, blueprintId: string) {
    const model = stateModel || {
      state_model_id: flowItem.state_model_ref,
      name: flowItem.name,
      description: flowItem.description,
      applies_to_type: 'Flow Item',
      applies_to_ref: flowItem.flow_item_id || flowItem.id,
      states: [],
      transitions: [],
    };
    const stateMachineId = await this.deployStateModel(
      {
        ...model,
        name: flowItem.name || model.name,
        description: flowItem.description || model.description,
        applies_to_type: 'Flow Item',
        applies_to_ref: flowItem.flow_item_id || flowItem.id,
      },
      applicationId,
      tenantId,
      blueprintId,
      null
    );
    return stateMachineId;
  }
}
