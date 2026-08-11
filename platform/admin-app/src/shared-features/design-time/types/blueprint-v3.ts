// ═══════════════════════════════════════════════════════════════
// Blueprint V3 — Full Type System
// @deprecated — Use design-time-project.ts (DesignTimeProject) instead.
// This file is preserved for backward compatibility and migration.
// See utils/migrate-v3.ts for the BlueprintV3 → DesignTimeProject converter.
// Matches BlueprintTemplate_v3.json target schema
// ═══════════════════════════════════════════════════════════════

// ─── ID & Enum Primitives ────────────────────────────────────

export type BlueprintId = string;

/** Standardized ID prefixes for auto-generation */
export const ID_PREFIXES = {
  BLUEPRINT: 'BLUE',
  VALUE_STREAM: 'VS',
  BUSINESS_OBJECT: 'BO',
  FLOW_ITEM: 'FI',
  STATE_MODEL: 'SM',
  STATE: 'ST',
  TRANSITION: 'TR',
  ATTRIBUTE: 'ATTR',
  RELATIONSHIP: 'REL',
  CAPABILITY: 'CAP',
  FUNCTION: 'FUNC',
  DETAIL: 'DET',
  ACCEPTANCE_CRITERIA: 'AC',
  PHASE: 'PH',
  USER_GROUP: 'UG',
  DEMO: 'DEMO',
  PAGE: 'PAGE',
  TEST_CASE: 'TC',
  ENDPOINT: 'RTE',
} as const;

export type IdPrefix = typeof ID_PREFIXES[keyof typeof ID_PREFIXES];

export type ComplexityLevel = 'High' | 'Medium' | 'Low';
export type EffortEstimate = string; // Fibonacci scale: "1" | "2" | "3" | "5" | "8" | "13" | "21"
export type BlueprintStatus = 'Draft' | 'Review' | 'Approved';
export type RequirementStatus = 'Planned' | 'In Progress' | 'Done' | 'Deferred';
export type PriorityLevel = 'High' | 'Medium' | 'Low' | 'Must' | 'Should' | 'Could';
export type TestStatus = 'Not Tested' | 'Pass' | 'Fail' | 'Blocked';
export type TestType = 'Unit' | 'Integration' | 'E2E' | 'UAT' | 'Performance' | 'Security' | 'Contract' | 'Config' | 'Smoke' | 'Workflow' | 'Rule' | 'Perf';
export type ValidationMethod = 'Manual' | 'Automation' | 'Both' | 'Postman' | 'Canary' | 'Simulation' | 'Scripted';
export type ACOwner = 'QA' | 'Engineer' | 'PO' | 'Platform' | 'Ops Lead' | 'BA' | 'SRE' | 'Security' | 'Integration Eng';

// ─── Root Blueprint ──────────────────────────────────────────

export interface BlueprintV3 {
  blueprint_id: BlueprintId;
  solution_name: string;
  problem_solution_analysis: ProblemSolutionAnalysis;
  user_groups: UserGroup[];

  value_streams: ValueStream[];
  business_objects: BusinessObject[];
  flow_items: FlowItem[];
  state_models: StateModel[];

  requirements: {
    experiences: Experience[];
    agents: AgentCapability[];
    workflows: WorkflowCapability[];
    integrations: IntegrationCapability[];
    foundations: FoundationCapability[];
  };

  phases: Phase[];
  demos: Demo[];
  metadata: BlueprintMetadata;
}

// ─── Top-Level Sections ──────────────────────────────────────

export interface ProblemSolutionAnalysis {
  introduction: string;
  problem_statement: string;
  solution_statement: string;
}

export interface UserGroup {
  user_group_id: BlueprintId;
  name: string;
  description: string;
  objectives: string[];
  challenges: string[];
  benefits: string[];
}

export interface BlueprintMetadata {
  created_date: string;
  status: BlueprintStatus;
  blueprint_owner: string;
  version: string;
  created_by: string;
  last_updated: string;
}

