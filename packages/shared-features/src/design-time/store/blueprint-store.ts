import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { BlueprintV3 } from '../types/blueprint-v3';
import type {
  DesignTimeProject, ProjectMetadata, StrategyLayer,
  ArchitectureLayer, SolutionIntentLayer,
  L1Experience, L1AgentCapability, L1WorkflowCapability,
  L1IntegrationCapability,
  L2UseCase, L2Skill, L2WorkflowStep, L2System,
  L3UserStory, L3AgentTool, L3WorkflowAction, L3Spec,
  L3TestCase, SuccessMeasure, SystemComponent,
  PhaseIteration, ExecutionUnit, PhaseCapabilityMap, PhaseCorrection
} from '../types/design-time-project';
import { ID_PREFIXES } from '../types/design-time-project';
import type {
  BlueprintId, UserGroup, ValueStream, BusinessObject, FlowItem,
  StateModel, Phase, Demo,
} from '../types/blueprint-v3';
import { generateId } from '../utils/id-generator';
import { migrateBlueprintV3 } from '../utils/migrate-v3';
import { PROJECT_ID_PREFIXES } from '../types/design-time-project';
import * as blueprintApi from '../api/blueprint-api';
import { analyzeStrategyCompleteness } from '../utils/strategy-analyzer';
import { analyzeArchitectureCompleteness } from '../utils/architecture-analyzer';

const toArray = (v: any): any[] => Array.isArray(v) ? v : (v ? Object.values(v).flat() : []);

// ─── Helper: Update timestamp ────────────────────────────────

function touchMeta(project: DesignTimeProject): DesignTimeProject {
  return {
    ...project,
    metadata: { ...project.metadata, last_updated: new Date().toISOString().split('T')[0] },
  };
}

/**
 * Generic helper to update an array item by ID field.
 */
function updateArrayItem<T extends Record<string, any>>(
  arr: T[],
  idField: keyof T,
  id: string,
  updates: Partial<T>
): T[] {
  return arr.map(item => (item[idField] === id ? { ...item, ...updates } : item));
}

// ─── State Interface ─────────────────────────────────────────

interface BlueprintState {
  /** The root project — null until initialized or loaded */
  project: DesignTimeProject | null;

  // ── API Sync ────────────────────────────────────────────
  /** ID of the API-backed blueprint currently loaded (null = offline/seed mode) */
  activeBlueprintId: string | null;
  activeVersionId: string | null;
  activeVersionStatus: string | null;
  /** Sync status for API persistence */
  syncStatus: 'idle' | 'saving' | 'loading' | 'error';
  /** Auth token for API calls */
  _apiToken?: string;

  // ── Backward Compatibility ──────────────────────────────
  /** @deprecated — Synthesized BlueprintV3 view for legacy consumers. Use project + layer selectors instead. */
  blueprint: BlueprintV3 | null;

  // ── Layer Selectors ─────────────────────────────────────
  getStrategy: () => StrategyLayer | null;
  getArchitecture: () => ArchitectureLayer | null;
  getSolutionIntent: () => SolutionIntentLayer | null;
  getStrategyCompleteness: () => import('../utils/strategy-analyzer').StrategyCompletenessReport;
  getArchitectureCompleteness: () => import('../utils/architecture-analyzer').ArchitectureCompletenessReport;

  // ── Lifecycle ───────────────────────────────────────────
  initialize: () => void;
  loadProject: (proj: DesignTimeProject) => void;
  /** Load a legacy BlueprintV3 — auto-migrates to DesignTimeProject */
  loadBlueprint: (bp: BlueprintV3) => void;
  /** Load project from API by blueprint ID, optionally specifying a version ID */
  loadFromApi: (blueprintId: string, token: string, versionId?: string) => Promise<void>;
  /** Sync a section to the API (fire-and-forget) */
  syncSectionToApi: (sectionType: string, sectionKey: string, data: any) => void;
  /** Activate the blueprint, locking the design */
  activateBlueprint: () => Promise<void>;
  /** Push a phase to runtime */
  pushPhaseToRuntime: (phaseId: string) => Promise<blueprintApi.PhasePushResult | undefined>;
  /** Set the API sync token for background operations */
  setApiToken: (token: string) => void;
  clearProject: () => void;
  clearArchitectureLayer: () => void;

  // ── Project-Level ───────────────────────────────────────
  updateProjectName: (name: string) => void;
  updateMetadata: (meta: Partial<ProjectMetadata>) => void;

  // ── Strategy: Context ───────────────────────────────────
  updateStrategyContext: (updates: Partial<Pick<StrategyLayer, 'problem_statement' | 'solution_statement' | 'introduction'>>) => void;

  // Strategy: User Groups
  addUserGroup: (ug?: Partial<UserGroup>) => BlueprintId;
  updateUserGroup: (id: BlueprintId, updates: Partial<UserGroup>) => void;
  deleteUserGroup: (id: BlueprintId) => void;

  // Strategy: Value Streams
  addValueStream: (vs?: Partial<ValueStream>) => BlueprintId;
  updateValueStream: (id: BlueprintId, updates: Partial<ValueStream>) => void;
  deleteValueStream: (id: BlueprintId) => void;

  // Strategy: Success Measures
  addSuccessMeasure: (m?: Partial<SuccessMeasure>) => string;
  updateSuccessMeasure: (id: string, updates: Partial<SuccessMeasure>) => void;
  deleteSuccessMeasure: (id: string) => void;

  // ── Strategy: L1 Capabilities ───────────────────────────
  addL1Experience: (exp?: Partial<L1Experience>) => BlueprintId;
  updateL1Experience: (id: BlueprintId, updates: Partial<L1Experience>) => void;
  deleteL1Experience: (id: BlueprintId) => void;

  addL1Agent: (agt?: Partial<L1AgentCapability>) => BlueprintId;
  updateL1Agent: (id: BlueprintId, updates: Partial<L1AgentCapability>) => void;
  deleteL1Agent: (id: BlueprintId) => void;

  addL1Workflow: (wf?: Partial<L1WorkflowCapability>) => BlueprintId;
  updateL1Workflow: (id: BlueprintId, updates: Partial<L1WorkflowCapability>) => void;
  deleteL1Workflow: (id: BlueprintId) => void;

  addL1Integration: (intg?: Partial<L1IntegrationCapability>) => BlueprintId;
  updateL1Integration: (id: BlueprintId, updates: Partial<L1IntegrationCapability>) => void;
  deleteL1Integration: (id: BlueprintId) => void;


  // ── Architecture: L2 Functions ──────────────────────────
  addL2UseCase: (uc?: Partial<L2UseCase>) => string;
  updateL2UseCase: (id: string, updates: Partial<L2UseCase>) => void;
  deleteL2UseCase: (id: string) => void;

  addL2Skill: (sk?: Partial<L2Skill>) => string;
  updateL2Skill: (id: string, updates: Partial<L2Skill>) => void;
  deleteL2Skill: (id: string) => void;

  addL2WorkflowStep: (ws?: Partial<L2WorkflowStep>) => string;
  updateL2WorkflowStep: (id: string, updates: Partial<L2WorkflowStep>) => void;
  deleteL2WorkflowStep: (id: string) => void;

  addL2System: (sys?: Partial<L2System>) => string;
  updateL2System: (id: string, updates: Partial<L2System>) => void;
  deleteL2System: (id: string) => void;


  // Architecture: Information
  addBusinessObject: (bo?: Partial<BusinessObject>) => BlueprintId;
  updateBusinessObject: (id: BlueprintId, updates: Partial<BusinessObject>) => void;
  deleteBusinessObject: (id: BlueprintId) => void;

  // Architecture: Pages
  addPage: (page?: Partial<import('../types/blueprint-v3').Page>) => string;
  updatePage: (id: string, updates: Partial<import('../types/blueprint-v3').Page>) => void;
  deletePage: (id: string) => void;

  // Architecture: Process
  addFlowItem: (fi?: Partial<FlowItem>) => BlueprintId;
  updateFlowItem: (id: BlueprintId, updates: Partial<FlowItem>) => void;
  deleteFlowItem: (id: BlueprintId) => void;

