import type { DesignTimeProject } from '../types/design-time-project';

const capExp1 = 'EXP-DASH';
const capExp2 = 'EXP-ACCTS';
const capExpLeads = 'EXP-LEADS';

const funcUc1 = 'UC-PIPELINE';
const funcUc2 = 'UC-DEAL-MGT';
const funcUc3 = 'UC-ACCT-MGT';
const funcUc4 = 'UC-CONTACT-MGT';
const funcUcLeadMgt = 'UC-LEAD-MGT';
const funcUcLeadConv = 'UC-LEAD-CONVERT';
const funcUc5 = 'UC-TEAM-PERF';
const funcUc6 = 'UC-SYSTEM-CONFIG';

const detUs1 = 'US-VIEW-PIPE';
const detUs2 = 'US-ADD-DEAL';
const detUs3 = 'US-VIEW-ACCT';
const detUs4 = 'US-ADD-CONTACT';
const detUsLeadView = 'US-VIEW-LEADS';
const detUsLeadQual = 'US-QUALIFY-LEAD';
const detUsLeadConv = 'US-CONVERT-LEAD';
const detUsMkt = 'US-CAPTURE-LEAD';
const detUsAdm = 'US-CONFIG-INTEGRATIONS';
const detUsMgr = 'US-VIEW-PERF';

// Workflows
const capWf1 = 'CAP-WF-DEAL';
const capWf2 = 'CAP-WF-LEAD';
const funcWf1 = 'FUNC-WF-DEAL-WON';
const funcWf2 = 'FUNC-WF-LEAD-ASSIGN';
const actWf1 = 'ACT-GEN-CONTRACT';
const actWf2 = 'ACT-NOTIFY-SLACK';
const actWf3 = 'ACT-EVAL-TERRITORY';

// New Workflow Steps
const funcWfDealEval = 'FUNC-WF-DEAL-EVAL';
const funcWfHandoff = 'FUNC-WF-HANDOFF';
const funcWfLeadEnrich = 'FUNC-WF-LEAD-ENRICH';
const funcWfLeadEval = 'FUNC-WF-LEAD-EVAL';
const funcWfLeadNotify = 'FUNC-WF-LEAD-NOTIFY';

// New Workflow Actions
const actCheckStage = 'ACT-CHECK-STAGE';
const actCreateTask = 'ACT-CREATE-TASK';
const actCallZoominfo = 'ACT-CALL-ZOOMINFO';
const actAssignRep = 'ACT-ASSIGN-REP';
const actSendWelcome = 'ACT-SEND-WELCOME';
// Integrations
const capInt1 = 'CAP-INT-EMAIL';
const capInt2 = 'CAP-INT-BILLING';
const capInt3 = 'CAP-INT-DOCUSIGN';
const funcInt1 = 'FUNC-INT-GMAIL';
const funcInt2 = 'FUNC-INT-STRIPE';
const funcInt3 = 'FUNC-INT-DSIGN';
const endp1 = 'ENDP-GMAIL-WEBHOOK';
const endp2 = 'ENDP-STRIPE-INV';
const endp3 = 'ENDP-DSIGN-REQ';



