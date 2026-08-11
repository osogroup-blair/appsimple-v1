export * from './blueprint-v3';
import type { ComplexityLevel, EffortEstimate, TestStatus } from './blueprint-v3';

// ═══════════════════════════════════════════════════════════════
// Project Container
// ═══════════════════════════════════════════════════════════════

export const PROJECT_ID_PREFIXES = {
  PROJECT: 'PRJ',
  MEASURE: 'MSR',
  COMPONENT: 'CMP',
  ITERATION: 'ITR'
};

export interface ProjectMetadata {
  [key: string]: any;
  created_date: string;
  status: string;
  blueprint_owner: string;
  version: string;
  created_by: string;
  last_updated: string;
}

export interface SuccessMeasure {
  [key: string]: any;
  measure_id: string;
  name: string;
  target?: string;
  baseline?: string;
}

export interface DesignTimeProject {
  project_id: string;
  project_name: string;
  
  strategy: StrategyLayer;
  architecture: ArchitectureLayer;
  solution_intent: SolutionIntentLayer;
  
  metadata: ProjectMetadata;
}

// ═══════════════════════════════════════════════════════════════
// Layer 1: Strategy (The "Why")
// ═══════════════════════════════════════════════════════════════

export interface StrategyLayer {
  problem_statement: string;
  solution_statement: string;
  introduction: string;
  user_groups: import('./blueprint-v3').UserGroup[];
  value_streams: import('./blueprint-v3').ValueStream[];
  success_measures: SuccessMeasure[];
  
  capabilities: {
    experiences: L1Experience[];
    agents: L1AgentCapability[];
    workflows: L1WorkflowCapability[];
    integrations: L1IntegrationCapability[];
    foundations: L1FoundationCapability[];
  };
  functions: {
    use_cases: L2UseCase[];
    skills: L2Skill[];
    workflow_steps: L2WorkflowStep[];
    systems: L2System[];
    subsystems: L2Subsystem[];
  };
  details: {
    user_stories: L3UserStory[];
    agent_tools: L3AgentTool[];
    workflow_actions: L3WorkflowAction[];
    specs: L3Spec[];
    configurations: L3Configuration[];
  };
}

export interface L1Base {
  [key: string]: any;
  capability_id: string;   // e.g. CAP-001
  domain: CapabilityDomain;
  name: string;
  description: string;
  complexity: ComplexityLevel;
  effort: EffortEstimate;
  value_stream_ref_ids: string[];
  phase_ref_id: string | string[];
  flow_item_refs: string[];
  business_object_refs?: string[];
}

export interface L1Experience extends L1Base { domain: 'Experience'; }
export interface L1AgentCapability extends L1Base { domain: 'Agent'; }
export interface L1WorkflowCapability extends L1Base { domain: 'Workflow'; }
export interface L1IntegrationCapability extends L1Base { domain: 'Integration'; }
export interface L1FoundationCapability extends L1Base { domain: 'Foundation'; }

export type L1Capability = L1Experience | L1AgentCapability | L1WorkflowCapability | L1IntegrationCapability | L1FoundationCapability;


// ═══════════════════════════════════════════════════════════════
// Layer 2: Architecture (The "What")
// ═══════════════════════════════════════════════════════════════

export interface ArchitectureLayer {
  pages: any[];
  business_objects: import('./blueprint-v3').BusinessObject[];
  flow_items: import('./blueprint-v3').FlowItem[];
  state_models: import('./blueprint-v3').StateModel[];
  system_components: SystemComponent[];
}

export interface L2Base {
  [key: string]: any;
  function_id: string;       // e.g. FUNC-001
  capability_ref: string;    // → L1 CAP-xxx
  phase_ref_id: string | string[];
  domain: FunctionDomain;
  name: string;
  description: string;
  complexity: ComplexityLevel;
  effort: EffortEstimate;
}

export interface L2UseCase extends L2Base {
  domain: 'Experience';
  business_object_refs?: string[];
  flow_item_refs?: string[];
  pages?: string[];
}
export interface L2Skill extends L2Base { domain: 'Agent'; }
export interface L2WorkflowStep extends L2Base {
  domain: 'Workflow';
  business_object_refs?: string[];
  flow_item_refs?: string[];
}