  addStateModel: (sm?: Partial<StateModel>) => BlueprintId;
  updateStateModel: (id: BlueprintId, updates: Partial<StateModel>) => void;
  deleteStateModel: (id: BlueprintId) => void;

  // Architecture: Resources
  addSystemComponent: (sc?: Partial<SystemComponent>) => string;
  updateSystemComponent: (id: string, updates: Partial<SystemComponent>) => void;
  deleteSystemComponent: (id: string) => void;

  // ── Solution Intent: L3 Details ─────────────────────────
  addL3UserStory: (us?: Partial<L3UserStory>) => string;
  updateL3UserStory: (id: string, updates: Partial<L3UserStory>) => void;
  deleteL3UserStory: (id: string) => void;

  addL3AgentTool: (at?: Partial<L3AgentTool>) => string;
  updateL3AgentTool: (id: string, updates: Partial<L3AgentTool>) => void;
  deleteL3AgentTool: (id: string) => void;

  addL3WorkflowAction: (wa?: Partial<L3WorkflowAction>) => string;
  updateL3WorkflowAction: (id: string, updates: Partial<L3WorkflowAction>) => void;
  deleteL3WorkflowAction: (id: string) => void;

  addL3Endpoint: (ep?: Partial<L3Spec>) => string;
  updateL3Endpoint: (id: string, updates: Partial<L3Spec>) => void;
  deleteL3Endpoint: (id: string) => void;


  // Solution Intent: Test Cases
  addTestCase: (tc?: Partial<L3TestCase>) => string;
  updateTestCase: (id: string, updates: Partial<L3TestCase>) => void;
  deleteTestCase: (id: string) => void;

  // Solution Intent: Phases
  addPhase: (ph?: Partial<Phase>) => BlueprintId;
  updatePhase: (id: BlueprintId, updates: Partial<Phase>) => void;
  deletePhase: (id: BlueprintId) => void;
  /** Bulk-replace all phases atomically (used by Phase Wizard) */
  replacePhasePlan: (phases: Phase[], activePhaseId: string) => void;

  // Solution Intent: Demos
  addDemo: (demo?: Partial<Demo>) => BlueprintId;
  updateDemo: (id: BlueprintId, updates: Partial<Demo>) => void;
  deleteDemo: (id: BlueprintId) => void;

  // Solution Intent: Phase Iterations
  addPhaseIteration: (iter?: Partial<PhaseIteration>) => string;
  updatePhaseIteration: (id: string, updates: Partial<PhaseIteration>) => void;
  setActivePhase: (phaseId: string) => void;

  // Solution Intent: Execution Units
  addExecutionUnit: (unit?: Partial<ExecutionUnit>) => string;
  updateExecutionUnit: (id: string, updates: Partial<ExecutionUnit>) => void;
  bulkUpdateExecutionUnits: (ids: string[], updates: Partial<ExecutionUnit>) => void;
  deleteExecutionUnit: (id: string) => void;

  // Solution Intent: Phase Capability Map
  addPhaseCapabilityMap: (pcm?: Partial<PhaseCapabilityMap>) => void;
  updatePhaseCapabilityMap: (phaseRef: string, capabilityRef: string, updates: Partial<PhaseCapabilityMap>) => void;
  deletePhaseCapabilityMap: (phaseRef: string, capabilityRef: string) => void;

  // Solution Intent: Phase Corrections
  appendPhaseCorrection: (phaseRef: string, unitRef: string, summary: string) => void;

  // Phase Gates
  setPhaseCompletionStatus: (phaseId: string, status: 'Planned' | 'In Progress' | 'Complete' | 'Blocked') => void;
  setDemoValidation: (phaseId: string, passed: boolean, validatedBy: string, notes?: string) => void;

  // Runtime Issues
  addRuntimeIssue: (issue?: Partial<import('../types/design-time-project').RuntimeIssue>) => string;
  resolveRuntimeIssue: (id: string, correctiveUnitId?: string) => void;

  // ── Legacy Aliases (backward compatibility) ─────────────
  /** @deprecated Use updateProjectName */
  updateSolutionName: (name: string) => void;
  /** @deprecated Use updateStrategyContext */
  updateProblemSolution: (psa: Partial<{ introduction: string; problem_statement: string; solution_statement: string }>) => void;
  /** @deprecated Use addL1Experience */
  addExperience: (exp?: any) => BlueprintId;
  /** @deprecated Use updateL1Experience */
  updateExperience: (id: BlueprintId, updates: any) => void;
  /** @deprecated Use deleteL1Experience */
  deleteExperience: (id: BlueprintId) => void;
  /** @deprecated Use addL1Agent */
  addAgentCapability: (agt?: any) => BlueprintId;
  /** @deprecated Use updateL1Agent */
  updateAgentCapability: (id: BlueprintId, updates: any) => void;
  /** @deprecated Use deleteL1Agent */
  deleteAgentCapability: (id: BlueprintId) => void;
  /** @deprecated Use addL1Workflow */
  addWorkflowCapability: (wf?: any) => BlueprintId;
  /** @deprecated Use updateL1Workflow */
  updateWorkflowCapability: (id: BlueprintId, updates: any) => void;
  /** @deprecated Use deleteL1Workflow */
  deleteWorkflowCapability: (id: BlueprintId) => void;
  /** @deprecated Use addL1Integration */
  addIntegrationCapability: (intg?: any) => BlueprintId;
  /** @deprecated Use updateL1Integration */
  updateIntegrationCapability: (id: BlueprintId, updates: any) => void;
  /** @deprecated Use deleteL1Integration */
  deleteIntegrationCapability: (id: BlueprintId) => void;
  /** @deprecated Nested CRUD is no longer needed — use flat L2/L3 CRUD */
  addNestedChild: (domain: any, capId: string, path: any, child: any) => string;
  /** @deprecated */
  updateNestedChild: (domain: any, capId: any, childPath: any, childId: any, updates: any) => void;
  /** @deprecated */
  deleteNestedChild: (domain: any, capId: any, childPath: any, childId: any) => void;
  /** @deprecated Use clearProject */
  clearBlueprint: () => void;
}

// ─── Empty Project Factory ───────────────────────────────────

function createEmptyProject(): DesignTimeProject {
  return {
    project_id: generateId(PROJECT_ID_PREFIXES.PROJECT),
    project_name: 'New Solution Blueprint',
    strategy: {
      problem_statement: '',
      solution_statement: '',
      introduction: '',
      user_groups: [],
      value_streams: [],
      success_measures: [],
      capabilities: { experiences: [], agents: [], workflows: [], integrations: [], foundations: [] },
      functions: { use_cases: [], skills: [], workflow_steps: [], systems: [], subsystems: [] },
      details: {
        user_stories: [],
        agent_tools: [],
        workflow_actions: [],
        specs: [],
        configurations: [],
      },
    },
    architecture: {
      pages: [],
      business_objects: [],
      flow_items: [],
      state_models: [],
      system_components: [],
    },
    solution_intent: {
      test_cases: [],
      phases: [],
      demos: [],
      active_phase_id: '',
      phase_capability_map: [],
      execution_units: [],
      phase_corrections: [],
      runtime_issues: [],
      phase_history: [],
    },
    metadata: {
      created_date: new Date().toISOString().split('T')[0],
      status: 'Draft',
      blueprint_owner: '',
      version: '4.0.0',
      created_by: '',
      last_updated: new Date().toISOString().split('T')[0],
    },
  };
}

// ─── Updater Helpers ─────────────────────────────────────────

/** Produce a touched copy of the project with a strategy-level update */
function updateStrategy(project: DesignTimeProject, fn: (s: StrategyLayer) => Partial<StrategyLayer>): DesignTimeProject {
  return touchMeta({ ...project, strategy: { ...project.strategy, ...fn(project.strategy) } });
}