// ─── Value Streams ───────────────────────────────────────────

export interface ValueStream {
  value_stream_id: BlueprintId;
  phase_ref_id: BlueprintId[];
  name: string;
  description: string;
  objectives: string[];
  triggers: string[];
  outcomes: string[];
  user_group_refs: BlueprintId[];
  capability_refs: BlueprintId[];
  workflow_refs: BlueprintId[];
  flow_item_refs: BlueprintId[];
  business_object_refs?: BlueprintId[];
  stages?: { stage_id: string; name: string; description: string }[];
}

// ─── Business Objects ────────────────────────────────────────

export type ObjectType = 'Master' | 'Transactional' | 'Reference' | 'Analytical';
export type RelationshipType = 'belongs_to' | 'has_many' | 'generates' | 'references' | 'updates';
export type AttributeType = 'string' | 'number' | 'boolean' | 'date' | 'datetime' | 'currency' | 'enum' | 'object' | 'array';

export interface BusinessObject {
  object_id: BlueprintId;
  name: string;
  description: string;
  object_type: ObjectType;
  system_of_record: string;
  primary_user_groups: string[];
  attributes: ObjectAttribute[];
  relationships: ObjectRelationship[];
  state_model_ref: BlueprintId;
  flow_item_refs: BlueprintId[];
  constraints?: ObjectConstraint[];
  is_existing?: boolean;
  platform_model_ref?: string;
  is_dto?: boolean;
}

export interface ObjectAttribute {
  attribute_id: BlueprintId;
  name: string;
  type: AttributeType;
  required: boolean;
  description: string;
  is_platform_field?: boolean;
}

export interface ObjectRelationship {
  relationship_id: BlueprintId;
  name?: string;
  relationship_type: RelationshipType;
  source_object_ref?: BlueprintId;
  target_object_ref: BlueprintId;
  source_cardinality?: string;
  target_cardinality?: string;
  foreign_key?: string;
  required?: boolean;
  cascade_behavior?: string;
  description: string;
}

export interface ObjectConstraint {
  constraint_id: BlueprintId;
  type: string;
  fields: string[];
  rule: string;
  description: string;
}

// ─── Flow Items ──────────────────────────────────────────────

export type FlowItemType = 'Input Package' | 'Review Package' | 'Output Package' | 'Decision Package' | 'Generated Artifact';
export type FlowSourceType = 'User' | 'Workflow' | 'System' | 'Agent' | 'Foundation';

export interface FlowItem {
  flow_item_id: BlueprintId;
  name: string;
  description: string;
  flow_item_type: FlowItemType;
  source_type: FlowSourceType;
  source_ref: BlueprintId;
  destination_type: FlowSourceType;
  destination_ref: BlueprintId;
  business_object_refs: BlueprintId[];
  schema_summary: string[];
  state_model_ref: BlueprintId;
  lifecycle_role: string;
}

// ─── State Models ────────────────────────────────────────────

export type StateType = 'Open' | 'Closed' | 'Transient' | 'Terminal';
export type AppliesToType = 'Business Object' | 'Flow Item';

export interface StateModel {
  state_model_id: BlueprintId;
  name: string;
  description: string;
  applies_to_type: AppliesToType;
  applies_to_ref: BlueprintId;
  states: State[];
  transitions: StateTransition[];
}

export interface State {
  state_id: BlueprintId;
  name: string;
  type: StateType;
}

export interface StateTransition {
  transition_id: BlueprintId;
  from_state_ref: BlueprintId;
  to_state_ref: BlueprintId;
  trigger: string;
  action_ref: BlueprintId;
}

// ─── Shared: Acceptance Criteria ─────────────────────────────

export interface AcceptanceCriteria {
  ac_id: BlueprintId;
  given: string;
  when: string;
  then: string;
  test_type: TestType;
  validation_method: ValidationMethod;
  owner: ACOwner;
  status: TestStatus;
}

// ─── Requirements: Common Fields ─────────────────────────────

