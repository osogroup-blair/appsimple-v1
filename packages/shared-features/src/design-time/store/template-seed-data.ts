import type { DesignTimeProject } from '../types/design-time-project';

export const emptyTemplateProject: DesignTimeProject = {
  project_id: '<ENTER_PROJECT_ID_HERE>',
  project_name: '<ENTER_PROJECT_NAME_HERE>',
  metadata: {
    created_date: new Date().toISOString().split('T')[0],
    status: 'Draft',
    blueprint_owner: '<ENTER_OWNER_NAME_HERE>',
    version: '1.0.0',
    created_by: '<ENTER_CREATOR_NAME_HERE>',
    last_updated: new Date().toISOString().split('T')[0]
  },
  strategy: {
    problem_statement: '<ENTER_PROBLEM_STATEMENT_HERE>',
    solution_statement: '<ENTER_SOLUTION_STATEMENT_HERE>',
    introduction: '<ENTER_INTRODUCTION_HERE>',
    user_groups: [
      {
        user_group_id: '<ENTER_USER_GROUP_ID_HERE>',
        name: '<ENTER_USER_GROUP_NAME_HERE>',
        description: '<ENTER_USER_GROUP_DESCRIPTION_HERE>',
        objectives: ['<ENTER_OBJECTIVE_1_HERE>', '<ENTER_OBJECTIVE_2_HERE>'],
        challenges: ['<ENTER_CHALLENGE_1_HERE>'],
        benefits: ['<ENTER_BENEFIT_1_HERE>']
      }
    ],
    value_streams: [
      {
        value_stream_id: '<ENTER_VALUE_STREAM_ID_HERE>',
        name: '<ENTER_VALUE_STREAM_NAME_HERE>',
        description: '<ENTER_VALUE_STREAM_DESCRIPTION_HERE>',
        phase_ref_id: [],
        objectives: [],
        triggers: [],
        outcomes: [],
        user_group_refs: [],
        capability_refs: [],
        workflow_refs: [],
        flow_item_refs: []
      }
    ],
    success_measures: [
      {
        measure_id: '<ENTER_MEASURE_ID_HERE>',
        name: '<ENTER_MEASURE_NAME_HERE>',
        target: '<ENTER_TARGET_METRIC_HERE>',
        baseline: '<ENTER_BASELINE_METRIC_HERE>'
      }
    ],
    capabilities: {
      experiences: [
        {
          capability_id: '<ENTER_EXPERIENCE_ID_HERE>',
          domain: 'Experience',
          name: '<ENTER_EXPERIENCE_NAME_HERE>',
          description: '<ENTER_EXPERIENCE_DESCRIPTION_HERE>',
          complexity: 'Medium',
          effort: '5',
          value_stream_ref_ids: ['<ENTER_VALUE_STREAM_ID_HERE>'],
          phase_ref_id: '<ENTER_PHASE_ID_HERE>',
          flow_item_refs: ['<ENTER_FLOW_ITEM_ID_HERE>']
        }
      ],
      agents: [
        {
          capability_id: '<ENTER_AGENT_ID_HERE>',
          domain: 'Agent',
          name: '<ENTER_AGENT_NAME_HERE>',
          description: '<ENTER_AGENT_DESCRIPTION_HERE>',
          complexity: 'High',
          effort: '8',
          value_stream_ref_ids: [],
          phase_ref_id: '',
          flow_item_refs: [],
          autonomy_level: 'Supervised',
          model_preference: 'gpt-4-turbo',
          escalation_rules: ['<ENTER_ESCALATION_RULE_HERE>'],
          workflow_ref_ids: [],
          allowed_flow_item_refs: []
        }
      ],
      workflows: [
        {
          capability_id: '<ENTER_WORKFLOW_CAPABILITY_ID_HERE>',
          domain: 'Workflow',
          name: '<ENTER_WORKFLOW_NAME_HERE>',
          description: '<ENTER_WORKFLOW_DESCRIPTION_HERE>',
          complexity: 'Medium',
          effort: '5',
          value_stream_ref_ids: [],
          phase_ref_id: '',
          flow_item_refs: [],
          activity_diagram: '',
          inputs: [],
          outputs: [],
          steps: [],
          trigger_type: 'Event',
          sla_duration: '2h'
        }
      ],
      integrations: [
        {
          capability_id: '<ENTER_INTEGRATION_ID_HERE>',
          domain: 'Integration',
          name: '<ENTER_INTEGRATION_NAME_HERE>',
          description: '<ENTER_INTEGRATION_DESCRIPTION_HERE>',
          complexity: 'Medium',
          effort: '5',
          value_stream_ref_ids: [],
          phase_ref_id: '',
          flow_item_refs: [],
          type: 'OAuth',
          systems: []
        }
      ]
    },
    functions: {
      use_cases: [
        {
          function_id: '<ENTER_USE_CASE_ID_HERE>',
          capability_ref: '<ENTER_EXPERIENCE_ID_HERE>',
          domain: 'Experience',
          name: '<ENTER_USE_CASE_NAME_HERE>',
          description: '<ENTER_USE_CASE_DESCRIPTION_HERE>',
          phase_ref_id: [],
          complexity: 'Low',
          effort: '1',
          flow_item_refs: [],
          pages: []
        }
      ],
      skills: [
        {
          function_id: '<ENTER_SKILL_ID_HERE>',
          capability_ref: '<ENTER_AGENT_ID_HERE>',
          domain: 'Agent',
          name: '<ENTER_SKILL_NAME_HERE>',
          description: '<ENTER_SKILL_DESCRIPTION_HERE>',
          phase_ref_id: [],
          complexity: 'Low',
          effort: '1',
          allowed_tools: ['<ENTER_TOOL_NAME_HERE>']
        }
      ],
      workflow_steps: [
        {
          function_id: '<ENTER_WORKFLOW_STEP_ID_HERE>',
          capability_ref: '<ENTER_WORKFLOW_CAPABILITY_ID_HERE>',
          domain: 'Workflow',
          name: '<ENTER_WORKFLOW_STEP_NAME_HERE>',
          description: '<ENTER_WORKFLOW_STEP_DESCRIPTION_HERE>',
          phase_ref_id: [],
          complexity: 'Low',
          effort: '1',
          execution_context: 'Background'
        }
      ],
      systems: [
        {
          function_id: '<ENTER_SYSTEM_ID_HERE>',
          capability_ref: '<ENTER_INTEGRATION_ID_HERE>',
          domain: 'Integration',
          name: '<ENTER_SYSTEM_NAME_HERE>',
          description: '<ENTER_SYSTEM_DESCRIPTION_HERE>',
          phase_ref_id: [],
          complexity: 'Low',
          effort: '1',
          system_type: 'External',
          connector_ref: '<ENTER_CONNECTOR_TYPE_HERE>',
          environment_bindings: [
            {
              environment: 'dev',
              base_url: '<ENTER_API_BASE_URL_HERE>'
            }
          ]
        }
      ]
    },
    details: {
      user_stories: [],
      agent_tools: [],
      workflow_actions: [],
      specs: []
    }
  },
  architecture: {
    pages: [
      {
        page_id: '<ENTER_PAGE_ID_HERE>',
        name: '<ENTER_PAGE_NAME_HERE>',
        route_path: '/<ENTER_ROUTE_PATH_HERE>',
        purpose: '<ENTER_PAGE_PURPOSE_HERE>',
        layout_component: 'StandardPage',
        is_public: false,
        required_roles: ['<ENTER_REQUIRED_ROLE_HERE>'],
        data_object_refs: ['<ENTER_BUSINESS_OBJECT_ID_HERE>'],
        linked_user_stories: [{ detail_ref_id: '<ENTER_USER_STORY_ID_HERE>' }],
        flow_item_refs: []
      }
    ],
    business_objects: [
      {
        object_id: '<ENTER_BUSINESS_OBJECT_ID_HERE>',
        name: '<ENTER_BUSINESS_OBJECT_NAME_HERE>',
        description: '<ENTER_BUSINESS_OBJECT_DESCRIPTION_HERE>',
        object_type: 'Master',
        system_of_record: 'CRM',
        primary_user_groups: ['<ENTER_USER_GROUP_ID_HERE>'],
        flow_item_refs: [],
        relationships: [],
        state_model_ref: '',
        is_existing: false,
        is_dto: true,
        attributes: [
          {
            attribute_id: '<ENTER_ATTRIBUTE_ID_HERE>',
            name: '<ENTER_ATTRIBUTE_NAME_HERE>',
            type: 'string',
            required: true,
            description: '<ENTER_ATTRIBUTE_DESCRIPTION_HERE>'
          }
        ]
      }
    ],
    flow_items: [
      {
        flow_item_id: '<ENTER_FLOW_ITEM_ID_HERE>',
        name: '<ENTER_FLOW_ITEM_NAME_HERE>',
        description: '<ENTER_FLOW_ITEM_DESCRIPTION_HERE>',
        flow_item_type: 'Input Package',
        source_type: 'System',
        source_ref: '<ENTER_SOURCE_ID_HERE>',
        destination_type: 'User',
        destination_ref: '<ENTER_USER_GROUP_ID_HERE>',
        business_object_refs: ['<ENTER_BUSINESS_OBJECT_ID_HERE>'],
        schema_summary: ['<ENTER_SCHEMA_FIELD_HERE>'],
        state_model_ref: '',
        lifecycle_role: '<ENTER_LIFECYCLE_ROLE_HERE>'
      }
    ],
    state_models: [
      {
        state_model_id: '<ENTER_STATE_MODEL_ID_HERE>',
        name: '<ENTER_STATE_MODEL_NAME_HERE>',
        description: '<ENTER_STATE_MODEL_DESCRIPTION_HERE>',
        applies_to_type: 'Business Object',
        applies_to_ref: '<ENTER_BUSINESS_OBJECT_ID_HERE>',
        states: [
          { state_id: '<ENTER_STATE_ID_HERE>', name: '<ENTER_STATE_NAME_HERE>', type: 'Open' }
        ],
        transitions: [
          { transition_id: '<ENTER_TRANSITION_ID_HERE>', from_state_ref: '<ENTER_FROM_STATE_ID_HERE>', to_state_ref: '<ENTER_TO_STATE_ID_HERE>', trigger: '<ENTER_TRIGGER_HERE>', action_ref: '' }
        ]
      }
    ],
    system_components: [
      {
        component_id: '<ENTER_COMPONENT_ID_HERE>',
        name: '<ENTER_COMPONENT_NAME_HERE>',
        type: 'Application',
        description: '<ENTER_COMPONENT_DESCRIPTION_HERE>'
      }
    ]
  },
  solution_intent: {
    phases: [
      {
        phase_id: '<ENTER_PHASE_ID_HERE>',
        name: '<ENTER_PHASE_NAME_HERE>',
        summary: '<ENTER_PHASE_DESCRIPTION_HERE>',
        goals: [],
        objectives: [],
        demo_refs: [],
        capability_refs: [],
        flow_item_refs: [],
        dependency_refs: [],
        completion_status: 'Planned'
      }
    ],
    demos: [
      {
        demo_id: '<ENTER_DEMO_ID_HERE>',
        name: '<ENTER_DEMO_NAME_HERE>',
        summary: '<ENTER_DEMO_DESCRIPTION_HERE>',
        user_journey: [],
        goals: [],
        objectives: [],
        value_stream_refs: [],
        flow_item_refs: [],
        state_transition_refs: [],
        experiences: [],
        workflows: [],
        integrations: []
      }
    ],
    active_phase_id: '<ENTER_PHASE_ID_HERE>',
    phase_capability_map: [],
    execution_units: [],
    phase_corrections: [],
    runtime_issues: [],
    test_cases: [
      {
        test_case_id: '<ENTER_TEST_ID_HERE>',
        function_ref: '<ENTER_USE_CASE_ID_HERE>',
        test_case: '<ENTER_TEST_NAME_HERE>',
        expected_result: '<ENTER_EXPECTED_RESULT_HERE>',
        actual_result: '',
        status: 'Not Tested'
      }
    ],
    phase_history: []
  }
};