function syncValueStreamToCapabilities(strategy: StrategyLayer, vsId: string, newCapabilityRefs: string[]): Partial<StrategyLayer> {
  const capabilities = { ...strategy.capabilities };
  const domains: (keyof typeof capabilities)[] = ['experiences', 'agents', 'workflows', 'integrations'];

  domains.forEach(domain => {
    capabilities[domain] = (capabilities[domain] as any[]).map((cap: any) => {
      const isLinked = newCapabilityRefs.includes(cap.capability_id);
      const hasLink = cap.value_stream_ref_ids?.includes(vsId);
      
      if (isLinked && !hasLink) {
        return { ...cap, value_stream_ref_ids: [...(cap.value_stream_ref_ids || []), vsId] };
      } else if (!isLinked && hasLink) {
        return { ...cap, value_stream_ref_ids: (cap.value_stream_ref_ids || []).filter((id: string) => id !== vsId) };
      }
      return cap;
    }) as any;
  });

  return { capabilities };
}

function syncCapabilityToValueStreams(strategy: StrategyLayer, capId: string, newValueStreamRefs: string[]): Partial<StrategyLayer> {
  const value_streams = strategy.value_streams.map((vs: any) => {
    const isLinked = newValueStreamRefs.includes(vs.value_stream_id);
    const hasLink = vs.capability_refs?.includes(capId);
    
    if (isLinked && !hasLink) {
      return { ...vs, capability_refs: [...(vs.capability_refs || []), capId] };
    } else if (!isLinked && hasLink) {
      return { ...vs, capability_refs: (vs.capability_refs || []).filter((id: string) => id !== capId) };
    }
    return vs;
  });

  return { value_streams };
}

function updateArchitecture(project: DesignTimeProject, fn: (a: ArchitectureLayer) => Partial<ArchitectureLayer>): DesignTimeProject {
  return touchMeta({ ...project, architecture: { ...project.architecture, ...fn(project.architecture) } });
}

function updateSolutionIntent(project: DesignTimeProject, fn: (si: SolutionIntentLayer) => Partial<SolutionIntentLayer>): DesignTimeProject {
  return touchMeta({ ...project, solution_intent: { ...project.solution_intent, ...fn(project.solution_intent) } });
}

// ─── Store ───────────────────────────────────────────────────