export const crmDemoProject: DesignTimeProject = {
  project_id: 'BLUE-CRM-01',
  project_name: 'Simple CRM',
  strategy: {
    introduction: 'A lightweight CRM designed for small sales teams.',
    problem_statement: 'Sales teams are losing track of deals due to disjointed tools.',
    solution_statement: 'A unified CRM that brings companies, contacts, and deals into a single hub.',
    user_groups: [
      { user_group_id: 'UG-SALES-REP', name: 'Sales Representative', description: 'Manages individual pipeline and contacts.', objectives: ['Close deals', 'Track activity'], challenges: ['Data entry overhead'], benefits: ['Streamlined workflow'] },
      { user_group_id: 'UG-SALES-MGR', name: 'Sales Manager', description: 'Oversees team performance.', objectives: ['Monitor pipeline velocity'], challenges: ['Lack of visibility'], benefits: ['Real-time reporting'] },
      { user_group_id: 'UG-ADMIN', name: 'System Administrator', description: 'Manages platform configurations, integrations, and user roles.', objectives: ['Maintain system uptime', 'Manage security'], challenges: ['Complex configurations'], benefits: ['Centralized control'] },
      { user_group_id: 'UG-MARKETING', name: 'Marketing Team', description: 'Manages inbound lead forms and routing.', objectives: ['Increase lead volume', 'Improve lead quality'], challenges: ['Lead attribution'], benefits: ['Seamless handoff to sales'] }
    ],
    value_streams: [],
    success_measures: [
      { measure_id: 'MSR-VELOCITY', name: 'Deal Velocity', measurement: 'Average time from Prospecting to Closed Won', baseline: '45 days', target: '35 days' },
      { measure_id: 'MSR-OVERHEAD', name: 'Data Entry Overhead', measurement: 'Time spent manually logging contacts per week', baseline: '10 hrs', target: '5 hrs' },
      { measure_id: 'MSR-VISIBILITY', name: 'Pipeline Visibility', measurement: 'Percentage of active deals with up-to-date status', baseline: '60%', target: '95%' },
      { measure_id: 'MSR-LEAD-VOL', name: 'Inbound Lead Volume', measurement: 'Number of inbound leads captured per month', baseline: '50/month', target: '150/month' },
      { measure_id: 'MSR-SYS-UPTIME', name: 'Integration Uptime', measurement: 'Uptime of external system integrations', baseline: '99.0%', target: '99.9%' }
    ],
    capabilities: {
      experiences: [
        { capability_id: capExp1, domain: 'Experience', name: 'CRM Dashboard', description: 'Central hub for pipeline visualization and quick actions.', complexity: 'Medium', effort: '8' },
        { capability_id: capExpLeads, domain: 'Experience', name: 'Lead Management', description: 'Capture, track, and qualify inbound leads.', complexity: 'Medium', effort: '8' },
        { capability_id: capExp2, domain: 'Experience', name: 'Accounts Hub', description: 'Management interface for companies and their associated contacts.', complexity: 'High', effort: '13' },
        { capability_id: 'EXP-ADMIN', domain: 'Experience', name: 'Admin Settings', description: 'Management interface for system configuration.', complexity: 'Medium', effort: '5' }
      ],
      agents: [
        { capability_id: 'AGT-SCORER', domain: 'Agent', name: 'Lead Scorer Agent', description: 'Automatically evaluates deal probability based on historical data.', complexity: 'Medium', effort: '5', autonomy_level: 'Supervised', model_preference: 'gpt-4-turbo', escalation_rules: ['Handoff if confidence < 70%'], workflow_ref_ids: [], allowed_flow_item_refs: [] }
      ],
      workflows: [
        { capability_id: capWf1, domain: 'Workflow', name: 'Deal Stage Automation', description: 'Triggered actions when a deal moves stages.', complexity: 'Medium', effort: '8', activity_diagram: '', inputs: [], outputs: [], steps: [], trigger_type: 'Event', sla_duration: '2h' },
        { capability_id: capWf2, domain: 'Workflow', name: 'Lead Routing', description: 'Automatically routes leads based on territory.', complexity: 'Low', effort: '5', activity_diagram: '', inputs: [], outputs: [], steps: [] }
      ],
      integrations: [
        { capability_id: capInt1, domain: 'Integration', name: 'Email Sync', description: 'Syncs emails from Gmail.', complexity: 'High', effort: '13', type: 'OAuth', systems: [] },
        { capability_id: capInt2, domain: 'Integration', name: 'Billing Gateway', description: 'Stripe payments sync.', complexity: 'Medium', effort: '8', type: 'API Key', systems: [] },
        { capability_id: capInt3, domain: 'Integration', name: 'DocuSign Integration', description: 'Sends contracts for e-signature.', complexity: 'Medium', effort: '8', type: 'OAuth', systems: [] }
      ]
    },
    functions: {
      use_cases: [
        { 
          function_id: funcUc1, capability_ref: capExp1, domain: 'Experience', name: 'View Active Pipeline', description: 'Visualize deals grouped by stage in a Kanban board.',
          flow_item_refs: [],
          pages: [
            {
              page_id: 'PAGE-DASH', name: 'CRM Dashboard', route_path: '/crm-dashboard', purpose: 'Central hub for pipeline visualization', layout_component: 'DashboardPage', is_public: false, required_roles: ['UG-SALES-REP', 'UG-SALES-MGR'], data_object_refs: [], linked_user_stories: [{ detail_ref_id: detUs1 }], flow_item_refs: []
            }
          ]
        },
        { function_id: funcUc2, capability_ref: capExp1, domain: 'Experience', name: 'Manage Deals', description: 'Create, update, and close deals directly from the dashboard.', flow_item_refs: [], pages: [
          {
            page_id: 'PAGE-DEAL-DETAIL', name: 'Deal Details', route_path: '/deal-detail', purpose: 'Manage individual deal information and pipeline stage', layout_component: 'FormPage', is_public: false, required_roles: ['UG-SALES-REP', 'UG-SALES-MGR'], data_object_refs: [], linked_user_stories: [{ detail_ref_id: detUs2 }], flow_item_refs: []
          }
        ] },
        { 
          function_id: funcUc3, capability_ref: capExp2, domain: 'Experience', name: 'Manage Accounts', description: 'View and manage company accounts.',
          flow_item_refs: [],
          pages: [
            {
              page_id: 'PAGE-ACCTS', name: 'Accounts Hub', route_path: '/accounts-hub', purpose: 'Management interface for companies', layout_component: 'StandardPage', is_public: false, required_roles: ['UG-SALES-REP', 'UG-SALES-MGR', 'UG-MARKETING'], data_object_refs: [], linked_user_stories: [{ detail_ref_id: detUs3 }], flow_item_refs: []
            }
          ]
        },
        { function_id: funcUc4, capability_ref: capExp2, domain: 'Experience', name: 'Manage Contacts', description: 'View and manage contacts within accounts.', flow_item_refs: [], pages: [
          {
            page_id: 'PAGE-CONTACT-DETAIL', name: 'Contact Details', route_path: '/contact-detail', purpose: 'Manage individual contact information', layout_component: 'FormPage', is_public: false, required_roles: ['UG-SALES-REP', 'UG-SALES-MGR', 'UG-MARKETING'], data_object_refs: [], linked_user_stories: [{ detail_ref_id: detUs4 }], flow_item_refs: []
          }
        ] },
        { 
          function_id: funcUcLeadMgt, capability_ref: capExpLeads, domain: 'Experience', name: 'Manage Leads', description: 'View and qualify inbound leads.',
          flow_item_refs: ['FI-LEAD-FORM'],
          pages: [
            { page_id: 'PAGE-LEADS', name: 'Lead Hub', route_path: '/leads', purpose: 'List and filter inbound leads', layout_component: 'StandardPage', is_public: false, required_roles: ['UG-SALES-REP', 'UG-MARKETING'], data_object_refs: [], linked_user_stories: [{ detail_ref_id: detUsLeadView }], flow_item_refs: [] },
            { page_id: 'PAGE-LEAD-DETAIL', name: 'Lead Details', route_path: '/lead-detail', purpose: 'Qualify and enrich lead information', layout_component: 'FormPage', is_public: false, required_roles: ['UG-SALES-REP', 'UG-MARKETING'], data_object_refs: [], linked_user_stories: [{ detail_ref_id: detUsLeadQual }], flow_item_refs: ['FI-LEAD-FORM'] }
          ]
        },
        { 
          function_id: funcUcLeadConv, capability_ref: capExpLeads, domain: 'Experience', name: 'Convert Leads', description: 'Convert qualified leads into Accounts, Contacts, and Deals.',
          flow_item_refs: [], pages: [], user_stories: []
        },
        { function_id: funcUc5, capability_ref: capExp1, domain: 'Experience', name: 'View Team Performance', description: 'Visualize team performance and pipeline velocity metrics across all sales representatives.', flow_item_refs: [], pages: [], user_stories: [
          { detail_id: detUsMgr, phase_ref: 'PH-MVP', function_ref: funcUc5, domain: 'Experience', name: 'Team Performance Dashboard', description: 'As a Sales Manager, I want to view a team performance dashboard so I can monitor pipeline velocity and coach my reps.', status: 'Planned', acceptance_criteria: [] }
        ] },
        { function_id: funcUc6, capability_ref: 'EXP-ADMIN', domain: 'Experience', name: 'Manage System Settings', description: 'Configure platform integrations, security rules, and user access.', flow_item_refs: [], pages: [
          { page_id: 'PAGE-SETTINGS', name: 'Admin Settings', route_path: '/admin/settings', purpose: 'Manage CRM configurations and integrations', layout_component: 'StandardPage', is_public: false, required_roles: ['UG-ADMIN'], data_object_refs: [], linked_user_stories: [{ detail_ref_id: detUsAdm }], flow_item_refs: [] }
        ] }
      ],
      skills: [],
      workflow_steps: [
        // Deal Stage Automation (CAP-WF-DEAL)
        { 
          function_id: funcWfDealEval, capability_ref: capWf1, domain: 'Workflow', name: 'Evaluate Stage Change', description: 'Checks if deal moved to a terminal state.', execution_context: 'Background',
          actions: [ { detail_id: actCheckStage, phase_ref: 'PH-MVP', function_ref: funcWfDealEval, domain: 'Workflow', name: 'Evaluate new deal stage', description: 'Checks against State Model.', type: 'Action' } ]
        },
        { 
          function_id: funcWf1, capability_ref: capWf1, domain: 'Workflow', name: 'Closed-Won Processing', description: 'Executes actions when a deal is closed won.', execution_context: 'Background',
          actions: [ 
            { detail_id: actWf1, phase_ref: 'PH-MVP', function_ref: funcWf1, domain: 'Workflow', name: 'Generate Contract PDF', description: 'Generates a PDF.', type: 'Action' },
            { detail_id: actWf2, phase_ref: 'PH-MVP', function_ref: funcWf1, domain: 'Workflow', name: 'Send Slack Celebration', description: 'Pings the #sales channel.', type: 'Action' }
          ]
        },
        { 
          function_id: funcWfHandoff, capability_ref: capWf1, domain: 'Workflow', name: 'Customer Success Handoff', description: 'Triggers onboarding for the won account.', execution_context: 'Background',
          actions: [ { detail_id: actCreateTask, phase_ref: 'PH-MVP', function_ref: funcWfHandoff, domain: 'Workflow', name: 'Create Kickoff Task', description: 'Creates a task for CS team.', type: 'Action' } ]
        },

        // Lead Routing (CAP-WF-LEAD)
        { 
          function_id: funcWfLeadEnrich, capability_ref: capWf2, domain: 'Workflow', name: 'Data Enrichment', description: 'Fetches company details before routing.', execution_context: 'Background',
          actions: [ { detail_id: actCallZoominfo, phase_ref: 'PH-MVP', function_ref: funcWfLeadEnrich, domain: 'Workflow', name: 'Fetch ZoomInfo Data', description: 'API call to enrich lead.', type: 'Action' } ]
        },
        { 
          function_id: funcWfLeadEval, capability_ref: capWf2, domain: 'Workflow', name: 'Territory Evaluation', description: 'Determines routing logic by territory.', execution_context: 'Background',
          actions: [ { detail_id: actWf3, phase_ref: 'PH-MVP', function_ref: funcWfLeadEval, domain: 'Workflow', name: 'Evaluate Lead Territory', description: 'Checks postal code.', type: 'Action' } ]
        },
        { 
          function_id: funcWf2, capability_ref: capWf2, domain: 'Workflow', name: 'Round Robin Assignment', description: 'Assigns lead to next available rep.', execution_context: 'Background',
          actions: [ { detail_id: actAssignRep, phase_ref: 'PH-MVP', function_ref: funcWf2, domain: 'Workflow', name: 'Assign to Sales Rep', description: 'Assigns the user role.', type: 'Action' } ]
        },
        { 
          function_id: funcWfLeadNotify, capability_ref: capWf2, domain: 'Workflow', name: 'Welcome Sequence', description: 'Triggers initial outreach email.', execution_context: 'Background',
          actions: [ { detail_id: actSendWelcome, phase_ref: 'PH-MVP', function_ref: funcWfLeadNotify, domain: 'Workflow', name: 'Send Outreach Email', description: 'Uses email integration.', type: 'Action' } ]
        }
      ],
      systems: [
        { function_id: funcInt1, capability_ref: capInt1, domain: 'Integration', name: 'Google Workspace Sync', description: 'Connects to Gmail API.', system_type: 'External', connector_ref: 'gmail', environment_bindings: [{ environment: 'dev', base_url: 'https://gmail.googleapis.com' }] },
        { function_id: funcInt2, capability_ref: capInt2, domain: 'Integration', name: 'Stripe Payments', description: 'Connects to Stripe API.', system_type: 'External', connector_ref: 'stripe', environment_bindings: [{ environment: 'dev', base_url: 'https://api.stripe.com/v1' }] },
        { function_id: funcInt3, capability_ref: capInt3, domain: 'Integration', name: 'DocuSign Connect', description: 'Connects to DocuSign API.', system_type: 'External', connector_ref: 'docusign', environment_bindings: [{ environment: 'dev', base_url: 'https://demo.docusign.net/restapi' }] }
      ]
    }
  },
  architecture: {
    pages: [
      { page_id: 'PAGE-DASH', name: 'CRM Dashboard', route_path: '/crm-dashboard', purpose: 'Central hub for pipeline visualization', layout_component: 'DashboardPage', is_public: false, required_roles: ['UG-SALES-REP', 'UG-SALES-MGR'], data_object_refs: [], linked_user_stories: [{ detail_ref_id: detUs1 }], flow_item_refs: [] },
      { page_id: 'PAGE-LEADS', name: 'Lead Hub', route_path: '/leads', purpose: 'List and filter inbound leads', layout_component: 'StandardPage', is_public: false, required_roles: ['UG-SALES-REP', 'UG-MARKETING'], data_object_refs: [], linked_user_stories: [{ detail_ref_id: detUsLeadView }], flow_item_refs: [] },
      { page_id: 'PAGE-LEAD-DETAIL', name: 'Lead Details', route_path: '/lead-detail', purpose: 'Qualify and enrich lead information', layout_component: 'FormPage', is_public: false, required_roles: ['UG-SALES-REP', 'UG-MARKETING'], data_object_refs: [], linked_user_stories: [{ detail_ref_id: detUsLeadQual }], flow_item_refs: ['FI-LEAD-FORM'] },
      { page_id: 'PAGE-ACCTS', name: 'Accounts Hub', route_path: '/accounts-hub', purpose: 'Management interface for companies', layout_component: 'StandardPage', is_public: false, required_roles: ['UG-SALES-REP', 'UG-SALES-MGR', 'UG-MARKETING'], data_object_refs: [], linked_user_stories: [{ detail_ref_id: detUs3 }], flow_item_refs: [] },
      { page_id: 'PAGE-DEAL-DETAIL', name: 'Deal Details', route_path: '/deal-detail', purpose: 'Manage individual deal information and pipeline stage', layout_component: 'FormPage', is_public: false, required_roles: ['UG-SALES-REP', 'UG-SALES-MGR'], data_object_refs: [], linked_user_stories: [{ detail_ref_id: detUs2 }], flow_item_refs: [] },
      { page_id: 'PAGE-CONTACT-DETAIL', name: 'Contact Details', route_path: '/contact-detail', purpose: 'Manage individual contact information', layout_component: 'FormPage', is_public: false, required_roles: ['UG-SALES-REP', 'UG-SALES-MGR', 'UG-MARKETING'], data_object_refs: [], linked_user_stories: [{ detail_ref_id: detUs4 }], flow_item_refs: [] },
      { page_id: 'PAGE-SETTINGS', name: 'Admin Settings', route_path: '/admin/settings', purpose: 'Manage CRM configurations and integrations', layout_component: 'StandardPage', is_public: false, required_roles: ['UG-ADMIN'], data_object_refs: [], linked_user_stories: [{ detail_ref_id: detUsAdm }], flow_item_refs: [] }
    ],
    business_objects: [
      { object_id: 'OBJ-LEAD', name: 'Lead', description: 'An unqualified prospect or inquiry.', object_type: 'Transactional', system_of_record: 'CRM', primary_user_groups: ['UG-SALES-REP', 'UG-MARKETING'], flow_item_refs: ['FI-LEAD-FORM'], relationships: [], state_model_ref: 'SM-LEAD', is_existing: false, is_dto: true, attributes: [
        { attribute_id: 'ATTR-LEAD-1', name: 'firstName', type: 'string', required: true, description: 'Given name of the lead.' },
        { attribute_id: 'ATTR-LEAD-2', name: 'lastName', type: 'string', required: true, description: 'Family name of the lead.' },
        { attribute_id: 'ATTR-LEAD-3', name: 'email', type: 'string', required: true, description: 'Email address.' },
        { attribute_id: 'ATTR-LEAD-4', name: 'companyName', type: 'string', required: false, description: 'Name of their company.' },
        { attribute_id: 'ATTR-LEAD-5', name: 'status', type: 'string', required: true, description: 'Current qualification status.' }
      ]},
      { object_id: 'OBJ-COMPANY', name: 'Company', description: 'A prospective or active client organization.', object_type: 'Master', system_of_record: 'CRM', primary_user_groups: ['UG-SALES-REP', 'UG-MARKETING', 'UG-ADMIN'], flow_item_refs: [], relationships: [], state_model_ref: '', is_existing: false, is_dto: true, attributes: [
        { attribute_id: 'ATTR-COMP-1', name: 'name', type: 'string', required: true, description: 'The official name of the company.' },
        { attribute_id: 'ATTR-COMP-2', name: 'industry', type: 'string', required: false, description: 'The primary industry sector.' },
        { attribute_id: 'ATTR-COMP-3', name: 'annualRevenue', type: 'number', required: false, description: 'Estimated annual revenue.' },
        { attribute_id: 'ATTR-COMP-4', name: 'website', type: 'string', required: false, description: 'Company website URL.' }
      ]},
      { object_id: 'OBJ-CONTACT', name: 'Contact', description: 'An individual associated with a company.', object_type: 'Master', system_of_record: 'CRM', primary_user_groups: ['UG-SALES-REP', 'UG-MARKETING', 'UG-ADMIN'], flow_item_refs: [], relationships: [], state_model_ref: '', is_existing: false, is_dto: true, attributes: [
        { attribute_id: 'ATTR-CONT-1', name: 'firstName', type: 'string', required: true, description: 'Given name of the contact.' },
        { attribute_id: 'ATTR-CONT-2', name: 'lastName', type: 'string', required: true, description: 'Family name of the contact.' },
        { attribute_id: 'ATTR-CONT-3', name: 'email', type: 'string', required: true, description: 'Primary email address.' },
        { attribute_id: 'ATTR-CONT-4', name: 'phone', type: 'string', required: false, description: 'Primary phone number.' },
        { attribute_id: 'ATTR-CONT-5', name: 'companyId', type: 'string', required: true, description: 'Reference to the parent Company.' }
      ]},
      { object_id: 'OBJ-DEAL', name: 'Deal', description: 'A potential revenue opportunity.', object_type: 'Transactional', system_of_record: 'CRM', primary_user_groups: ['UG-SALES-REP', 'UG-SALES-MGR', 'UG-ADMIN'], state_model_ref: 'SM-DEAL', flow_item_refs: [], relationships: [], is_existing: false, is_dto: true, attributes: [
        { attribute_id: 'ATTR-DEAL-1', name: 'title', type: 'string', required: true, description: 'Short descriptive title of the deal.' },
        { attribute_id: 'ATTR-DEAL-2', name: 'amount', type: 'number', required: true, description: 'Estimated monetary value.' },
        { attribute_id: 'ATTR-DEAL-3', name: 'stage', type: 'string', required: true, description: 'Current pipeline stage.' },
        { attribute_id: 'ATTR-DEAL-4', name: 'closeDate', type: 'date', required: false, description: 'Expected close date.' }
      ]}
    ],
    flow_items: [
      {
        flow_item_id: 'FI-LEAD-FORM',
        name: 'Inbound Lead Form',
        description: 'Data captured from the website contact form.',
        flow_item_type: 'Input Package',
        source_type: 'System',
        source_ref: 'SYS-WEB',
        destination_type: 'User',
        destination_ref: 'UG-MARKETING',
        business_object_refs: ['OBJ-LEAD'],
        schema_summary: ['firstName', 'lastName', 'email', 'companyName'],
        state_model_ref: '',
        lifecycle_role: 'Initiates a new Lead record'
      }
    ],
    state_models: [
      {
        state_model_id: 'SM-LEAD',
        name: 'Lead Qualification States',
        description: 'The lifecycle of an inbound lead prior to conversion.',
        applies_to_type: 'Business Object',
        applies_to_ref: 'OBJ-LEAD',
        states: [
          { state_id: 'ST-LEAD-NEW', name: 'New', type: 'Open' },
          { state_id: 'ST-LEAD-CONTACTED', name: 'Contacted', type: 'Open' },
          { state_id: 'ST-LEAD-QUALIFIED', name: 'Qualified', type: 'Open' },
          { state_id: 'ST-LEAD-CONVERTED', name: 'Converted', type: 'Terminal' },
          { state_id: 'ST-LEAD-DISQUAL', name: 'Disqualified', type: 'Terminal' }
        ],
        transitions: [
          { transition_id: 'TR-L1', from_state_ref: 'ST-LEAD-NEW', to_state_ref: 'ST-LEAD-CONTACTED' },
          { transition_id: 'TR-L2', from_state_ref: 'ST-LEAD-CONTACTED', to_state_ref: 'ST-LEAD-QUALIFIED' },
          { transition_id: 'TR-L3', from_state_ref: 'ST-LEAD-QUALIFIED', to_state_ref: 'ST-LEAD-CONVERTED' },
          { transition_id: 'TR-L4', from_state_ref: 'ST-LEAD-NEW', to_state_ref: 'ST-LEAD-DISQUAL' },
          { transition_id: 'TR-L5', from_state_ref: 'ST-LEAD-CONTACTED', to_state_ref: 'ST-LEAD-DISQUAL' }
        ]
      },
      {
        state_model_id: 'SM-DEAL',
        name: 'Deal Pipeline Stages',
        description: 'The lifecycle of a Deal from prospect to closure.',
        applies_to_type: 'Business Object',
        applies_to_ref: 'OBJ-DEAL',
        states: [
          { state_id: 'ST-PROSP', name: 'Prospecting', type: 'Open' },
          { state_id: 'ST-QUAL', name: 'Qualification', type: 'Open' },
          { state_id: 'ST-PROP', name: 'Proposal', type: 'Open' },
          { state_id: 'ST-WON', name: 'Closed Won', type: 'Terminal' },
          { state_id: 'ST-LOST', name: 'Closed Lost', type: 'Terminal' }
        ],
        transitions: [
          { transition_id: 'TR-1', from_state_ref: 'ST-PROSP', to_state_ref: 'ST-QUAL' },
          { transition_id: 'TR-2', from_state_ref: 'ST-QUAL', to_state_ref: 'ST-PROP' },
          { transition_id: 'TR-3', from_state_ref: 'ST-PROP', to_state_ref: 'ST-WON' },
          { transition_id: 'TR-4', from_state_ref: 'ST-PROP', to_state_ref: 'ST-LOST' }
        ]
      }
    ],
    system_components: [
      {
        component_id: 'COMP-CRM-WEB',
        name: 'CRM Web Application',
        type: 'Application',
        description: 'The primary frontend interface for sales representatives.'
      },
      {
        component_id: 'COMP-CRM-DB',
        name: 'CRM Primary Database',
        type: 'Database',
        description: 'PostgreSQL database storing core CRM data.'
      }
    ]
  },
  solution_intent: {
    details: {
      user_stories: [
        { detail_id: detUsMkt, phase_ref: 'PH-MVP', function_ref: funcUcLeadMgt, domain: 'Experience', name: 'Capture Inbound Lead', description: 'As a Marketing Rep, I want to capture inbound lead forms so they can be qualified before routing to Sales.', status: 'Planned', acceptance_criteria: [] },
        { detail_id: detUsLeadView, phase_ref: 'PH-MVP', function_ref: funcUcLeadMgt, domain: 'Experience', name: 'View Lead Queue', description: 'As a Sales Rep, I want to view my assigned leads so I know who to contact.', status: 'Planned', acceptance_criteria: [
          { ac_id: 'AC-L1', given: 'I navigate to the Lead Hub', when: 'the page loads', then: 'I see a list of leads assigned to me', test_type: 'UI', validation_method: 'Automation', owner: 'QA', status: 'Not Tested' }
        ]},
        { detail_id: detUsLeadQual, phase_ref: 'PH-MVP', function_ref: funcUcLeadMgt, domain: 'Experience', name: 'Qualify Lead', description: 'As a Sales Rep, I want to update lead status from New to Contacted and Qualified.', status: 'Planned', acceptance_criteria: [
          { ac_id: 'AC-L2', given: 'I am viewing a Lead', when: 'I change the status to Contacted', then: 'the record is updated and timestamped', test_type: 'Integration', validation_method: 'Automation', owner: 'QA', status: 'Not Tested' }
        ]},
        { detail_id: detUsLeadConv, phase_ref: 'PH-MVP', function_ref: funcUcLeadConv, domain: 'Experience', name: 'Convert Lead', description: 'As a Sales Rep, I want to convert a qualified Lead into a Company, Contact, and Deal.', status: 'Planned', acceptance_criteria: [
          { ac_id: 'AC-L3', given: 'I click Convert on a Qualified Lead', when: 'I confirm the conversion', then: 'a new Company, Contact, and Deal are created in the database', test_type: 'E2E', validation_method: 'Automation', owner: 'QA', status: 'Not Tested' },
          { ac_id: 'AC-L4', given: 'I click Convert', when: 'the conversion is successful', then: 'the original Lead state is set to Converted', test_type: 'Integration', validation_method: 'Automation', owner: 'QA', status: 'Not Tested' }
        ]},
        { detail_id: detUsAdm, phase_ref: 'PH-MVP', function_ref: funcUc6, domain: 'Experience', name: 'Configure Integrations', description: 'As a System Admin, I want to configure the Stripe and DocuSign integration credentials.', status: 'Planned', acceptance_criteria: [] },
        { detail_id: detUs1, phase_ref: 'PH-MVP', function_ref: funcUc1, domain: 'Experience', name: 'Kanban Pipeline Rendering', description: 'As a Sales Rep, I want to see my deals in a Kanban board so I can quickly assess my pipeline.', status: 'Planned', acceptance_criteria: [
          { ac_id: 'AC-1', given: 'I am on the dashboard', when: 'the pipeline loads', then: 'I see columns for each deal stage', test_type: 'UI', validation_method: 'Automation', owner: 'QA', status: 'Not Tested' },
          { ac_id: 'AC-2', given: 'I see a deal card', when: 'I drag it to a new column', then: 'the deal stage updates in the database', test_type: 'Integration', validation_method: 'Automation', owner: 'QA', status: 'Not Tested' }
        ]},
        { detail_id: detUs2, phase_ref: 'PH-MVP', function_ref: funcUc2, domain: 'Experience', name: 'Create New Deal', description: 'As a Sales Rep, I want to add a new deal quickly.', status: 'In Progress', acceptance_criteria: [
          { ac_id: 'AC-3', given: 'I click "New Deal"', when: 'I fill out the form and submit', then: 'the deal is added to the Prospecting stage', test_type: 'E2E', validation_method: 'Automation', owner: 'QA', status: 'Not Tested' }
        ]},
        { detail_id: detUs3, phase_ref: 'PH-MVP', function_ref: funcUc3, domain: 'Experience', name: 'View Accounts List', description: 'As a Sales Rep, I want to view a list of all company accounts.', status: 'Planned', acceptance_criteria: [
          { ac_id: 'AC-4', given: 'I am on the Accounts Hub', when: 'the page loads', then: 'I see a paginated list of all companies', test_type: 'UI', validation_method: 'Automation', owner: 'QA', status: 'Not Tested' },
          { ac_id: 'AC-5', given: 'I view the company list', when: 'I click on a company row', then: 'I am taken to the company detail view', test_type: 'UI', validation_method: 'Manual', owner: 'QA', status: 'Not Tested' }
        ] },
        { detail_id: detUs4, phase_ref: 'PH-MVP', function_ref: funcUc4, domain: 'Experience', name: 'Add Contact', description: 'As a Sales Rep, I want to add a contact to an account.', status: 'Planned', flow_item_refs: ['FI-LEAD-FORM'], acceptance_criteria: [
          { ac_id: 'AC-6', given: 'I click "New Contact"', when: 'I submit valid contact details', then: 'the contact is saved and linked to the account', test_type: 'E2E', validation_method: 'Automation', owner: 'QA', status: 'Not Tested' },
          { ac_id: 'AC-7', given: 'I submit a contact without an email', when: 'I click save', then: 'I see a validation error', test_type: 'Unit', validation_method: 'Automation', owner: 'Engineer', status: 'Not Tested' }
        ] }
      ],
      agent_tools: [],
      workflow_actions: [],
      specs: [
        { detail_id: endp1, function_ref: funcInt1, domain: 'Integration', phase_ref: 'PH-MVP', name: 'Gmail Push Webhook', description: 'Listens for emails.', complexity: 'High', effort: '8', acceptance_criteria: [], type: 'Spec', action: 'POST', url: '/api/webhooks/gmail', input_flow_item_refs: [], output_flow_item_refs: [], specs: [] },
        { detail_id: endp2, function_ref: funcInt2, domain: 'Integration', phase_ref: 'PH-MVP', name: 'Create Invoice', description: 'Creates invoice in Stripe.', complexity: 'Medium', effort: '5', acceptance_criteria: [], type: 'Spec', action: 'POST', url: '/api/stripe/invoice', input_flow_item_refs: [], output_flow_item_refs: [], specs: [] },
        { detail_id: endp3, function_ref: funcInt3, domain: 'Integration', phase_ref: 'PH-MVP', name: 'Request E-Signature', description: 'Sends contract to DocuSign.', complexity: 'Medium', effort: '5', acceptance_criteria: [], type: 'Spec', action: 'POST', url: '/api/docusign/request', input_flow_item_refs: [], output_flow_item_refs: [], specs: [] }
      ]
    },
    test_cases: [],
    phases: [
      { phase_id: 'PH-MVP', name: 'Phase 1: Minimum Viable Product', description: 'Core CRM functionality for pipeline tracking and account management.', start_date: '2026-05-01', end_date: '2026-06-30', status: 'In Progress' }
    ],
    demos: [],
    active_phase_id: 'PH-MVP',
    phase_history: []
  },
  metadata: {
    created_date: '2026-04-23',
    status: 'Draft',
    blueprint_owner: 'Demo User',
    created_by: 'System',
    last_updated: '2026-04-24',
    version: '1.0.0'
  }
} as unknown as DesignTimeProject;