export interface EnvironmentBinding {
  environment: string;
  base_url: string;
  vault_secret_ref?: string;
  static_headers?: Record<string, string>;
}

export interface L2System extends L2Base { 
  domain: 'Integration';
  connector_ref?: string;
  environment_bindings?: EnvironmentBinding[];
}
export interface L2Subsystem extends L2Base { domain: 'Foundation'; }

export type L2Function = L2UseCase | L2Skill | L2WorkflowStep | L2System | L2Subsystem;

export interface SystemComponent {
  component_id: string;
  name: string;
  type: string;
  description: string;
  port?: number;
}

// ═══════════════════════════════════════════════════════════════
// Layer 3: Solution Intent (The "How")
// ═══════════════════════════════════════════════════════════════

export interface PhaseCapabilityMap {
  phase_ref: string;
  capability_ref: string;
  priority: 'P0' | 'P1' | 'P2';
  delivery_status: 'Planned' | 'In Progress' | 'Done' | 'Blocked';
  rationale: string;
  included_function_refs: string[];
  included_detail_refs: string[];
  dependencies: string[];
  demo_ref?: string;
  validation_method?: string;
}

export interface SolutionIntentLayer {
  phases: import('./blueprint-v3').Phase[];
  demos: import('./blueprint-v3').Demo[];
  active_phase_id: string;
  phase_capability_map: PhaseCapabilityMap[];
  
  test_cases: L3TestCase[];
  phase_history: PhaseIteration[];
}

// ── L3 Base Detail ─────────────────────────────────────────────

export interface L3Base {
  [key: string]: any;
  detail_id: string;               // e.g. US-001, TOOL-001
  function_ref: string;            // → L2 FUNC-xxx in Architecture
  phase_ref: string | string[];               // → PH-xxx (singular, scoped to one build phase)
  name: string;
  description: string;
  complexity: ComplexityLevel;
  effort: EffortEstimate;
  acceptance_criteria: import('./blueprint-v3').AcceptanceCriteria[];
}

export interface L3UserStory extends L3Base {
  domain: 'Experience';
}

export interface L3AgentTool extends L3Base {
  domain: 'Agent';
}

export interface L3WorkflowAction extends L3Base {
  domain: 'Workflow';
}

export interface L3Spec extends L3Base {
  domain: 'Integration';
}

export interface L3Configuration extends L3Base {
  domain: 'Foundation';
  runtime_target?: string;
}

export type L3Detail =
  | L3UserStory
  | L3AgentTool
  | L3WorkflowAction
  | L3Spec
  | L3Configuration;

/** Test case — preserved with function_ref for traceability */
export interface L3TestCase {
  test_case_id: string;
  function_ref: string;            // → L2 FUNC-xxx
  test_case: string;
  expected_result: string;
  actual_result: string;
  status: TestStatus;
}

/** Phase iteration tracking for the design loop */
export interface PhaseIteration {
  iteration_id: string;
  phase_ref_id: string;
  started_at: string;
  completed_at?: string;
  status: 'Planning' | 'In Progress' | 'Completed' | 'Pivoted';
  notes: string;
  scope_changes: string[];
}

// ═══════════════════════════════════════════════════════════════
// Utility Types
// ═══════════════════════════════════════════════════════════════

/** All L1 capability domain keys */
export type CapabilityDomain = 'Experience' | 'Agent' | 'Workflow' | 'Integration' | 'Foundation';

/** All L2 function domain keys */
export type FunctionDomain = 'Experience' | 'Agent' | 'Workflow' | 'Integration' | 'Foundation';

/** All L3 detail domain keys */
export type DetailDomain = 'Experience' | 'Agent' | 'Workflow' | 'Integration' | 'Foundation';

/** Union of all entities that have an ID across all layers */
export type AnyProjectEntity =
  | L1Capability
  | L2Function
  | L3Detail
  | import('./blueprint-v3').ValueStream
  | import('./blueprint-v3').BusinessObject
  | import('./blueprint-v3').FlowItem
  | import('./blueprint-v3').StateModel
  | import('./blueprint-v3').Phase
  | import('./blueprint-v3').Demo
  | import('./blueprint-v3').UserGroup
  | SystemComponent;