export const useBlueprintStore = create<BlueprintState>()(
  persist(
    (set, get) => ({
      project: null,
      activeBlueprintId: null,
      activeVersionId: null,
      activeVersionStatus: null,
      syncStatus: 'idle' as const,
      _apiToken: '' as string,

      // ── Layer Selectors ─────────────────────────────────
      getStrategy: () => get().project?.strategy ?? null,
      getArchitecture: () => get().project?.architecture ?? null,
      getSolutionIntent: () => get().project?.solution_intent ?? null,
      getStrategyCompleteness: () => {
        return analyzeStrategyCompleteness(get().project);
      },
      getArchitectureCompleteness: () => analyzeArchitectureCompleteness(get().project),

      // ── Lifecycle ───────────────────────────────────────
      initialize: () => set({ project: createEmptyProject(), activeBlueprintId: null, activeVersionId: null, activeVersionStatus: null }),

      loadProject: (proj) => set({ project: proj }),

      loadBlueprint: (bp) => set({ project: migrateBlueprintV3(bp) }),

      loadFromApi: async (blueprintId: string, token: string, versionId?: string) => {
        set({ syncStatus: 'loading' });
        try {
          const result = await blueprintApi.exportBlueprint(token, blueprintId, versionId);
          set({
            project: result.project as DesignTimeProject,
            activeBlueprintId: blueprintId,
            activeVersionId: result.versionId,
            activeVersionStatus: result.status,
            syncStatus: 'idle',
            _apiToken: token,
          } as any);
        } catch (err) {
          console.error('[BlueprintStore] loadFromApi error:', err);
          set({ syncStatus: 'error' });
        }
      },

      setApiToken: (token: string) => {
        set({ _apiToken: token } as any);
      },

      syncSectionToApi: (sectionType: string, sectionKey: string, data: any) => {
        const state = get() as any;
        const blueprintId = state.activeBlueprintId;
        const token = state._apiToken;
        if (!blueprintId || !token) return; // Not in API mode

        console.log(`[BlueprintStore DEBUG] syncSectionToApi triggered for ${sectionType}/${sectionKey}`, { dataLength: data?.length, activeBlueprintId: blueprintId });

        set({ syncStatus: 'saving' });
        blueprintApi.putSection(token, blueprintId, sectionType, sectionKey, data)
          .then(() => {
            console.log(`[BlueprintStore DEBUG] syncSectionToApi success for ${sectionType}/${sectionKey}`);
            set({ syncStatus: 'idle' });
          })
          .catch((err) => {
            console.error(`[BlueprintStore DEBUG] syncSectionToApi ERROR for ${sectionType}/${sectionKey}:`, err);
            set({ syncStatus: 'error' });
          });
      },

      activateBlueprint: async () => {
        const state = get() as any;
        const blueprintId = state.activeBlueprintId;
        const versionId = state.activeVersionId;
        const token = state._apiToken;
        if (!blueprintId || !versionId || !token) return;

        set({ syncStatus: 'saving' });
        try {
          await blueprintApi.activateBlueprint(token, blueprintId, versionId);
          set({ 
            syncStatus: 'idle',
            activeVersionStatus: 'PUBLISHED'
          });
        } catch (err: any) {
          console.error('[BlueprintStore] activateBlueprint error:', err);
          set({ syncStatus: 'error' });
          throw err;
        }
      },

      pushPhaseToRuntime: async (phaseId: string) => {
        const state = get() as any;
        const blueprintId = state.activeBlueprintId;
        const token = state._apiToken;
        if (!blueprintId || !token) return undefined;

        set({ syncStatus: 'saving' });
        try {
          const res = await blueprintApi.pushPhaseToRuntime(token, blueprintId, phaseId);
          set({ syncStatus: 'idle' });
          return res;
        } catch (err: any) {
          console.error('[BlueprintStore] pushPhaseToRuntime error:', err);
          set({ syncStatus: 'error' });
          throw err;
        }
      },

      clearProject: () => set({ project: null, activeBlueprintId: null, activeVersionId: null, activeVersionStatus: null, syncStatus: 'idle' }),

      clearArchitectureLayer: () => set(({ project: p }) => {
        if (!p) return {};
        const cleanArch: ArchitectureLayer = {
          pages: [],
          business_objects: [],
          flow_items: [],
          state_models: [],
          system_components: [],
        };
        const cleanStrategy = {
          ...p.strategy,
          functions: {
            ...p.strategy.functions,
            use_cases: (p.strategy.functions.use_cases || []).map(uc => ({
              ...uc,
              pages: [],
              flow_item_refs: [],
              business_object_refs: [],
            })),
            workflow_steps: (p.strategy.functions.workflow_steps || []).map(ws => ({
              ...ws,
              flow_item_refs: [],
              business_object_refs: [],
            })),
          }
        };
        return { project: touchMeta({ ...p, architecture: cleanArch, strategy: cleanStrategy }) };
      }),

      // ── Project-Level ───────────────────────────────────
      updateProjectName: (name) => set(({ project: p }) => {
        if (!p) return {};
        return { project: touchMeta({ ...p, project_name: name }) };
      }),

      updateMetadata: (meta) => set(({ project: p }) => {
        if (!p) return {};
        return { project: { ...p, metadata: { ...p.metadata, ...meta, last_updated: new Date().toISOString().split('T')[0] } } };
      }),

      // ════════════════════════════════════════════════════
      // STRATEGY
      // ════════════════════════════════════════════════════

      updateStrategyContext: (updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (_s) => updates) };
      }),

      // ── User Groups ─────────────────────────────────────
      addUserGroup: (ug) => {
        const id = generateId(ID_PREFIXES.USER_GROUP);
        set(({ project: p }) => {
          if (!p) return {};
          const newUg: UserGroup = { user_group_id: id, name: 'New User Group', description: '', objectives: [], challenges: [], benefits: [], ...ug };
          return { project: updateStrategy(p, (s) => ({ user_groups: [...s.user_groups, newUg] })) };
        });
        return id;
      },
      updateUserGroup: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ user_groups: updateArrayItem(s.user_groups, 'user_group_id', id, updates) })) };
      }),
      deleteUserGroup: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ user_groups: s.user_groups.filter(ug => ug.user_group_id !== id) })) };
      }),

      // ── Value Streams ───────────────────────────────────
      addValueStream: (vs) => {
        const id = generateId(ID_PREFIXES.VALUE_STREAM);
        set(({ project: p }) => {
          if (!p) return {};
          const newVs: ValueStream = { value_stream_id: id, phase_ref_id: [], name: 'New Value Stream', description: '', objectives: [], triggers: [], outcomes: [], user_group_refs: [], capability_refs: [], workflow_refs: [], flow_item_refs: [], ...vs };
          return { project: updateStrategy(p, (s) => ({ value_streams: [...s.value_streams, newVs] })) };
        });
        return id;
      },
      updateValueStream: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        let updatedStrategy = { value_streams: updateArrayItem(p.strategy.value_streams, 'value_stream_id', id, updates) };
        if (updates.capability_refs !== undefined) {
          updatedStrategy = { ...updatedStrategy, ...syncValueStreamToCapabilities({ ...p.strategy, ...updatedStrategy }, id, updates.capability_refs) };
        }
        return { project: updateStrategy(p, () => updatedStrategy) };
      }),
      deleteValueStream: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ value_streams: s.value_streams.filter(vs => vs.value_stream_id !== id) })) };
      }),

      // ── Constraints ─────────────────────────────────────

      // ── Success Measures ────────────────────────────────
      addSuccessMeasure: (m) => {
        const id = generateId(PROJECT_ID_PREFIXES.MEASURE);
        set(({ project: p }) => {
          if (!p) return {};
          const newM: SuccessMeasure = { measure_id: id, name: 'New Measure', target: '', measurement: '', ...m };
          return { project: updateStrategy(p, (s) => ({ success_measures: [...s.success_measures, newM] })) };
        });
        return id;
      },
      updateSuccessMeasure: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ success_measures: updateArrayItem(s.success_measures, 'measure_id', id, updates) })) };
      }),
      deleteSuccessMeasure: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ success_measures: s.success_measures.filter(m => m.measure_id !== id) })) };
      }),

      // ── L1: Experiences ─────────────────────────────────
      addL1Experience: (exp) => {
        const id = generateId('EXP');
        set(({ project: p }) => {
          if (!p) return {};
          const newExp: L1Experience = { capability_id: id, domain: 'Experience', value_stream_ref_ids: [], phase_ref_id: [], name: 'New Experience', description: '', complexity: 'Medium', effort: '', flow_item_refs: [], delivery_channels: [], audience_segment: '', ...exp };
          return { project: updateStrategy(p, (s) => ({ capabilities: { ...s.capabilities, experiences: [...(s.capabilities?.experiences || []), newExp] } })) };
        });
        return id;
      },
      updateL1Experience: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        let updatedStrategy = { capabilities: { ...p.strategy.capabilities, experiences: updateArrayItem(p.strategy.capabilities.experiences, 'capability_id', id, updates) } };
        if (updates.value_stream_ref_ids !== undefined) {
          updatedStrategy = { ...updatedStrategy, ...syncCapabilityToValueStreams({ ...p.strategy, ...updatedStrategy }, id, updates.value_stream_ref_ids) } as any;
        }
        return { project: updateStrategy(p, () => updatedStrategy) };
      }),
      deleteL1Experience: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ capabilities: { ...s.capabilities, experiences: (s.capabilities?.experiences || []).filter(e => e.capability_id !== id) } })) };
      }),

      // ── L1: Agents ──────────────────────────────────────
      addL1Agent: (agt) => {
        const id = generateId('AGT');
        set(({ project: p }) => {
          if (!p) return {};
          const newAgt: L1AgentCapability = { capability_id: id, domain: 'Agent', value_stream_ref_ids: [], phase_ref_id: [], name: 'New Agent', description: '', complexity: 'Medium', effort: '', flow_item_refs: [], escalation_rules: [], workflow_ref_ids: [], allowed_flow_item_refs: [], autonomy_level: 'Supervised', model_preference: '', context_window_limit: 128000, ...agt };
          return { project: updateStrategy(p, (s) => ({ capabilities: { ...s.capabilities, agents: [...(s.capabilities?.agents || []), newAgt] } })) };
        });
        return id;
      },
      updateL1Agent: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        let updatedStrategy = { capabilities: { ...p.strategy.capabilities, agents: updateArrayItem(p.strategy.capabilities.agents, 'capability_id', id, updates) } };
        if (updates.value_stream_ref_ids !== undefined) {
          updatedStrategy = { ...updatedStrategy, ...syncCapabilityToValueStreams({ ...p.strategy, ...updatedStrategy }, id, updates.value_stream_ref_ids) } as any;
        }
        return { project: updateStrategy(p, () => updatedStrategy) };
      }),
      deleteL1Agent: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ capabilities: { ...s.capabilities, agents: (s.capabilities?.agents || []).filter(a => a.capability_id !== id) } })) };
      }),

      // ── L1: Workflows ───────────────────────────────────
      addL1Workflow: (wf) => {
        const id = generateId('WF');
        set(({ project: p }) => {
          if (!p) return {};
          const newWf: L1WorkflowCapability = { capability_id: id, domain: 'Workflow', value_stream_ref_ids: [], phase_ref_id: [], name: 'New Workflow', description: '', complexity: 'Medium', effort: '', flow_item_refs: [], activity_diagram: '', inputs: [], outputs: [], trigger_type: 'Manual', sla_duration: '', ...wf };
          return { project: updateStrategy(p, (s) => ({ capabilities: { ...s.capabilities, workflows: [...(s.capabilities?.workflows || []), newWf] } })) };
        });
        return id;
      },
      updateL1Workflow: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        let updatedStrategy = { capabilities: { ...p.strategy.capabilities, workflows: updateArrayItem(p.strategy.capabilities.workflows, 'capability_id', id, updates) } };
        if (updates.value_stream_ref_ids !== undefined) {
          updatedStrategy = { ...updatedStrategy, ...syncCapabilityToValueStreams({ ...p.strategy, ...updatedStrategy }, id, updates.value_stream_ref_ids) } as any;
        }
        return { project: updateStrategy(p, () => updatedStrategy) };
      }),
      deleteL1Workflow: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ capabilities: { ...s.capabilities, workflows: (s.capabilities?.workflows || []).filter(w => w.capability_id !== id) } })) };
      }),

      // ── L1: Integrations ────────────────────────────────
      addL1Integration: (intg) => {
        const id = generateId('INT');
        set(({ project: p }) => {
          if (!p) return {};
          const newIntg: L1IntegrationCapability = { capability_id: id, domain: 'Integration', value_stream_ref_ids: [], phase_ref_id: [], name: 'New Integration', description: '', complexity: 'Medium', effort: '', flow_item_refs: [], protocol: 'REST', vendor_support_tier: '', ...intg };
          return { project: updateStrategy(p, (s) => ({ capabilities: { ...s.capabilities, integrations: [...(s.capabilities?.integrations || []), newIntg] } })) };
        });
        return id;
      },
      updateL1Integration: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        let updatedStrategy = { capabilities: { ...p.strategy.capabilities, integrations: updateArrayItem(p.strategy.capabilities.integrations, 'capability_id', id, updates) } };
        if (updates.value_stream_ref_ids !== undefined) {
          updatedStrategy = { ...updatedStrategy, ...syncCapabilityToValueStreams({ ...p.strategy, ...updatedStrategy }, id, updates.value_stream_ref_ids) } as any;
        }
        return { project: updateStrategy(p, () => updatedStrategy) };
      }),
      deleteL1Integration: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ capabilities: { ...s.capabilities, integrations: (s.capabilities?.integrations || []).filter(i => i.capability_id !== id) } })) };
      }),

      // ── Architecture: Pages ─────────────────────────────
      addPage: (page) => {
        const id = generateId('PAGE');
        set(({ project: p }) => {
          if (!p) return {};
          const newPage: any = { 
            page_id: id, 
            name: 'New Page', 
            route_path: `/new-page-${id.toLowerCase()}`, 
            layout_component: 'StandardPage', 
            purpose: '',
            is_public: false,
            required_roles: [],
            data_object_refs: [],
            linked_user_stories: [],
            flow_item_refs: [],
            ...page 
          };
          return { project: updateArchitecture(p, (a) => ({ pages: [...toArray(a.pages), newPage] })) };
        });
        return id;
      },
      updatePage: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateArchitecture(p, (a) => ({ pages: updateArrayItem(toArray(a.pages), 'page_id', id, updates) })) };
      }),
      deletePage: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateArchitecture(p, (a) => ({ pages: toArray(a.pages).filter((pg: any) => pg.page_id !== id) })) };
      }),

      // ════════════════════════════════════════════════════
      // L2 FUNCTIONS (live in Strategy layer)
      // ════════════════════════════════════════════════════

      // ── L2: Use Cases ───────────────────────────────────
      addL2UseCase: (uc) => {
        const id = generateId('UC');
        set(({ project: p }) => {
          if (!p) return {};
          const newUc: L2UseCase = { function_id: id, capability_ref: '', phase_ref_id: [], domain: 'Experience', name: 'New Use Case', description: '', complexity: 'Medium', effort: '', flow_item_refs: [], business_object_refs: [], pages: [], route_path: '', required_roles: [], feature_flag_id: '', ...uc };
          return { project: updateStrategy(p, (s) => ({ functions: { ...s.functions, use_cases: [...(s.functions?.use_cases || []), newUc] } })) };
        });
        return id;
      },
      updateL2UseCase: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ functions: { ...s.functions, use_cases: updateArrayItem(s.functions?.use_cases || [], 'function_id', id, updates) } })) };
      }),
      deleteL2UseCase: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ functions: { ...s.functions, use_cases: (s.functions?.use_cases || []).filter(uc => uc.function_id !== id) } })) };
      }),

      // ── L2: Skills ──────────────────────────────────────
      addL2Skill: (sk) => {
        const id = generateId('SKILL');
        set(({ project: p }) => {
          if (!p) return {};
          const newSk: L2Skill = { function_id: id, capability_ref: '', phase_ref_id: [], domain: 'Agent', name: 'New Skill', description: '', complexity: 'Medium', effort: '', owner: '', system_prompt: '', memory_strategy: 'Ephemeral', ...sk };
          return { project: updateStrategy(p, (s) => ({ functions: { ...s.functions, skills: [...(s.functions?.skills || []), newSk] } })) };
        });
        return id;
      },
      updateL2Skill: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ functions: { ...s.functions, skills: updateArrayItem(s.functions?.skills || [], 'function_id', id, updates) } })) };
      }),
      deleteL2Skill: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ functions: { ...s.functions, skills: (s.functions?.skills || []).filter(sk => sk.function_id !== id) } })) };
      }),

      // ── L2: Workflow Steps ──────────────────────────────
      addL2WorkflowStep: (ws) => {
        const id = generateId('STEP');
        set(({ project: p }) => {
          if (!p) return {};
          const newWs: L2WorkflowStep = { function_id: id, capability_ref: '', phase_ref_id: [], domain: 'Workflow', name: 'New Step', description: '', complexity: 'Medium', effort: '', actor_type: 'System', actor_ref_id: '', inputs: [], outputs: [], input_flow_item_refs: [], output_flow_item_refs: [], flow_item_refs: [], business_object_refs: [], sequence_diagram: '', retry_policy: {max_retries: 3, backoff_strategy: 'exponential'}, pre_conditions: [], ...ws };
          return { project: updateStrategy(p, (s) => ({ functions: { ...s.functions, workflow_steps: [...(s.functions?.workflow_steps || []), newWs] } })) };
        });
        return id;
      },
      updateL2WorkflowStep: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ functions: { ...s.functions, workflow_steps: updateArrayItem(s.functions?.workflow_steps || [], 'function_id', id, updates) } })) };
      }),
      deleteL2WorkflowStep: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ functions: { ...s.functions, workflow_steps: (s.functions?.workflow_steps || []).filter(ws => ws.function_id !== id) } })) };
      }),

      // ── L2: Systems ─────────────────────────────────────
      addL2System: (sys) => {
        const id = generateId('SYS');
        set(({ project: p }) => {
          if (!p) return {};
          const newSys: L2System = { function_id: id, capability_ref: '', phase_ref_id: [], domain: 'Integration', name: 'New System', description: '', complexity: 'Medium', effort: '', auth: { base_url: '', key: '', type: 'Bearer' }, rate_limits: {requests_per_minute: 60}, webhook_definitions: [], ...sys };
          return { project: updateStrategy(p, (s) => ({ functions: { ...s.functions, systems: [...(s.functions?.systems || []), newSys] } })) };
        });
        return id;
      },
      updateL2System: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ functions: { ...s.functions, systems: updateArrayItem(s.functions?.systems || [], 'function_id', id, updates) } })) };
      }),
      deleteL2System: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ functions: { ...s.functions, systems: (s.functions?.systems || []).filter(sy => sy.function_id !== id) } })) };
      }),


      // ── Business Objects ────────────────────────────────
      addBusinessObject: (bo) => {
        const id = generateId(ID_PREFIXES.BUSINESS_OBJECT);
        set(({ project: p }) => {
          if (!p) return {};
          const newBo: BusinessObject = { object_id: id, name: 'New Object', description: '', object_type: 'Master', system_of_record: '', primary_user_groups: [], attributes: [], relationships: [], state_model_ref: '', flow_item_refs: [], ...bo };
          return { project: updateArchitecture(p, (a) => ({ business_objects: [...toArray(a.business_objects), newBo] })) };
        });
        return id;
      },
      updateBusinessObject: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateArchitecture(p, (a) => ({ business_objects: updateArrayItem(toArray(a.business_objects), 'object_id', id, updates) })) };
      }),
      deleteBusinessObject: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateArchitecture(p, (a) => ({ business_objects: toArray(a.business_objects).filter(bo => bo.object_id !== id) })) };
      }),

      // ── Flow Items ──────────────────────────────────────
      addFlowItem: (fi) => {
        const id = generateId(ID_PREFIXES.FLOW_ITEM);
        set(({ project: p }) => {
          if (!p) return {};
          const newFi: FlowItem = { flow_item_id: id, name: 'New Flow Item', description: '', flow_item_type: 'Input Package', source_type: 'User', source_ref: '', destination_type: 'System', destination_ref: '', business_object_refs: [], schema_summary: [], state_model_ref: '', lifecycle_role: '', ...fi };
          return { project: updateArchitecture(p, (a) => ({ flow_items: [...toArray(a.flow_items), newFi] })) };
        });
        return id;
      },
      updateFlowItem: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateArchitecture(p, (a) => ({ flow_items: updateArrayItem(toArray(a.flow_items), 'flow_item_id', id, updates) })) };
      }),
      deleteFlowItem: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateArchitecture(p, (a) => ({ flow_items: toArray(a.flow_items).filter(fi => fi.flow_item_id !== id) })) };
      }),

      // ── State Models ────────────────────────────────────
      addStateModel: (sm) => {
        const id = generateId(ID_PREFIXES.STATE_MODEL);
        set(({ project: p }) => {
          if (!p) return {};
          const newSm: StateModel = { state_model_id: id, name: 'New State Model', description: '', applies_to_type: 'Business Object', applies_to_ref: '', states: [], transitions: [], ...sm };
          return { project: updateArchitecture(p, (a) => ({ state_models: [...toArray(a.state_models), newSm] })) };
        });
        return id;
      },
      updateStateModel: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateArchitecture(p, (a) => ({ state_models: updateArrayItem(toArray(a.state_models), 'state_model_id', id, updates) })) };
      }),
      deleteStateModel: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateArchitecture(p, (a) => ({ state_models: toArray(a.state_models).filter(sm => sm.state_model_id !== id) })) };
      }),

      // ── System Components ───────────────────────────────
      addSystemComponent: (sc) => {
        const id = generateId(PROJECT_ID_PREFIXES.COMPONENT);
        set(({ project: p }) => {
          if (!p) return {};
          const newSc: SystemComponent = { component_id: id, name: 'New Component', type: 'Service', description: '', ...sc };
          return { project: updateArchitecture(p, (a) => ({ system_components: [...toArray(a.system_components), newSc] })) };
        });
        return id;
      },
      updateSystemComponent: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateArchitecture(p, (a) => ({ system_components: updateArrayItem(toArray(a.system_components), 'component_id', id, updates) })) };
      }),
      deleteSystemComponent: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateArchitecture(p, (a) => ({ system_components: toArray(a.system_components).filter(sc => sc.component_id !== id) })) };
      }),

      // ════════════════════════════════════════════════════
      // SOLUTION INTENT
      // ════════════════════════════════════════════════════

      // ── L3: User Stories ────────────────────────────────
      addL3UserStory: (us) => {
        const id = generateId('US');
        set(({ project: p }) => {
          if (!p) return {};
          const newUs: L3UserStory = { detail_id: id, function_ref: '', phase_ref: '', domain: 'Experience', name: 'New User Story', description: '', complexity: 'Medium', effort: '', user_group: '', priority: 'Should', status: 'Planned', flow_item_refs: [], acceptance_criteria: [], telemetry_events: [], design_references: [], ...us };
          return { project: updateStrategy(p, (s) => ({ details: { ...s.details, user_stories: [...(s.details?.user_stories || []), newUs] } })) };
        });
        return id;
      },
      updateL3UserStory: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ details: { ...s.details, user_stories: updateArrayItem(s.details?.user_stories || [], 'detail_id', id, updates) } })) };
      }),
      deleteL3UserStory: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ details: { ...s.details, user_stories: (s.details?.user_stories || []).filter(us => us.detail_id !== id) } })) };
      }),

      // ── L3: Agent Tools ─────────────────────────────────
      addL3AgentTool: (at) => {
        const id = generateId('TOOL');
        set(({ project: p }) => {
          if (!p) return {};
          const newAt: L3AgentTool = { detail_id: id, function_ref: '', phase_ref: '', domain: 'Agent', name: 'New Agent Tool', description: '', complexity: 'Medium', effort: '', owner: '', acceptance_criteria: [], few_shot_examples: [], fallback_action: '', ...at };
          return { project: updateStrategy(p, (s) => ({ details: { ...s.details, agent_tools: [...(s.details?.agent_tools || []), newAt] } })) };
        });
        return id;
      },
      updateL3AgentTool: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ details: { ...s.details, agent_tools: updateArrayItem(s.details?.agent_tools || [], 'detail_id', id, updates) } })) };
      }),
      deleteL3AgentTool: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ details: { ...s.details, agent_tools: (s.details?.agent_tools || []).filter(at => at.detail_id !== id) } })) };
      }),

      // ── L3: Workflow Actions ────────────────────────────
      addL3WorkflowAction: (wa) => {
        const id = generateId('ACT');
        set(({ project: p }) => {
          if (!p) return {};
          const newWa: L3WorkflowAction = { detail_id: id, function_ref: '', phase_ref: '', domain: 'Workflow', name: 'New Workflow Action', description: '', complexity: 'Medium', effort: '', owner: '', inputs: [], outputs: [], state_transition_ref: '', acceptance_criteria: [], timeout_ms: 5000, state_transitions: {}, ...wa };
          return { project: updateStrategy(p, (s) => ({ details: { ...s.details, workflow_actions: [...(s.details?.workflow_actions || []), newWa] } })) };
        });
        return id;
      },
      updateL3WorkflowAction: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ details: { ...s.details, workflow_actions: updateArrayItem(s.details?.workflow_actions || [], 'detail_id', id, updates) } })) };
      }),
      deleteL3WorkflowAction: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ details: { ...s.details, workflow_actions: (s.details?.workflow_actions || []).filter(wa => wa.detail_id !== id) } })) };
      }),

      // ── L3: Specs ───────────────────────────────────
      addL3Endpoint: (ep) => {
        const id = generateId('SPEC');
        set(({ project: p }) => {
          if (!p) return {};
          const newEp: L3Spec = { detail_id: id, function_ref: '', phase_ref: '', domain: 'Integration', name: 'New Spec', description: '', complexity: 'Medium', effort: '', action: 'GET', url: '', input_flow_item_refs: [], output_flow_item_refs: [], acceptance_criteria: [], mock_response: {}, payload_schema: {}, ...ep };
          return { project: updateStrategy(p, (s) => ({ details: { ...s.details, specs: [...(s.details?.specs || []), newEp] } })) };
        });
        return id;
      },
      updateL3Endpoint: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ details: { ...s.details, specs: updateArrayItem(s.details?.specs || [], 'detail_id', id, updates) } })) };
      }),
      deleteL3Endpoint: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateStrategy(p, (s) => ({ details: { ...s.details, specs: (s.details?.specs || []).filter(ep => ep.detail_id !== id) } })) };
      }),

      // ── Test Cases ──────────────────────────────────────
      addTestCase: (tc) => {
        const id = generateId(ID_PREFIXES.TEST_CASE);
        set(({ project: p }) => {
          if (!p) return {};
          const newTc: L3TestCase = { test_case_id: id, function_ref: '', test_case: '', expected_result: '', actual_result: '', status: 'Not Tested', ...tc };
          return { project: updateSolutionIntent(p, (si) => ({ test_cases: [...si.test_cases, newTc] })) };
        });
        return id;
      },
      updateTestCase: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateSolutionIntent(p, (si) => ({ test_cases: updateArrayItem(si.test_cases, 'test_case_id', id, updates) })) };
      }),
      deleteTestCase: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateSolutionIntent(p, (si) => ({ test_cases: si.test_cases.filter(tc => tc.test_case_id !== id) })) };
      }),

      // ── Phases ──────────────────────────────────────────
      addPhase: (ph) => {
        const id = generateId(ID_PREFIXES.PHASE);
        set(({ project: p }) => {
          if (!p) return {};
          const newPh: Phase = { phase_id: id, name: 'New Phase', summary: '', goals: [], objectives: [], demo_refs: [], capability_refs: [], flow_item_refs: [], dependency_refs: [], completion_status: 'Planned', ...ph };
          return { 
            project: updateSolutionIntent(p, (si) => ({ 
              phases: [...si.phases, newPh],
              active_phase_id: si.phases.length === 0 ? id : si.active_phase_id
            })) 
          };
        });
        return id;
      },
      updatePhase: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateSolutionIntent(p, (si) => ({ phases: updateArrayItem(si.phases, 'phase_id', id, updates) })) };
      }),
      deletePhase: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateSolutionIntent(p, (si) => ({ phases: si.phases.filter(ph => ph.phase_id !== id) })) };
      }),

      // ── Demos ───────────────────────────────────────────
      addDemo: (demo) => {
        const id = generateId(ID_PREFIXES.DEMO);
        set(({ project: p }) => {
          if (!p) return {};
          const newDemo: Demo = { demo_id: id, name: 'New Demo', summary: '', user_journey: [], goals: [], objectives: [], value_stream_refs: [], flow_item_refs: [], state_transition_refs: [], experiences: [], workflows: [], integrations: [], ...demo };
          return { project: updateSolutionIntent(p, (si) => ({ demos: [...si.demos, newDemo] })) };
        });
        return id;
      },
      updateDemo: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateSolutionIntent(p, (si) => ({ demos: updateArrayItem(si.demos, 'demo_id', id, updates) })) };
      }),
      deleteDemo: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateSolutionIntent(p, (si) => ({ demos: si.demos.filter(d => d.demo_id !== id) })) };
      }),

      // ── Phase Iterations ────────────────────────────────
      addPhaseIteration: (iter) => {
        const id = generateId(PROJECT_ID_PREFIXES.ITERATION);
        set(({ project: p }) => {
          if (!p) return {};
          const newIter: PhaseIteration = { iteration_id: id, phase_ref_id: p.solution_intent.active_phase_id, started_at: new Date().toISOString(), status: 'Planning', notes: '', scope_changes: [], ...iter };
          return { project: updateSolutionIntent(p, (si) => ({ phase_history: [...si.phase_history, newIter] })) };
        });
        return id;
      },
      updatePhaseIteration: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateSolutionIntent(p, (si) => ({ phase_history: updateArrayItem(si.phase_history, 'iteration_id', id, updates) })) };
      }),

      setActivePhase: (phaseId) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateSolutionIntent(p, () => ({ active_phase_id: phaseId })) };
      }),

      replacePhasePlan: (phases, activePhaseId) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateSolutionIntent(p, () => ({ phases, active_phase_id: activePhaseId })) };
      }),

      // ── Execution Units ──────────────────────────────────
      addExecutionUnit: (unit) => {
        const id = generateId('UNIT');
        set(({ project: p }) => {
          if (!p) return {};
          const newUnit: ExecutionUnit = {
            unit_id: id, phase_ref: '', capability_ref: '', function_ref: '', detail_ref: '', domain: 'Experience', sequence: 0, depends_on: [], unlocks: [], status: 'Ready', agent_context: null, agent_output: null, validation: null, ...unit
          };
          return { project: updateSolutionIntent(p, (si) => ({ execution_units: [...(si.execution_units || []), newUnit] })) };
        });
        return id;
      },
      updateExecutionUnit: (id, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateSolutionIntent(p, (si) => ({ execution_units: updateArrayItem(si.execution_units || [], 'unit_id', id, updates) })) };
      }),
      bulkUpdateExecutionUnits: (ids, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateSolutionIntent(p, (si) => ({ execution_units: (si.execution_units || []).map(u => ids.includes(u.unit_id) ? { ...u, ...updates } : u) })) };
      }),
      deleteExecutionUnit: (id) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateSolutionIntent(p, (si) => ({ execution_units: (si.execution_units || []).filter(u => u.unit_id !== id) })) };
      }),

      // ── Phase Capability Map ─────────────────────────────
      addPhaseCapabilityMap: (pcm) => set(({ project: p }) => {
        if (!p) return {};
        const newPcm: PhaseCapabilityMap = { phase_ref: '', capability_ref: '', priority: 'P1', delivery_status: 'Planned', rationale: '', included_function_refs: [], included_detail_refs: [], dependencies: [], ...pcm };
        return { project: updateSolutionIntent(p, (si) => ({ phase_capability_map: [...(si.phase_capability_map || []), newPcm] })) };
      }),
      updatePhaseCapabilityMap: (phaseRef, capabilityRef, updates) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateSolutionIntent(p, (si) => ({ phase_capability_map: (si.phase_capability_map || []).map(m => (m.phase_ref === phaseRef && m.capability_ref === capabilityRef) ? { ...m, ...updates } : m) })) };
      }),
      deletePhaseCapabilityMap: (phaseRef, capabilityRef) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateSolutionIntent(p, (si) => ({ phase_capability_map: (si.phase_capability_map || []).filter(m => !(m.phase_ref === phaseRef && m.capability_ref === capabilityRef)) })) };
      }),

      // ── Phase Corrections ──────────────────────────────
      appendPhaseCorrection: (phaseRef, unitRef, summary) => set(({ project: p }) => {
        if (!p) return {};
        const newCorr: PhaseCorrection = { phase_ref: phaseRef, unit_ref: unitRef, correction_summary: summary, recorded_at: new Date().toISOString() };
        return { project: updateSolutionIntent(p, (si) => ({ phase_corrections: [...(si.phase_corrections || []), newCorr] })) };
      }),

      // ── Phase Gates ────────────────────────────────────
      setPhaseCompletionStatus: (phaseId, status) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateSolutionIntent(p, (si) => ({ phases: (si.phases || []).map(ph => ph.phase_id === phaseId ? { ...ph, completion_status: status } : ph) })) };
      }),
      setDemoValidation: (phaseId, passed, validatedBy, notes) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateSolutionIntent(p, (si) => ({ phases: (si.phases || []).map(ph => ph.phase_id === phaseId ? { ...ph, demo_passed: passed, demo_validated_by: validatedBy, demo_validated_at: new Date().toISOString(), demo_notes: notes } : ph) })) };
      }),

      // ── Runtime Issues ──────────────────────────────────
      addRuntimeIssue: (issue) => {
        const id = generateId('ISSUE');
        set(({ project: p }) => {
          if (!p) return {};
          const newIssue: import('../types/design-time-project').RuntimeIssue = {
            issue_id: id,
            phase_ref: '',
            unit_ref: '',
            detail_ref: '',
            description: '',
            reported_at: new Date().toISOString(),
            ...issue
          };
          return { project: updateSolutionIntent(p, (si) => ({ runtime_issues: [...(si.runtime_issues || []), newIssue] })) };
        });
        return id;
      },
      resolveRuntimeIssue: (id, correctiveUnitId) => set(({ project: p }) => {
        if (!p) return {};
        return { project: updateSolutionIntent(p, (si) => ({ runtime_issues: updateArrayItem(si.runtime_issues || [], 'issue_id', id, { corrective_unit_id: correctiveUnitId }) })) };
      }),

      // ════════════════════════════════════════════════════
      // BACKWARD COMPATIBILITY (legacy shims)
      // All deprecated — will be removed when editors are rewritten
      // ════════════════════════════════════════════════════

      get blueprint(): BlueprintV3 | null {
        const p = get().project;
        if (!p) return null;
        // Synthesize a read-only BlueprintV3 view from the project
        return {
          blueprint_id: p.project_id,
          solution_name: p.project_name,
          problem_solution_analysis: {
            introduction: p.strategy.introduction,
            problem_statement: p.strategy.problem_statement,
            solution_statement: p.strategy.solution_statement,
          },
          user_groups: p.strategy.user_groups,
          value_streams: p.strategy.value_streams,
          business_objects: p.architecture.business_objects,
          flow_items: p.architecture.flow_items,
          state_models: p.architecture.state_models,
          requirements: {
            experiences: p.strategy.capabilities.experiences.map((exp) => ({
              ...exp,
              type: 'Experience' as const,
              use_cases: p.strategy.functions.use_cases
                .filter(uc => uc.capability_ref === exp.capability_id)
                .map(uc => ({
                  ...uc,
                  type: 'Use Case' as const,
                  test_cases: (p.solution_intent?.test_cases || []).filter(tc => tc.function_ref === uc.function_id),
                  user_stories: p.strategy.details.user_stories
                    .filter(us => us.function_ref === uc.function_id)
                    .map(us => ({ ...us, type: 'User Story' as const, phase_ref_id: us.phase_ref })),
                })),
            })),
            agents: p.strategy.capabilities.agents.map((agt) => ({
              ...agt,
              type: 'Agent' as const,
              skills: p.strategy.functions.skills
                .filter(sk => sk.capability_ref === agt.capability_id)
                .map(sk => ({
                  ...sk,
                  type: 'Skill' as const,
                  tools: p.strategy.details.agent_tools
                    .filter(t => t.function_ref === sk.function_id)
                    .map(t => ({ ...t, type: 'Tool' as const, phase_ref_id: t.phase_ref })),
                })),
            })),
            workflows: p.strategy.capabilities.workflows.map((wf) => ({
              ...wf,
              type: 'Workflow' as const,
              steps: p.strategy.functions.workflow_steps
                .filter(ws => ws.capability_ref === wf.capability_id)
                .map(ws => ({
                  ...ws,
                  type: 'Step' as const,
                  actions: p.strategy.details.workflow_actions
                    .filter(a => a.function_ref === ws.function_id)
                    .map(a => ({ ...a, type: 'Action' as const, phase_ref_id: a.phase_ref })),
                })),
            })),
            integrations: p.strategy.capabilities.integrations.map((intg) => ({
              ...intg,
              type: 'Integration' as const,
              systems: p.strategy.functions.systems
                .filter(sys => sys.capability_ref === intg.capability_id)
                .map(sys => ({
                  ...sys,
                  type: 'System' as const,
                  endpoints: p.strategy.details.specs
                    .filter(ep => ep.function_ref === sys.function_id)
                    .map(ep => ({ ...ep, type: 'Spec' as const, phase_ref_id: ep.phase_ref })),
                })),
            })),

          },
          phases: p.solution_intent.phases,
          demos: p.solution_intent.demos,
          metadata: {
            created_date: p.metadata.created_date,
            status: p.metadata.status,
            blueprint_owner: p.metadata.blueprint_owner,
            version: p.metadata.version,
            created_by: p.metadata.created_by,
            last_updated: p.metadata.last_updated,
          },
        } as any;
      },

      // Legacy method aliases
      updateSolutionName: (name: string) => get().updateProjectName(name),
      updateProblemSolution: (psa: any) => get().updateStrategyContext(psa),
      addExperience: (exp?: any) => get().addL1Experience(exp),
      updateExperience: (id: string, updates: any) => get().updateL1Experience(id, updates),
      deleteExperience: (id: string) => get().deleteL1Experience(id),
      addAgentCapability: (agt?: any) => get().addL1Agent(agt),
      updateAgentCapability: (id: string, updates: any) => get().updateL1Agent(id, updates),
      deleteAgentCapability: (id: string) => get().deleteL1Agent(id),
      addWorkflowCapability: (wf?: any) => get().addL1Workflow(wf),
      updateWorkflowCapability: (id: string, updates: any) => get().updateL1Workflow(id, updates),
      deleteWorkflowCapability: (id: string) => get().deleteL1Workflow(id),
      addIntegrationCapability: (intg?: any) => get().addL1Integration(intg),
      updateIntegrationCapability: (id: string, updates: any) => get().updateL1Integration(id, updates),
      deleteIntegrationCapability: (id: string) => get().deleteL1Integration(id),

      clearBlueprint: () => get().clearProject(),

      // Nested CRUD no-ops (data is now flat — these warn in console)
      addNestedChild: (_domain: any, _capId: string, _path: any, _child: any) => {
        console.warn('[DEPRECATED] addNestedChild called — use flat L2/L3 CRUD instead');
        return '';
      },
      
        updateNestedChild: (_domain: any, _capId: any, _path: any, _childId: any, _updates: any) => {
          console.warn('[SHIM] updateNestedChild routing to flat store...');
          const funcMap: Record<string, string> = {
            'use_cases': 'updateL2UseCase',
            'skills': 'updateL2Skill',
            'workflow_steps': 'updateL2WorkflowStep',
            'systems': 'updateL2System',

          };
          if (_path?.funcKey && funcMap[_path.funcKey]) {
            const method = (get() as any)[funcMap[_path.funcKey]];
            if (method) method(_childId, _updates);
          }
        },

      deleteNestedChild: (_domain: any, _capId: any, _path: any, _childId: any) => {
        console.warn('[DEPRECATED] deleteNestedChild called — use flat L2/L3 CRUD instead');
      },
    }),
    {
      name: 'blueprint-v4-storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
);