/** Shared fields across all CAP-level requirement types */
interface BaseCapability {
  capability_id: BlueprintId;
  value_stream_ref_ids: BlueprintId[];
  phase_ref_id: BlueprintId[];
  name: string;
  description: string;
  complexity: ComplexityLevel;
  effort: EffortEstimate;
  flow_item_refs: BlueprintId[];
  business_object_refs?: BlueprintId[];
}

/** Shared fields across all FUNC-level requirement types */
interface BaseFunction {
  function_id: BlueprintId;
  phase_ref_id: BlueprintId[];
  name: string;
  description: string;
  complexity: ComplexityLevel;
  effort: EffortEstimate;
}

/** Shared fields across all DET-level requirement types */
interface BaseDetail {
  detail_id: BlueprintId;
  phase_ref_id: BlueprintId;
  name: string;
  description: string;
  complexity: ComplexityLevel;
  effort: EffortEstimate;
  acceptance_criteria: AcceptanceCriteria[];
}

// ─── Requirements: Experiences ───────────────────────────────

export interface Experience extends BaseCapability {
  type: 'Experience';
  use_cases: UseCase[];
}

export interface UseCase extends BaseFunction {
  type: 'Use Case';
  flow_item_refs: BlueprintId[];
  pages: Page[];
  test_cases: TestCase[];
  user_stories: UserStory[];
}

export interface Page {
  page_id: BlueprintId;
  id?: string;
  name: string;
  title?: string;
  slug?: string;
  component?: string;
  status?: string;
  applicationId?: string;
  content?: { blocks: any[] };

  route_path: string;
  purpose: string;
  
  layout_component: string;
  is_public: boolean;
  required_roles: string[];
  
  data_object_refs: BlueprintId[];
  state_model_ref?: string;
  
  linked_user_stories: Array<{ detail_ref_id: BlueprintId }>;
  flow_item_refs: BlueprintId[];
  
  design_link?: string;
  dev_link?: string;
  qa_link?: string;
  prod_link?: string;
}

export interface TestCase {
  test_case_id: BlueprintId;
  test_case: string;
  expected_result: string;
  actual_result: string;
  status: TestStatus;
}

export interface UserStory extends Omit<BaseDetail, 'description'> {
  type: 'User Story';
  user_group: string;
  description: string; // "As a <user>, I want <goal> so that <value>."
  priority: PriorityLevel;
  status: RequirementStatus;
  flow_item_refs: BlueprintId[];
}

// ─── Requirements: Agents ────────────────────────────────────

export interface AgentCapability extends BaseCapability {
  type: 'Agent';
  workflow_ref_ids: BlueprintId[];
  allowed_flow_item_refs: BlueprintId[];
  escalation_rules: string[];
  skills: AgentSkill[];
}

export interface AgentSkill extends BaseFunction {
  type: 'Skill';
  owner: string;
  tools: AgentTool[];
}

export interface AgentTool extends BaseDetail {
  type: 'Tool';
  owner: string;
}

// ─── Requirements: Workflows ─────────────────────────────────

export interface WorkflowCapability extends BaseCapability {
  type: 'Workflow';
  activity_diagram: string;
  inputs: string[];
  outputs: string[];
  steps: WorkflowStep[];
}

export interface ErrorHandlingConfig {
  error_type: string;
  action: string;
  message: string;
}

export interface WorkflowStep extends BaseFunction {
  type: 'Step';
  sequence: number;
  trigger_condition: string;
  actor_type: 'Human' | 'Agent' | 'System';
  actor_ref_id: BlueprintId;
  inputs: string[];
  outputs: string[];
  input_flow_item_refs: BlueprintId[];
  output_flow_item_refs: BlueprintId[];
  input_object_refs?: BlueprintId[];
  output_object_refs?: BlueprintId[];
  sequence_diagram: string;
  actions: WorkflowAction[];
  error_handling?: ErrorHandlingConfig[];
  audit_event?: string;
  automation_level?: string;
}

