// ═══════════════════════════════════════════════════════════════
// BlueprintV3 → DesignTimeProject Migration Utility
// Un-nests the deeply nested requirement tree into L1/L2/L3
// distributed across Strategy, Architecture, and Solution Intent.
// ═══════════════════════════════════════════════════════════════

import type { BlueprintV3, TestCase } from '../types/blueprint-v3';
import type {
  DesignTimeProject,
  L1Experience, L1AgentCapability, L1WorkflowCapability,
  L1IntegrationCapability, L1FoundationCapability,
  L2UseCase, L2Skill, L2WorkflowStep, L2System, L2Subsystem,
  L3UserStory, L3AgentTool, L3WorkflowAction, L3Spec, L3Configuration,
  L3TestCase,
  SystemComponent,
} from '../types/design-time-project';

/**
 * Migrate a BlueprintV3 object to the new DesignTimeProject format.
 * Un-nests the requirement hierarchy:
 *   L1 capabilities → Strategy
 *   L2 functions → Architecture
 *   L3/L4 details → Solution Intent
 *   Test cases → Solution Intent
 */
export function migrateBlueprintV3(bp: BlueprintV3): DesignTimeProject {
  // Accumulators for L2 and L3
  const useCases: L2UseCase[] = [];
  const skills: L2Skill[] = [];
  const workflowSteps: L2WorkflowStep[] = [];
  const systems: L2System[] = [];
  const subsystems: L2Subsystem[] = [];

  const userStories: L3UserStory[] = [];
  const agentTools: L3AgentTool[] = [];
  const workflowActions: L3WorkflowAction[] = [];
  const specs: L3Spec[] = [];
  const configurations: L3Configuration[] = [];
  const testCases: L3TestCase[] = [];

  // ─── Extract L1/L2/L3 from Experiences ───────────────────
  const l1Experiences: L1Experience[] = bp.requirements.experiences.map(exp => {
    // Extract L2 use cases
    for (const uc of exp.use_cases) {
      useCases.push({
        function_id: uc.function_id,
        capability_ref: exp.capability_id,
        phase_ref_id: uc.phase_ref_id,
        name: uc.name,
        description: uc.description,
        complexity: uc.complexity,
        effort: uc.effort,
        domain: 'Experience',
        flow_item_refs: uc.flow_item_refs,
        pages: uc.pages ? uc.pages.map((p: any) => typeof p === 'string' ? p : p.page_id) : [],
      });

      // Extract L3 user stories
      for (const us of uc.user_stories) {
        userStories.push({
          detail_id: us.detail_id,
          function_ref: uc.function_id,
          phase_ref: us.phase_ref_id,
          name: us.name,
          description: us.description,
          complexity: us.complexity,
          effort: us.effort,
          domain: 'Experience',
          user_group: us.user_group,
          priority: us.priority,
          status: us.status,
          flow_item_refs: us.flow_item_refs,
          acceptance_criteria: us.acceptance_criteria,
        });
      }

      // Extract test cases
      for (const tc of uc.test_cases) {
        testCases.push(migrateTestCase(tc, uc.function_id));
      }
    }

    return {
      capability_id: exp.capability_id,
      value_stream_ref_ids: exp.value_stream_ref_ids,
      phase_ref_id: exp.phase_ref_id,
      name: exp.name,
      description: exp.description,
      complexity: exp.complexity,
      effort: exp.effort,
      flow_item_refs: exp.flow_item_refs,
      domain: 'Experience' as const,
    };
  });

  // ─── Extract L1/L2/L3 from Agents ───────────────────────
  const l1Agents: L1AgentCapability[] = bp.requirements.agents.map(agt => {
    for (const sk of agt.skills) {
      skills.push({
        function_id: sk.function_id,
        capability_ref: agt.capability_id,
        phase_ref_id: sk.phase_ref_id,
        name: sk.name,
        description: sk.description,
        complexity: sk.complexity,
        effort: sk.effort,
        domain: 'Agent',
        owner: sk.owner,
      });

      for (const tool of sk.tools) {
        agentTools.push({
          detail_id: tool.detail_id,
          function_ref: sk.function_id,
          phase_ref: tool.phase_ref_id,
          name: tool.name,
          description: tool.description,
          complexity: tool.complexity,
          effort: tool.effort,
          domain: 'Agent',
          owner: tool.owner,
          acceptance_criteria: tool.acceptance_criteria,
        });
      }
    }

    return {
      capability_id: agt.capability_id,
      value_stream_ref_ids: agt.value_stream_ref_ids,
      phase_ref_id: agt.phase_ref_id,
      name: agt.name,
      description: agt.description,
      complexity: agt.complexity,
      effort: agt.effort,
      flow_item_refs: agt.flow_item_refs,
      domain: 'Agent' as const,
      workflow_ref_ids: agt.workflow_ref_ids,
      allowed_flow_item_refs: agt.allowed_flow_item_refs,
      escalation_rules: agt.escalation_rules,
    };
  });

  // ─── Extract L1/L2/L3 from Workflows ────────────────────
  const l1Workflows: L1WorkflowCapability[] = bp.requirements.workflows.map(wf => {
    for (const step of wf.steps) {
      workflowSteps.push({
        function_id: step.function_id,
        capability_ref: wf.capability_id,
        phase_ref_id: step.phase_ref_id,
        name: step.name,
        description: step.description,
        complexity: step.complexity,
        effort: step.effort,
        domain: 'Workflow',
        actor_type: step.actor_type,
        actor_ref_id: step.actor_ref_id,
        inputs: step.inputs,
        outputs: step.outputs,
        input_flow_item_refs: step.input_flow_item_refs,
        output_flow_item_refs: step.output_flow_item_refs,
        sequence_diagram: step.sequence_diagram,
      });

      for (const action of step.actions) {
        workflowActions.push({
          detail_id: action.detail_id,
          function_ref: step.function_id,
          phase_ref: action.phase_ref_id,
          name: action.name,
          description: action.description,
          complexity: action.complexity,
          effort: action.effort,
          domain: 'Workflow',
          owner: action.owner,
          inputs: action.inputs,
          outputs: action.outputs,
          state_transition_ref: action.state_transition_ref,
          acceptance_criteria: action.acceptance_criteria,
        });
      }
    }

    return {
      capability_id: wf.capability_id,
      value_stream_ref_ids: wf.value_stream_ref_ids,
      phase_ref_id: wf.phase_ref_id,
      name: wf.name,
      description: wf.description,
      complexity: wf.complexity,
      effort: wf.effort,
      flow_item_refs: wf.flow_item_refs,
      domain: 'Workflow' as const,
      activity_diagram: wf.activity_diagram,
      inputs: wf.inputs,
      outputs: wf.outputs,
    };
  });

  // ─── Extract L1/L2/L3 from Integrations ─────────────────
  const l1Integrations: L1IntegrationCapability[] = bp.requirements.integrations.map(intg => {
    for (const sys of intg.systems) {
      systems.push({
        function_id: sys.function_id,
        capability_ref: intg.capability_id,
        phase_ref_id: sys.phase_ref_id,
        name: sys.name,
        description: sys.description,
        complexity: sys.complexity,
        effort: sys.effort,
        domain: 'Integration',
        auth: sys.auth,
      });

      for (const spec of sys.specs) {
        specs.push({
          detail_id: spec.detail_id,
          function_ref: sys.function_id,
          phase_ref: spec.phase_ref_id,
          name: spec.name,
          description: spec.description,
          complexity: spec.complexity,
          effort: spec.effort,
          domain: 'Integration',
          action: spec.action,
          url: spec.url,
          input_flow_item_refs: spec.input_flow_item_refs,
          output_flow_item_refs: spec.output_flow_item_refs,
          field_mappings: spec.field_mappings,
          expected_response: spec.expected_response,
          error_handling: spec.error_handling,
          acceptance_criteria: spec.acceptance_criteria || [],
        });
      }
    }

    return {
      capability_id: intg.capability_id,
      value_stream_ref_ids: intg.value_stream_ref_ids,
      phase_ref_id: intg.phase_ref_id,
      name: intg.name,
      description: intg.description,
      complexity: intg.complexity,
      effort: intg.effort,
      flow_item_refs: intg.flow_item_refs,
      domain: 'Integration' as const,
    };
  });

  // ─── Extract L1/L2/L3 from Foundations ──────────────────
  const l1Foundations: L1FoundationCapability[] = bp.requirements.foundations.map(fnd => {
    for (const sub of fnd.subsystems) {
      subsystems.push({
        function_id: sub.function_id,
        capability_ref: fnd.capability_id,
        phase_ref_id: sub.phase_ref_id,
        name: sub.name,
        description: sub.description,
        complexity: sub.complexity,
        effort: sub.effort,
        domain: 'Foundation',
        assets: sub.assets,
      });

      for (const cs of sub.configurations) {
        configurations.push({
          detail_id: cs.detail_id,
          function_ref: sub.function_id,
          phase_ref: cs.phase_ref_id,
          name: cs.name,
          description: cs.description,
          complexity: cs.complexity,
          effort: cs.effort,
          domain: 'Foundation',
          step_name: cs.step_name,
          system: cs.system,
          settings: cs.settings,
          owner: cs.owner,
          acceptance_criteria: cs.acceptance_criteria,
        });
      }
    }

    return {
      capability_id: fnd.capability_id,
      value_stream_ref_ids: fnd.value_stream_ref_ids,
      phase_ref_id: fnd.phase_ref_id,
      name: fnd.name,
      description: fnd.description,
      complexity: fnd.complexity,
      effort: fnd.effort,
      flow_item_refs: fnd.flow_item_refs,
      domain: 'Foundation' as const,
      supports_flow_item_refs: fnd.supports_flow_item_refs,
    };
  });


  // ─── Generate platform system components ────────────────
  const systemComponents: SystemComponent[] = [
    { component_id: 'COMP-001', name: 'API Gateway', type: 'Service', description: 'Node/Express + Prisma + Socket.io hub serving all REST and WebSocket traffic.', port: 11400 },
    { component_id: 'COMP-002', name: 'Admin App', type: 'Application', description: 'Enterprise admin dashboard (Vite + React spoke).', port: 11401 },
    { component_id: 'COMP-003', name: 'Simple App', type: 'Application', description: 'Customer-facing portal (Vite + React spoke).' },
    { component_id: 'COMP-004', name: 'PostgreSQL', type: 'Database', description: 'Primary relational database managed via Prisma ORM.' },
    { component_id: 'COMP-005', name: 'BFF Service', type: 'Service', description: 'Backend-for-Frontend layer providing DTO transformation and JSON Schema introspection.' },
  ];

  // ─── Assemble the project ──────────────────────────────
  return {
    project_id: bp.blueprint_id,
    project_name: bp.solution_name,

    strategy: {
      problem_statement: bp.problem_solution_analysis.problem_statement,
      solution_statement: bp.problem_solution_analysis.solution_statement,
      introduction: bp.problem_solution_analysis.introduction,
      user_groups: bp.user_groups,
      value_streams: bp.value_streams,
      success_measures: [],
      capabilities: {
        experiences: l1Experiences,
        agents: l1Agents,
        workflows: l1Workflows,
        integrations: l1Integrations,
        foundations: l1Foundations,
      },
      functions: {
        use_cases: useCases,
        skills,
        workflow_steps: workflowSteps,
        systems,
        subsystems,
      },
      details: {
        user_stories: userStories,
        agent_tools: agentTools,
        workflow_actions: workflowActions,
        specs,
        configurations: configurations,
      },
    },

    architecture: {
      pages: [],
      business_objects: bp.business_objects,
      flow_items: bp.flow_items,
      state_models: bp.state_models,
      system_components: systemComponents,
    },

    solution_intent: {
      test_cases: testCases,
      phases: bp.phases,
      demos: bp.demos,
      active_phase_id: bp.phases[0]?.phase_id || '',
      phase_capability_map: [],
      phase_history: [],
    },

    metadata: {
      created_date: bp.metadata.created_date,
      status: bp.metadata.status,
      blueprint_owner: bp.metadata.blueprint_owner,
      version: '4.0.0',
      created_by: bp.metadata.created_by,
      last_updated: new Date().toISOString().split('T')[0],
    },
  };
}

// ─── Helpers ─────────────────────────────────────────────────

function migrateTestCase(tc: TestCase, functionRef: string): L3TestCase {
  return {
    test_case_id: tc.test_case_id,
    function_ref: functionRef,
    test_case: tc.test_case,
    expected_result: tc.expected_result,
    actual_result: tc.actual_result,
    status: tc.status,
  };
}