// ─── Backward Compatibility ──────────────────────────────────
// Re-export the NestedPath type that was used by the old store
// some consumers may still reference it
export interface NestedPath {
  funcKey?: string;
  funcId?: BlueprintId;
  detKey?: string;
  detId?: BlueprintId;
  acKey?: string;
  endpointName?: string;
  specId?: BlueprintId;
}

// ─── Auto-Sync Subscriptions ─────────────────────────────────
useBlueprintStore.subscribe((state, prevState) => {
  if (!state.activeBlueprintId || !state._apiToken) return;
  if (!prevState.activeBlueprintId) return; // Prevent auto-sync right after loading from API
  if (!state.project || !prevState.project) return;
  const p = state.project;
  const op = prevState.project;

  const sync = (type: string, key: string, data: any) => state.syncSectionToApi(type, key, data);

  if (p.project_name !== op.project_name || p.project_id !== op.project_id || p.metadata !== op.metadata) {
    sync('metadata', 'project', { project_id: p.project_id, project_name: p.project_name, metadata: p.metadata });
  }

  if (p.strategy?.problem_statement !== op.strategy?.problem_statement ||
      p.strategy?.solution_statement !== op.strategy?.solution_statement ||
      p.strategy?.introduction !== op.strategy?.introduction) {
    sync('strategy', 'context', {
      problem_statement: p.strategy?.problem_statement || '',
      solution_statement: p.strategy?.solution_statement || '',
      introduction: p.strategy?.introduction || ''
    });
  }

  const arrays = [
    { type: 'strategy', key: 'user_groups', get: (pr: any) => pr.strategy?.user_groups },
    { type: 'strategy', key: 'value_streams', get: (pr: any) => pr.strategy?.value_streams },
    { type: 'strategy', key: 'constraints', get: (pr: any) => pr.strategy?.constraints },
    { type: 'strategy', key: 'success_measures', get: (pr: any) => pr.strategy?.success_measures },
    { type: 'strategy', key: 'capabilities/experiences', get: (pr: any) => pr.strategy?.capabilities?.experiences },
    { type: 'strategy', key: 'capabilities/agents', get: (pr: any) => pr.strategy?.capabilities?.agents },
    { type: 'strategy', key: 'capabilities/workflows', get: (pr: any) => pr.strategy?.capabilities?.workflows },
    { type: 'strategy', key: 'capabilities/integrations', get: (pr: any) => pr.strategy?.capabilities?.integrations },

    { type: 'strategy', key: 'functions/use_cases', get: (pr: any) => pr.strategy?.functions?.use_cases },
    { type: 'strategy', key: 'functions/skills', get: (pr: any) => pr.strategy?.functions?.skills },
    { type: 'strategy', key: 'functions/workflow_steps', get: (pr: any) => pr.strategy?.functions?.workflow_steps },
    { type: 'strategy', key: 'functions/systems', get: (pr: any) => pr.strategy?.functions?.systems },

    { type: 'architecture', key: 'pages', get: (pr: any) => pr.architecture?.pages },
    { type: 'architecture', key: 'business_objects', get: (pr: any) => pr.architecture?.business_objects },
    { type: 'architecture', key: 'flow_items', get: (pr: any) => pr.architecture?.flow_items },
    { type: 'architecture', key: 'state_models', get: (pr: any) => pr.architecture?.state_models },
    { type: 'architecture', key: 'system_components', get: (pr: any) => pr.architecture?.system_components },
    { type: 'solution_intent', key: 'user_stories', get: (pr: any) => pr.strategy?.details?.user_stories },
    { type: 'solution_intent', key: 'agent_tools', get: (pr: any) => pr.strategy?.details?.agent_tools },
    { type: 'solution_intent', key: 'workflow_actions', get: (pr: any) => pr.strategy?.details?.workflow_actions },
    { type: 'solution_intent', key: 'specs', get: (pr: any) => pr.strategy?.details?.specs },

    { type: 'solution_intent', key: 'test_cases', get: (pr: any) => pr.solution_intent?.test_cases },
    { type: 'solution_intent', key: 'phases', get: (pr: any) => pr.solution_intent?.phases },
    { type: 'solution_intent', key: 'demos', get: (pr: any) => pr.solution_intent?.demos }
  ];

  for (const arr of arrays) {
    const cur = arr.get(p);
    const prev = arr.get(op);
    if (cur !== prev) {
      console.log(`[BlueprintStore DEBUG] Auto-sync detected change for ${arr.type}/${arr.key}`, { curLength: cur?.length, prevLength: prev?.length });
      sync(arr.type, arr.key, cur || []);
    }
  }
});