export interface BusinessObjectOperation {
  object_ref_id: BlueprintId;
  operation: 'create' | 'read' | 'update' | 'delete' | 'evaluate' | 'route';
}

export interface WorkflowAction extends BaseDetail {
  type: 'Action';
  owner: string;
  inputs: string[];
  outputs: string[];
  state_transition_ref: BlueprintId;
}

// ─── Requirements: Integrations ──────────────────────────────

export interface IntegrationCapability extends BaseCapability {
  type: 'Integration';
  systems: IntegrationSystem[];
}

export interface IntegrationSystem extends BaseFunction {
  type: 'System';
  auth: SystemAuth;
  specs: SystemSpec[];
}

export interface SystemAuth {
  base_url: string;
  key: string;
  type: 'Bearer' | 'Basic' | 'OAuth' | 'API Key';
}

export interface SystemSpec extends BaseDetail {
  type: 'Spec';
  action: string;
  url: string;
  input_flow_item_refs: BlueprintId[];
  output_flow_item_refs: BlueprintId[];
  field_mappings?: Record<string, string>;
  expected_response?: string;
  error_handling?: string;
}

// ─── Requirements: Foundations ────────────────────────────────

export interface FoundationCapability extends BaseCapability {
  type: 'Foundation';
  supports_flow_item_refs: BlueprintId[];
  subsystems: FoundationSubsystem[];
}

export interface FoundationSubsystem extends BaseFunction {
  type: 'Subsystem';
  assets: Array<{ name: string }>;
  configurations: Configuration[];
}

export interface Configuration extends BaseDetail {
  type: 'Configuration';
  step_name: string;
  system: string;
  settings: Record<string, string>;
  owner: string;
}

// ─── Phases ──────────────────────────────────────────────────

export interface Phase {
  phase_id: BlueprintId;
  name: string;
  summary: string;
  goals: string[];
  objectives: string[];
  demo_refs: BlueprintId[];
  capability_refs: BlueprintId[];
  flow_item_refs: BlueprintId[];
  dependency_refs: BlueprintId[];
}

// ─── Demos ───────────────────────────────────────────────────

export interface Demo {
  demo_id: BlueprintId;
  name: string;
  summary: string;
  user_journey: string[];
  goals: string[];
  objectives: string[];
  value_stream_refs: BlueprintId[];
  flow_item_refs: BlueprintId[];
  state_transition_refs: BlueprintId[];
  experiences: DemoExperienceRef[];
  workflows: DemoWorkflowRef[];
  integrations: DemoIntegrationRef[];
  foundations: DemoFoundationRef[];
}

export interface DemoExperienceRef {
  capability_ref_id: BlueprintId;
  name: string;
  use_cases: Array<{
    function_ref_id: BlueprintId;
    name: string;
    user_stories: Array<{
      detail_ref_id: BlueprintId;
      name: string;
      user_group: string;
    }>;
  }>;
}

export interface DemoWorkflowRef {
  name: string;
  capability_ref_id: BlueprintId;
  steps: Array<{
    function_ref_id: BlueprintId;
    name: string;
  }>;
}

export interface DemoIntegrationRef {
  name: string;
  capability_ref_id: BlueprintId;
  systems: Array<{
    function_ref_id: BlueprintId;
    name: string;
  }>;
}

export interface DemoFoundationRef {
  capability_ref_id: BlueprintId;
  name: string;
  subsystems: Array<{
    function_ref_id: BlueprintId;
    name: string;
  }>;
}

// ─── Utility Types ───────────────────────────────────────────

/** All requirement domain keys */
export type RequirementDomain = keyof BlueprintV3['requirements'];

/** Union of all CAP-level types */
export type AnyCapability = Experience | AgentCapability | WorkflowCapability | IntegrationCapability | FoundationCapability;

/** Union of all entity types that have an ID */
export type AnyBlueprintEntity =
  | ValueStream
  | BusinessObject
  | FlowItem
  | StateModel
  | Phase
  | Demo
  | UserGroup
  | AnyCapability;
