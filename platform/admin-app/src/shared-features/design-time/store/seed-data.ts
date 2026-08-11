import type { BlueprintV3 } from '../types/blueprint-v3';
import type { DesignTimeProject } from '../types/design-time-project';
import { migrateBlueprintV3 } from '../utils/migrate-v3';

/**
 * App Simple Platform Blueprint (Legacy V3 Format)
 * ─────────────────────────────
 * @deprecated — Use `demoProject` (DesignTimeProject) instead.
 * This legacy constant is preserved as the source for the automated
 * migration via migrateBlueprintV3().
 */
export const legacyDemoBlueprint: BlueprintV3 = {
  blueprint_id: 'BLUE-01',
  solution_name: 'App Simple — Enterprise Hub-and-Spoke Platform',
  problem_solution_analysis: {
    introduction:
      'Enterprise organizations need to rapidly deploy data-driven web applications without re-implementing authentication, data management, AI orchestration, and content systems for every project. App Simple is a hub-and-spoke platform that provides these capabilities as pre-built infrastructure, enabling same-day application deployment through blueprint-driven development.',
    problem_statement:
      'Development teams spend 70%+ of effort re-implementing foundational infrastructure — auth, RBAC, CMS, AI integration, API governance — for every new application. Each re-implementation introduces inconsistent security postures, duplicated data silos, and zero cross-application observability. There is no shared platform layer to orchestrate business data into composable frontend experiences.',
    solution_statement:
      'A zero-trust, AI-powered hub-and-spoke platform where a single API Gateway owns all database access, authentication, AI orchestration, and CMS operations. Frontend applications ("Spokes") are lightweight, persona-specific clients that consume Gateway services via proxy — enabling non-technical teams with no-code page building and AI-powered content generation while satisfying strict IT governance, security gating, and multi-tenant data isolation.',
  },

  // ═══════════════════════════════════════════════════════════
  // USER GROUPS (6)
  // ═══════════════════════════════════════════════════════════
  user_groups: [
    {
      user_group_id: 'UG-01',
      name: 'Customer',
      description: 'End-users who interact with dashboards, messaging, and AI-powered conversational workflows via the Simple App portal.',
      objectives: ['Access personalized dashboards and data', 'Interact with AI assistants for help', 'Manage messaging and notifications'],
      challenges: ['Limited technical skills', 'Needs self-service UX without IT dependency', 'Expects real-time data updates'],
      benefits: ['Personalized portal experience', 'AI-powered workflows', 'Real-time data via WebSocket'],
    },
    {
      user_group_id: 'UG-02',
      name: 'System Administrator',
      description: 'IT admins managing telemetry, RBAC, AI provider configuration, data model governance, tenant isolation, and platform health.',
      objectives: ['Govern platform security and access', 'Manage users and tenants', 'Monitor system health and telemetry'],
      challenges: ['Complex multi-tenant configuration', 'Audit compliance requirements', 'Incident response across services'],
      benefits: ['Centralized RBAC and tenant controls', 'Unified telemetry dashboard', 'Blueprint-driven governance'],
    },
    {
      user_group_id: 'UG-03',
      name: 'Marketer',
      description: 'Business users building no-code landing pages and AI-assisted content via the page builder without engineering dependency.',
      objectives: ['Publish landing pages rapidly', 'Run A/B experiments', 'Track page analytics'],
      challenges: ['Dependency on engineering for page changes', 'Slow time-to-publish', 'No self-service content tools'],
      benefits: ['No-code page builder', 'AI-assisted page generation', 'Self-service publishing workflow'],
    },
    {
      user_group_id: 'UG-04',
      name: 'Designer',
      description: 'Design system owners governing theming, brand tokens, and component standards across all spoke applications.',
      objectives: ['Maintain brand consistency across apps', 'Govern design tokens and theming', 'Ensure component library standards'],
      challenges: ['Multiple apps with inconsistent styling', 'No centralized theme control', 'Brand drift across teams'],
      benefits: ['Centralized theme configuration', 'Shared component library (30+ Shadcn primitives)', 'Per-tenant brand customization'],
    },
    {
      user_group_id: 'UG-05',
      name: 'AI Agent',
      description: 'Autonomous agents executing tool calls, workflows, page generation, and chat interactions through the API Gateway.',
      objectives: ['Execute tool calls accurately', 'Run deterministic workflows', 'Generate pages and manipulate data'],
      challenges: ['Hallucination risk on mutations', 'Tool permission boundaries', 'Context window limitations'],
      benefits: ['Sandboxed execution via tool grants', 'Skill/tool composition model', 'Knowledge base grounding (RAG)'],
    },
    {
      user_group_id: 'UG-06',
      name: 'Developer',
      description: 'Engineers using API Studio, schema design, mock servers, assertion engine, and code snippet generation for rapid integration.',
      objectives: ['Design and validate API contracts', 'Simulate specs during parallel development', 'Run automated API test suites in CI'],
      challenges: ['Stale API documentation', 'No simulation environment for frontend teams', 'Slow feedback loops on integration issues'],
      benefits: ['API Studio with schema registry', 'Mock servers with failure simulation', 'CI headless test runner'],
    },
  ],

  // ═══════════════════════════════════════════════════════════
  // VALUE STREAMS (6)
  // ═══════════════════════════════════════════════════════════
  value_streams: [
    {
      value_stream_id: 'VS-001',
      phase_ref_id: ['PH-01'],
      name: 'Identity & Access Governance',
      description: 'User lifecycle management, JWT authentication, RBAC, SSO integration, multi-tenant isolation, and origin verification.',
      objectives: ['Zero-trust security posture', 'Full audit traceability', 'Seamless multi-tenant isolation'],
      triggers: ['User signup', 'Login attempt', 'Role change requested', 'Tenant provisioned', 'SSO callback received'],
      outcomes: ['Authenticated session established', 'Permissions enforced', 'Audit log recorded', 'Tenant boundary enforced'],
      user_group_refs: ['UG-02', 'UG-01'],
      capability_refs: ['CAP-040', 'CAP-041'],
      workflow_refs: [],
      flow_item_refs: ['FI-001'],
    },
    {
      value_stream_id: 'VS-002',
      phase_ref_id: ['PH-03'],
      name: 'AI-Powered Intelligent Automation',
      description: 'Agent orchestration, multi-provider LLM streaming, tool calling, deterministic workflow execution, and RAG knowledge bases.',
      objectives: ['Enable conversational AI across all spokes', 'Automate complex business processes', 'Ground AI responses in knowledge bases'],
      triggers: ['Chat message sent', 'Workflow triggered', 'Agent assigned to page', 'Background task queued'],
      outcomes: ['AI response streamed', 'Tool executed', 'Workflow completed', 'Data mutated via agent'],
      user_group_refs: ['UG-01', 'UG-05', 'UG-02'],
      capability_refs: ['CAP-004', 'CAP-005', 'CAP-006', 'CAP-010', 'CAP-011', 'CAP-030'],
      workflow_refs: ['CAP-020', 'CAP-021'],
      flow_item_refs: ['FI-002', 'FI-003', 'FI-004'],
    },
    {
      value_stream_id: 'VS-003',
      phase_ref_id: ['PH-04'],
      name: 'No-Code Content & CMS',
      description: 'Page builder, Advanced Builder IDE, sitemap-driven routing, AI-assisted page generation, revision history, and A/B experiments.',
      objectives: ['Enable self-service content publishing', 'Reduce time-to-publish to same-day', 'Governance-approved publishing workflow'],
      triggers: ['Page created', 'Content edited', 'Review requested', 'A/B test configured', 'Page published'],
      outcomes: ['Page published to portal', 'Revision logged', 'Experiment active', 'Sitemap updated'],
      user_group_refs: ['UG-03', 'UG-04', 'UG-02'],
      capability_refs: ['CAP-007'],
      workflow_refs: [],
      flow_item_refs: ['FI-005'],
    },
    {
      value_stream_id: 'VS-004',
      phase_ref_id: ['PH-05'],
      name: 'Developer Experience & API Studio',
      description: 'OpenAPI schema registry, mock server with failure simulation, assertion engine, code snippet generation, and CI headless runner.',
      objectives: ['Centralize API contract governance', 'Decouple frontend from backend velocity', 'Automate API validation in CI'],
      triggers: ['Schema imported', 'Mock configured', 'Test suite executed', 'CI pipeline triggered'],
      outcomes: ['Schema validated', 'Mock endpoint serving', 'Assertion results reported', 'CI gate passed/failed'],
      user_group_refs: ['UG-06'],
      capability_refs: ['CAP-008'],
      workflow_refs: [],
      flow_item_refs: ['FI-006'],
    },
    {
      value_stream_id: 'VS-005',
      phase_ref_id: ['PH-02'],
      name: 'Dynamic Data & Integration',
      description: 'Spoke dynamic objects, BFF/DTO sanitization, JSON Schema introspection, template scaffolding, data sync, and external connectors.',
      objectives: ['Enable self-service data object creation', 'Ensure AI-proof DTO sanitization', 'Connect to external systems'],
      triggers: ['Spoke template created', 'Data sync rule configured', 'Connector activated', 'BFF introspection requested'],
      outcomes: ['DTO sanitized for frontend', 'Sync event logged', 'External system connected', 'JSON Schema returned'],
      user_group_refs: ['UG-06', 'UG-02'],
      capability_refs: ['CAP-003', 'CAP-031'],
      workflow_refs: [],
      flow_item_refs: [],
    },
    {
      value_stream_id: 'VS-006',
      phase_ref_id: ['PH-01', 'PH-02'],
      name: 'Operations & Observability',
      description: 'Centralized telemetry, WebSocket real-time events, background workers, cron daemon, notification templates, and support tickets.',
      objectives: ['Full cross-app observability', 'Real-time UI updates without polling', 'Automated task scheduling'],
      triggers: ['Log ingested', 'Notification dispatched', 'Ticket submitted', 'Cron schedule fires', 'WebSocket event emitted'],
      outcomes: ['Telemetry visible in dashboard', 'Notification delivered', 'Ticket resolved', 'Background task completed'],
      user_group_refs: ['UG-02', 'UG-01'],
      capability_refs: ['CAP-042', 'CAP-043', 'CAP-044'],
      workflow_refs: [],
      flow_item_refs: ['FI-006'],
    },
  ],

  // ═══════════════════════════════════════════════════════════
  // BUSINESS OBJECTS — Core Infrastructure (15)
  // ═══════════════════════════════════════════════════════════
  business_objects: [
    // ── Identity & Access (5) ──
    {
      object_id: 'BO-001',
      name: 'User',
      description: 'A platform user with authentication credentials, role assignment, and tenant membership.',
      object_type: 'Master',
      system_of_record: 'Platform IAM',
      primary_user_groups: ['System Administrator'],
      is_existing: true,
      platform_model_ref: 'User',
      is_dto: false,
      attributes: [
        { attribute_id: 'ATTR-001', name: 'email', type: 'string', required: true, description: 'Unique email address (login identifier)' },
        { attribute_id: 'ATTR-002', name: 'password', type: 'string', required: true, description: 'Bcrypt-hashed password' },
        { attribute_id: 'ATTR-003', name: 'firstName', type: 'string', required: false, description: 'User first name' },
        { attribute_id: 'ATTR-004', name: 'lastName', type: 'string', required: false, description: 'User last name' },
        { attribute_id: 'ATTR-005', name: 'isVerified', type: 'boolean', required: true, description: 'Email verification status' },
        { attribute_id: 'ATTR-006', name: 'roleId', type: 'string', required: true, description: 'FK to assigned Role' },
        { attribute_id: 'ATTR-007', name: 'tenantId', type: 'string', required: false, description: 'FK to Tenant (null for platform admins)' },
      ],
      relationships: [
        { relationship_id: 'REL-001', relationship_type: 'belongs_to', target_object_ref: 'BO-002', description: 'User belongs to a Tenant' },
        { relationship_id: 'REL-002', relationship_type: 'belongs_to', target_object_ref: 'BO-003', description: 'User has one Role' },
      ],
      state_model_ref: '',
      flow_item_refs: ['FI-001'],
    },
    {
      object_id: 'BO-002',
      name: 'Tenant',
      description: 'An isolated organizational boundary with its own users, data, branding, and optional dedicated database.',
      object_type: 'Master',
      system_of_record: 'Platform IAM',
      primary_user_groups: ['System Administrator'],
      is_existing: true,
      platform_model_ref: 'Tenant',
      is_dto: false,
      attributes: [
        { attribute_id: 'ATTR-008', name: 'name', type: 'string', required: true, description: 'Unique tenant name' },
        { attribute_id: 'ATTR-009', name: 'domainWhitelist', type: 'array', required: false, description: 'Allowed email domains for auto-assignment' },
        { attribute_id: 'ATTR-010', name: 'isolationTier', type: 'enum', required: true, description: 'SHARED (row-level) or DEDICATED (database-per-tenant)' },
        { attribute_id: 'ATTR-011', name: 'databaseUrl', type: 'string', required: false, description: 'Connection string for dedicated DB (null = shared)' },
        { attribute_id: 'ATTR-012', name: 'defaultRoleId', type: 'string', required: false, description: 'Default role for new users in this tenant' },
      ],
      relationships: [
        { relationship_id: 'REL-003', relationship_type: 'has_many', target_object_ref: 'BO-001', description: 'Tenant contains many Users' },
        { relationship_id: 'REL-004', relationship_type: 'has_many', target_object_ref: 'BO-005', description: 'Tenant subscribes to Applications' },
      ],
      state_model_ref: '',
      flow_item_refs: [],
    },
    {
      object_id: 'BO-003',
      name: 'Role',
      description: 'A named permission role governing access to platform features. Roles are granted permission actions.',
      object_type: 'Reference',
      system_of_record: 'Platform IAM',
      primary_user_groups: ['System Administrator'],
      is_existing: true,
      platform_model_ref: 'Role',
      is_dto: false,
      attributes: [
        { attribute_id: 'ATTR-013', name: 'name', type: 'string', required: true, description: 'Unique role name (e.g., Admin, Customer)' },
        { attribute_id: 'ATTR-014', name: 'description', type: 'string', required: false, description: 'Human-readable role description' },
        { attribute_id: 'ATTR-015', name: 'applicationId', type: 'string', required: false, description: 'Scoped to a specific Application (null = global)' },
      ],
      relationships: [
        { relationship_id: 'REL-005', relationship_type: 'has_many', target_object_ref: 'BO-004', description: 'Role grants many Permissions (via RolePermission)' },
        { relationship_id: 'REL-006', relationship_type: 'has_many', target_object_ref: 'BO-001', description: 'Role is assigned to many Users' },
      ],
      state_model_ref: '',
      flow_item_refs: [],
    },
    {
      object_id: 'BO-004',
      name: 'Permission',
      description: 'An atomic permission action string (e.g., "read:admin", "manage:rbac") enforced by JWT middleware.',
      object_type: 'Reference',
      system_of_record: 'Platform IAM',
      primary_user_groups: ['System Administrator'],
      is_existing: true,
      platform_model_ref: 'Permission',
      is_dto: false,
      attributes: [
        { attribute_id: 'ATTR-016', name: 'action', type: 'string', required: true, description: 'Unique permission action identifier' },
      ],
      relationships: [
        { relationship_id: 'REL-007', relationship_type: 'belongs_to', target_object_ref: 'BO-003', description: 'Permission is granted via Roles' },
      ],
      state_model_ref: '',
      flow_item_refs: [],
    },
    {
      object_id: 'BO-005',
      name: 'Application',
      description: 'A registered connected application (spoke) in the platform. Every spoke must be registered to send verified x-app-source headers.',
      object_type: 'Reference',
      system_of_record: 'Platform Registry',
      primary_user_groups: ['System Administrator'],
      is_existing: true,
      platform_model_ref: 'Application',
      is_dto: false,
      attributes: [
        { attribute_id: 'ATTR-017', name: 'name', type: 'string', required: true, description: 'Unique application name' },
        { attribute_id: 'ATTR-018', name: 'description', type: 'string', required: false, description: 'Application description' },
      ],
      relationships: [
        { relationship_id: 'REL-008', relationship_type: 'has_many', target_object_ref: 'BO-010', description: 'Application contains CMS Pages' },
        { relationship_id: 'REL-009', relationship_type: 'has_many', target_object_ref: 'BO-014', description: 'Application owns Studio Collections' },
      ],
      state_model_ref: '',
      flow_item_refs: [],
    },
    // ── AI & Intelligence (4) ──
    {
      object_id: 'BO-006',
      name: 'AiAgent',
      description: 'An AI agent persona with a system prompt, LLM model binding, tool grants, skill assignments, and knowledge base references.',
      object_type: 'Master',
      system_of_record: 'AI Engine',
      primary_user_groups: ['System Administrator', 'AI Agent'],
      is_existing: true,
      platform_model_ref: 'AiAgent',
      is_dto: false,
      attributes: [
        { attribute_id: 'ATTR-019', name: 'name', type: 'string', required: true, description: 'Unique agent name' },
        { attribute_id: 'ATTR-020', name: 'systemPrompt', type: 'string', required: true, description: 'System prompt defining agent persona' },
        { attribute_id: 'ATTR-021', name: 'model', type: 'string', required: true, description: 'LLM model identifier (e.g., gpt-4o, claude-3-opus)' },
        { attribute_id: 'ATTR-022', name: 'provider', type: 'enum', required: true, description: 'LLM provider: openai, anthropic, gemini, open_source' },
        { attribute_id: 'ATTR-023', name: 'isActive', type: 'boolean', required: true, description: 'Whether agent is available for assignment' },
        { attribute_id: 'ATTR-024', name: 'isSystemDefault', type: 'boolean', required: true, description: 'Whether this is the fallback agent' },
        { attribute_id: 'ATTR-025', name: 'allowedKnowledge', type: 'array', required: false, description: 'Knowledge base IDs for RAG grounding' },
      ],
      relationships: [
        { relationship_id: 'REL-010', relationship_type: 'has_many', target_object_ref: 'BO-007', description: 'Agent is granted Tools (via AiToolGrant)' },
      ],
      state_model_ref: '',
      flow_item_refs: ['FI-002', 'FI-003'],
    },
    {
      object_id: 'BO-007',
      name: 'AiTool',
      description: 'A callable tool in the AI tool registry. Can be built-in (12 platform tools) or connector-based (external API).',
      object_type: 'Reference',
      system_of_record: 'AI Engine',
      primary_user_groups: ['System Administrator'],
      is_existing: true,
      platform_model_ref: 'AiTool',
      is_dto: false,
      attributes: [
        { attribute_id: 'ATTR-026', name: 'name', type: 'string', required: true, description: 'Unique tool registry key' },
        { attribute_id: 'ATTR-027', name: 'displayName', type: 'string', required: true, description: 'Human-readable tool name' },
        { attribute_id: 'ATTR-028', name: 'toolType', type: 'enum', required: true, description: 'INTERNAL (built-in) or CONNECTOR (external)' },
        { attribute_id: 'ATTR-029', name: 'inputSchema', type: 'object', required: false, description: 'JSON Schema describing tool parameters' },
        { attribute_id: 'ATTR-030', name: 'isMutation', type: 'boolean', required: true, description: 'Whether tool performs write operations' },
        { attribute_id: 'ATTR-031', name: 'isBuiltIn', type: 'boolean', required: true, description: 'Whether tool is a platform-provided built-in' },
      ],
      relationships: [
        { relationship_id: 'REL-011', relationship_type: 'belongs_to', target_object_ref: 'BO-006', description: 'Tool is granted to Agents (via AiToolGrant)' },
        { relationship_id: 'REL-012', relationship_type: 'references', target_object_ref: 'BO-008', description: 'Tool can trigger a Workflow' },
      ],
      state_model_ref: '',
      flow_item_refs: ['FI-003'],
    },
    {
      object_id: 'BO-008',
      name: 'AiWorkflow',
      description: 'A deterministic multi-step automation with conditionals, LLM evaluations, API triggers, and rolling context.',
      object_type: 'Transactional',
      system_of_record: 'AI Engine',
      primary_user_groups: ['System Administrator'],
      is_existing: true,
      platform_model_ref: 'AiWorkflow',
      is_dto: false,
      attributes: [
        { attribute_id: 'ATTR-032', name: 'name', type: 'string', required: true, description: 'Workflow name' },
        { attribute_id: 'ATTR-033', name: 'status', type: 'enum', required: true, description: 'DRAFT or ACTIVE' },
        { attribute_id: 'ATTR-034', name: 'triggerType', type: 'string', required: true, description: 'How the workflow is initiated (manual, agent, cron)' },
        { attribute_id: 'ATTR-035', name: 'globalErrorWorkflowId', type: 'string', required: false, description: 'Fallback workflow on step failure' },
      ],
      relationships: [
        { relationship_id: 'REL-013', relationship_type: 'has_many', target_object_ref: 'BO-007', description: 'Workflow can be exposed as an AiTool' },
      ],
      state_model_ref: 'SM-002',
      flow_item_refs: ['FI-004'],
    },
    {
      object_id: 'BO-009',
      name: 'AiProviderConfig',
      description: 'Configuration for an LLM provider (OpenAI, Anthropic, Gemini, Open Source) including API keys and allowed models.',
      object_type: 'Reference',
      system_of_record: 'AI Engine',
      primary_user_groups: ['System Administrator'],
      is_existing: true,
      platform_model_ref: 'AiProviderConfig',
      is_dto: false,
      attributes: [
        { attribute_id: 'ATTR-036', name: 'provider', type: 'enum', required: true, description: 'OPENAI, ANTHROPIC, GEMINI, or OPEN_SOURCE' },
        { attribute_id: 'ATTR-037', name: 'apiKey', type: 'string', required: false, description: 'Encrypted API key for the provider' },
        { attribute_id: 'ATTR-038', name: 'defaultModel', type: 'string', required: true, description: 'Default model for this provider' },
        { attribute_id: 'ATTR-039', name: 'allowedModels', type: 'array', required: false, description: 'Whitelist of permitted model identifiers' },
        { attribute_id: 'ATTR-040', name: 'isEmbeddingProvider', type: 'boolean', required: true, description: 'Whether used for vector embeddings (RAG)' },
      ],
      relationships: [],
      state_model_ref: '',
      flow_item_refs: [],
    },
    // ── Content & CMS (3) ──
    {
      object_id: 'BO-010',
      name: 'Page',
      description: 'A content-managed page in the CMS with JSON AST content, lifecycle status, SEO metadata, and optional AI agent binding.',
      object_type: 'Transactional',
      system_of_record: 'CMS Engine',
      primary_user_groups: ['Marketer', 'System Administrator'],
      is_existing: true,
      platform_model_ref: 'Page',
      is_dto: false,
      attributes: [
        { attribute_id: 'ATTR-041', name: 'title', type: 'string', required: true, description: 'Page title' },
        { attribute_id: 'ATTR-042', name: 'slug', type: 'string', required: true, description: 'URL-safe path slug' },
        { attribute_id: 'ATTR-043', name: 'content', type: 'object', required: false, description: 'JSON AST page content tree' },
        { attribute_id: 'ATTR-044', name: 'status', type: 'enum', required: true, description: 'DRAFT, REVIEW, LIVE, or ARCHIVED' },
        { attribute_id: 'ATTR-045', name: 'chatAgentId', type: 'string', required: false, description: 'AI agent assigned to this page for contextual chat' },
        { attribute_id: 'ATTR-046', name: 'metaTitle', type: 'string', required: false, description: 'SEO meta title' },
        { attribute_id: 'ATTR-047', name: 'metaDesc', type: 'string', required: false, description: 'SEO meta description' },
      ],
      relationships: [
        { relationship_id: 'REL-014', relationship_type: 'belongs_to', target_object_ref: 'BO-005', description: 'Page belongs to an Application' },
        { relationship_id: 'REL-015', relationship_type: 'has_many', target_object_ref: 'BO-012', description: 'Page has many Revisions' },
        { relationship_id: 'REL-016', relationship_type: 'has_many', target_object_ref: 'BO-011', description: 'Page is routed via SitemapNodes' },
        { relationship_id: 'REL-017', relationship_type: 'references', target_object_ref: 'BO-006', description: 'Page may reference an AiAgent for contextual chat' },
      ],
      state_model_ref: 'SM-001',
      flow_item_refs: ['FI-005'],
    },
    {
      object_id: 'BO-011',
      name: 'SitemapNode',
      description: 'A hierarchical routing node that maps URL paths to Pages, forming the portal navigation tree.',
      object_type: 'Reference',
      system_of_record: 'CMS Engine',
      primary_user_groups: ['System Administrator', 'Marketer'],
      is_existing: true,
      platform_model_ref: 'SitemapNode',
      is_dto: false,
      attributes: [
        { attribute_id: 'ATTR-048', name: 'path', type: 'string', required: true, description: 'Unique URL path' },
        { attribute_id: 'ATTR-049', name: 'label', type: 'string', required: true, description: 'Navigation display label' },
        { attribute_id: 'ATTR-050', name: 'isPublic', type: 'boolean', required: true, description: 'Whether the route is publicly accessible' },
        { attribute_id: 'ATTR-051', name: 'targetType', type: 'string', required: true, description: 'PAGE, EXTERNAL, or SECTION' },
        { attribute_id: 'ATTR-052', name: 'visibilityRule', type: 'array', required: false, description: 'Role-based visibility rules' },
      ],
      relationships: [
        { relationship_id: 'REL-018', relationship_type: 'belongs_to', target_object_ref: 'BO-010', description: 'SitemapNode points to a Page' },
      ],
      state_model_ref: '',
      flow_item_refs: ['FI-005'],
    },
    {
      object_id: 'BO-012',
      name: 'PageRevision',
      description: 'An immutable snapshot of a Page content AST at a point in time, forming the version history audit trail.',
      object_type: 'Transactional',
      system_of_record: 'CMS Engine',
      primary_user_groups: ['System Administrator'],
      is_existing: true,
      platform_model_ref: 'PageRevision',
      is_dto: false,
      attributes: [
        { attribute_id: 'ATTR-053', name: 'pageId', type: 'string', required: true, description: 'FK to parent Page' },
        { attribute_id: 'ATTR-054', name: 'authorId', type: 'string', required: true, description: 'FK to User who created this revision' },
        { attribute_id: 'ATTR-055', name: 'content', type: 'object', required: true, description: 'Full JSON AST snapshot at revision time' },
        { attribute_id: 'ATTR-056', name: 'version', type: 'number', required: true, description: 'Incrementing version number' },
      ],
      relationships: [
        { relationship_id: 'REL-019', relationship_type: 'belongs_to', target_object_ref: 'BO-010', description: 'Revision belongs to a Page' },
      ],
        state_model_ref: '',
      flow_item_refs: []
    },
      // ── Developer Experience (2) ──
      {
        object_id: 'BO-013',
        name: 'ApiSchema',
        description: 'An OpenAPI specification registered in the API Studio with lifecycle governance (Draft → Active → Deprecated → Retired).',
        object_type: 'Master',
        system_of_record: 'API Studio',
        primary_user_groups: ['Developer'],
        is_existing: true,
        platform_model_ref: 'ApiSchema',
        is_dto: false,
        attributes: [
          { attribute_id: 'ATTR-057', name: 'name', type: 'string', required: true, description: 'Unique schema name' },
          { attribute_id: 'ATTR-058', name: 'version', type: 'string', required: true, description: 'Semantic version' },
          { attribute_id: 'ATTR-059', name: 'openApiSpec', type: 'object', required: true, description: 'Full OpenAPI JSON specification' },
          { attribute_id: 'ATTR-060', name: 'lifecycle', type: 'enum', required: true, description: 'DRAFT, ACTIVE, DEPRECATED, or RETIRED' },
        ],
        relationships: [],
        state_model_ref: 'SM-003',
      flow_item_refs: []
    },
      {
        object_id: 'BO-014',
        name: 'StudioCollection',
        description: 'A collection of API requests in API Studio, with variables, test scripts, and assertion results.',
        object_type: 'Transactional',
        system_of_record: 'API Studio',
        primary_user_groups: ['Developer'],
        is_existing: true,
        platform_model_ref: 'StudioCollection',
        is_dto: false,
        attributes: [
          { attribute_id: 'ATTR-061', name: 'name', type: 'string', required: true, description: 'Collection name' },
          { attribute_id: 'ATTR-062', name: 'description', type: 'string', required: false, description: 'Collection description' },
          { attribute_id: 'ATTR-063', name: 'applicationId', type: 'string', required: false, description: 'Scoped to a specific Application' },
        ],
        relationships: [
          { relationship_id: 'REL-020', relationship_type: 'belongs_to', target_object_ref: 'BO-005', description: 'Collection belongs to an Application' },
        ],
        state_model_ref: '',
      flow_item_refs: []
    },
      // ── Operations (1) ──
      {
        object_id: 'BO-015',
        name: 'SystemLog',
        description: 'A structured telemetry log entry with severity, source app attribution, and optional entity/action metadata.',
        object_type: 'Transactional',
        system_of_record: 'Telemetry Engine',
        primary_user_groups: ['System Administrator'],
        is_existing: true,
        platform_model_ref: 'SystemLog',
        is_dto: false,
        attributes: [
          { attribute_id: 'ATTR-064', name: 'severity', type: 'enum', required: true, description: 'INFO, WARN, ERROR, or FATAL' },
          { attribute_id: 'ATTR-065', name: 'source', type: 'string', required: true, description: 'Source application or service name' },
          { attribute_id: 'ATTR-066', name: 'message', type: 'string', required: true, description: 'Log message' },
          { attribute_id: 'ATTR-067', name: 'metadata', type: 'object', required: false, description: 'Arbitrary JSON metadata' },
          { attribute_id: 'ATTR-068', name: 'entity', type: 'string', required: false, description: 'Entity type (e.g., User, Page)' },
          { attribute_id: 'ATTR-069', name: 'action', type: 'string', required: false, description: 'Action performed (e.g., CREATE, UPDATE)' },
        ],
        relationships: [
          { relationship_id: 'REL-021', relationship_type: 'belongs_to', target_object_ref: 'BO-001', description: 'Log may reference a User' },
        ],
        state_model_ref: '',
      flow_item_refs: []
    },
    ],
  
    // ═══════════════════════════════════════════════════════════
    // FLOW ITEMS (6)
    // ═══════════════════════════════════════════════════════════
    flow_items: [
    {
      flow_item_id: 'FI-001',
      name: 'Auth Token Exchange',
      description: 'JWT credential exchange package carrying login credentials and returning signed access/refresh tokens.',
      flow_item_type: 'Input Package',
      source_type: 'User',
      source_ref: 'UG-01',
      destination_type: 'System',
      destination_ref: 'CAP-040',
      schema_summary: ['email', 'password', 'accessToken', 'refreshToken', 'expiresIn'],
      state_model_ref: '',
      lifecycle_role: 'Carries authentication credentials from browser to Gateway auth controller, returns signed JWT.',
      business_object_refs: [],
    },
    {
      flow_item_id: 'FI-002',
      name: 'AI Chat Stream',
      description: 'Conversational message package flowing from user through chatbot service to LLM provider and back as streamed tokens.',
      flow_item_type: 'Decision Package',
      source_type: 'User',
      source_ref: 'UG-01',
      destination_type: 'Agent',
      destination_ref: 'CAP-010',
      schema_summary: ['message', 'agentId', 'sessionId', 'streamedTokens', 'toolCalls'],
      state_model_ref: '',
      lifecycle_role: 'Carries user messages to chatbot service, streams LLM response tokens back via WebSocket.',
      business_object_refs: [],
    },
    {
      flow_item_id: 'FI-003',
      name: 'Tool Execution Payload',
      description: 'Structured payload from LLM tool_call decision through tool registry to handler execution and result.',
      flow_item_type: 'Generated Artifact',
      source_type: 'Agent',
      source_ref: 'CAP-010',
      destination_type: 'System',
      destination_ref: 'CAP-020',
      schema_summary: ['toolName', 'arguments', 'result', 'executionDuration'],
      state_model_ref: '',
      lifecycle_role: 'Carries tool invocation from LLM through registry to handler, returns structured result to LLM context.',
      business_object_refs: [],
    },
    {
      flow_item_id: 'FI-004',
      name: 'Workflow Step Context',
      description: 'Rolling context map passed between workflow steps, accumulating outputs from each step execution.',
      flow_item_type: 'Decision Package',
      source_type: 'Workflow',
      source_ref: 'CAP-021',
      destination_type: 'System',
      destination_ref: 'CAP-021',
      schema_summary: ['stepId', 'stepType', 'inputs', 'outputs', 'rollingContext'],
      state_model_ref: 'SM-002',
      lifecycle_role: 'Carries accumulated context between sequential workflow steps, merging each step output into the next.',
      business_object_refs: [],
    },
    {
      flow_item_id: 'FI-005',
      name: 'CMS Page Publish Event',
      description: 'Event package triggered when a page transitions through its lifecycle, updating sitemap and creating revisions.',
      flow_item_type: 'Output Package',
      source_type: 'User',
      source_ref: 'UG-03',
      destination_type: 'System',
      destination_ref: 'CAP-003',
      schema_summary: ['pageId', 'slug', 'content', 'status', 'revisionVersion'],
      state_model_ref: 'SM-001',
      lifecycle_role: 'Carries page content from builder to CMS engine, triggers revision creation and sitemap update.',
      business_object_refs: [],
    },
    {
      flow_item_id: 'FI-006',
      name: 'WebSocket Broadcast',
      description: 'Real-time event broadcast from Gateway controllers to all connected spoke applications via Socket.io rooms.',
      flow_item_type: 'Output Package',
      source_type: 'System',
      source_ref: 'CAP-042',
      destination_type: 'User',
      destination_ref: 'UG-01',
      schema_summary: ['eventName', 'room', 'payload', 'timestamp'],
      state_model_ref: '',
      lifecycle_role: 'Broadcasts mutation events (USER_UPDATED, DATA_CHANGED, LOG_CREATED) to connected clients for cache invalidation.',
      business_object_refs: []
    },
  ],

  // ═══════════════════════════════════════════════════════════
  // STATE MODELS (4)
  // ═══════════════════════════════════════════════════════════
  state_models: [
    {
      state_model_id: 'SM-001',
      name: 'Page Lifecycle',
      description: 'Content governance lifecycle for CMS pages from draft authoring through review approval to live publication.',
      applies_to_type: 'Business Object',
      applies_to_ref: 'BO-010',
      states: [
        { state_id: 'ST-001', name: 'DRAFT', type: 'Open' },
        { state_id: 'ST-002', name: 'REVIEW', type: 'Transient' },
        { state_id: 'ST-003', name: 'LIVE', type: 'Closed' },
        { state_id: 'ST-004', name: 'ARCHIVED', type: 'Terminal' },
      ],
      transitions: [
        { transition_id: 'TR-001', from_state_ref: 'ST-001', to_state_ref: 'ST-002', trigger: 'Marketer submits page for review', action_ref: '' },
        { transition_id: 'TR-002', from_state_ref: 'ST-002', to_state_ref: 'ST-003', trigger: 'Admin approves page for publication', action_ref: '' },
        { transition_id: 'TR-003', from_state_ref: 'ST-002', to_state_ref: 'ST-001', trigger: 'Admin rejects page back to draft', action_ref: '' },
        { transition_id: 'TR-004', from_state_ref: 'ST-003', to_state_ref: 'ST-004', trigger: 'Page is archived by admin', action_ref: '' },
        { transition_id: 'TR-005', from_state_ref: 'ST-003', to_state_ref: 'ST-001', trigger: 'Page is unpublished for editing', action_ref: '' },
      ],
    },
    {
      state_model_id: 'SM-002',
      name: 'Workflow Execution',
      description: 'Lifecycle for AI workflow execution from queueing through step processing to completion or failure.',
      applies_to_type: 'Business Object',
      applies_to_ref: 'BO-008',
      states: [
        { state_id: 'ST-010', name: 'QUEUED', type: 'Open' },
        { state_id: 'ST-011', name: 'RUNNING', type: 'Transient' },
        { state_id: 'ST-012', name: 'COMPLETED', type: 'Terminal' },
        { state_id: 'ST-013', name: 'FAILED', type: 'Terminal' },
        { state_id: 'ST-014', name: 'CANCELLED', type: 'Terminal' },
      ],
      transitions: [
        { transition_id: 'TR-010', from_state_ref: 'ST-010', to_state_ref: 'ST-011', trigger: 'Workflow orchestrator picks up execution', action_ref: '' },
        { transition_id: 'TR-011', from_state_ref: 'ST-011', to_state_ref: 'ST-012', trigger: 'All steps complete successfully', action_ref: '' },
        { transition_id: 'TR-012', from_state_ref: 'ST-011', to_state_ref: 'ST-013', trigger: 'Step fails and no error workflow handles it', action_ref: '' },
        { transition_id: 'TR-013', from_state_ref: 'ST-011', to_state_ref: 'ST-014', trigger: 'User or system cancels execution', action_ref: '' },
      ],
    },
    {
      state_model_id: 'SM-003',
      name: 'API Schema Lifecycle',
      description: 'Governance lifecycle for API schemas from design through production to retirement.',
      applies_to_type: 'Business Object',
      applies_to_ref: 'BO-013',
      states: [
        { state_id: 'ST-020', name: 'DRAFT', type: 'Open' },
        { state_id: 'ST-021', name: 'ACTIVE', type: 'Closed' },
        { state_id: 'ST-022', name: 'DEPRECATED', type: 'Transient' },
        { state_id: 'ST-023', name: 'RETIRED', type: 'Terminal' },
      ],
      transitions: [
        { transition_id: 'TR-020', from_state_ref: 'ST-020', to_state_ref: 'ST-021', trigger: 'Schema passes validation and is published', action_ref: '' },
        { transition_id: 'TR-021', from_state_ref: 'ST-021', to_state_ref: 'ST-022', trigger: 'Schema is marked for deprecation', action_ref: '' },
        { transition_id: 'TR-022', from_state_ref: 'ST-022', to_state_ref: 'ST-023', trigger: 'Deprecation grace period ends', action_ref: '' },
      ],
    },
    {
      state_model_id: 'SM-004',
      name: 'Support Ticket Pipeline',
      description: 'Lifecycle for support tickets from creation through resolution.',
      applies_to_type: 'Business Object',
      applies_to_ref: 'BO-015',
      states: [
        { state_id: 'ST-030', name: 'OPEN', type: 'Open' },
        { state_id: 'ST-031', name: 'IN_PROGRESS', type: 'Transient' },
        { state_id: 'ST-032', name: 'RESOLVED', type: 'Closed' },
        { state_id: 'ST-033', name: 'CLOSED', type: 'Terminal' },
      ],
      transitions: [
        { transition_id: 'TR-030', from_state_ref: 'ST-030', to_state_ref: 'ST-031', trigger: 'Admin assigns and begins working on ticket', action_ref: '' },
        { transition_id: 'TR-031', from_state_ref: 'ST-031', to_state_ref: 'ST-032', trigger: 'Issue resolved', action_ref: '' },
        { transition_id: 'TR-032', from_state_ref: 'ST-032', to_state_ref: 'ST-033', trigger: 'Reporter confirms resolution', action_ref: '' },
        { transition_id: 'TR-033', from_state_ref: 'ST-032', to_state_ref: 'ST-031', trigger: 'Reporter reopens ticket', action_ref: '' },
      ],
    },
  ],

  // Requirements, Phases, Demos, and Metadata continued in next section...
  // ═══════════════════════════════════════════════════════════
  // REQUIREMENTS
  // ═══════════════════════════════════════════════════════════
  requirements: {
    experiences: [
      // ═══════════════════════════════════════════════════════════
      // CAP-001: Platform Governance & Identity — 6 UCs
      // ═══════════════════════════════════════════════════════════
      {
        capability_id: 'CAP-001', value_stream_ref_ids: ['VS-001', 'VS-006'], phase_ref_id: ['PH-01'], type: 'Experience',
        name: 'Platform Governance & Identity', description: 'Centralized admin governance for users, tenants, roles, authentication, platform settings, and user profile management.',
        complexity: 'High', effort: '21', flow_item_refs: ['FI-001'],
        use_cases: [
          {
            function_id: 'FUNC-001', phase_ref_id: ['PH-01'], type: 'Use Case', name: 'Manage Platform Users',
            description: 'Admin lists, creates, edits roles, and deactivates platform users.', complexity: 'Medium', effort: '5',
            flow_item_refs: [],
            pages: [{ page_id: 'PAGE-001', name: 'Users List', purpose: 'Paginated DataTable of all platform users with role, tenant, and status.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-001' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
            test_cases: [
              { test_case_id: 'TC-001', test_case: 'Verify users table displays all users with correct columns', expected_result: 'Table shows email, role, tenant, created date', actual_result: 'Verified', status: 'Pass' },
              { test_case_id: 'TC-002', test_case: 'Verify role change emits WebSocket event', expected_result: 'USER_UPDATED event fires to admin room', actual_result: 'Verified', status: 'Pass' },
              { test_case_id: 'TC-003', test_case: 'Verify tenant filter isolates user list', expected_result: 'Only tenant-scoped users returned', actual_result: 'Verified', status: 'Pass' },
            ],
            user_stories: [
              { detail_id: 'DET-001', phase_ref_id: 'PH-01', type: 'User Story', user_group: 'System Administrator', name: 'View and Manage Users',
                description: 'As a System Administrator, I want to view all platform users in a paginated table and change their roles so that I can audit and govern account access.',
                complexity: 'Medium', effort: '5', priority: 'Must', status: 'Done', flow_item_refs: [],
                acceptance_criteria: [
                  { ac_id: 'AC-001', given: 'Admin is authenticated with read:admin permission', when: 'They navigate to Users page', then: 'A paginated DataTable displays all users with email, role, tenant, and created date', test_type: 'E2E', validation_method: 'Automation', owner: 'QA', status: 'Pass' },
                  { ac_id: 'AC-002', given: 'Admin views user list', when: 'They change a user role', then: 'Role is updated in DB AND USER_UPDATED WebSocket event fires to all connected clients', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-003', given: 'Multi-tenant mode is active', when: 'Admin filters by tenant', then: 'Only users belonging to that tenant are returned with full E2E isolation', test_type: 'E2E', validation_method: 'Automation', owner: 'QA', status: 'Pass' },
                ],
              },
            ],
          },
          {
            function_id: 'FUNC-002', phase_ref_id: ['PH-01'], type: 'Use Case', name: 'Configure Roles & Permissions',
            description: 'Admin creates custom roles with specific permission grants for least-privilege access.', complexity: 'Medium', effort: '5',
            flow_item_refs: [],
            pages: [{ page_id: 'PAGE-002', name: 'IAM Roles & Permissions', purpose: 'Role CRUD with permission grant matrix.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-002' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
            test_cases: [{ test_case_id: 'TC-004', test_case: 'Verify custom role with permissions enforces access', expected_result: 'JWT middleware validates permission grants', actual_result: 'Verified', status: 'Pass' }],
            user_stories: [
              { detail_id: 'DET-002', phase_ref_id: 'PH-01', type: 'User Story', user_group: 'System Administrator', name: 'Create Custom Roles',
                description: 'As a System Administrator, I want to create custom roles with specific permission grants so that I can enforce least-privilege access.',
                complexity: 'Medium', effort: '5', priority: 'Must', status: 'Done', flow_item_refs: [],
                acceptance_criteria: [
                  { ac_id: 'AC-004', given: 'Admin has manage:rbac permission', when: 'They create a new role with selected permissions', then: 'Role is persisted with correct RolePermission junctions', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-005', given: 'A user is assigned a role', when: 'They access a protected endpoint', then: 'JWT middleware validates their permission grants against route requirement', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
          {
            function_id: 'FUNC-013', phase_ref_id: ['PH-01'], type: 'Use Case', name: 'Provision Tenants',
            description: 'Admin creates tenants, configures isolation tiers, and views per-tenant dashboards.', complexity: 'Medium', effort: '8',
            flow_item_refs: [],
            pages: [
              { page_id: 'PAGE-010', name: 'Tenant List', purpose: 'Paginated list of all tenants with isolation tier and user count.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-013' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
              { page_id: 'PAGE-011', name: 'Tenant Dashboard', purpose: 'Per-tenant metrics, user list, and configuration.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-013' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
            ],
            test_cases: [
              { test_case_id: 'TC-020', test_case: 'Verify tenant creation with SHARED tier', expected_result: 'Tenant created with row-level isolation', actual_result: 'Verified', status: 'Pass' },
              { test_case_id: 'TC-021', test_case: 'Verify tenant dashboard shows correct user count', expected_result: 'Only tenant-scoped users counted', actual_result: 'Verified', status: 'Pass' },
            ],
            user_stories: [
              { detail_id: 'DET-013', phase_ref_id: 'PH-01', type: 'User Story', user_group: 'System Administrator', name: 'Provision and Manage Tenants',
                description: 'As a System Administrator, I want to create tenants with isolation tiers and view per-tenant dashboards so that I can govern multi-tenant boundaries.',
                complexity: 'Medium', effort: '8', priority: 'Must', status: 'Done', flow_item_refs: [],
                acceptance_criteria: [
                  { ac_id: 'AC-080', given: 'Admin navigates to Tenants page', when: 'They create a new tenant', then: 'Tenant record persisted with isolation tier and domain whitelist', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-081', given: 'Tenant exists', when: 'Admin opens tenant dashboard', then: 'Per-tenant metrics, user list, and config displayed', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
                ],
              },
            ],
          },
          {
            function_id: 'FUNC-014', phase_ref_id: ['PH-01'], type: 'Use Case', name: 'Configure Authentication Providers',
            description: 'Admin configures identity providers (OIDC, SAML, OAuth2) and security policies.', complexity: 'Medium', effort: '8',
            flow_item_refs: ['FI-001'],
            pages: [{ page_id: 'PAGE-012', name: 'Authentication Hub', purpose: 'Identity provider management, SSO config, and security policies.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-014' }], flow_item_refs: ['FI-001'], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
            test_cases: [{ test_case_id: 'TC-022', test_case: 'Verify SSO provider configuration persists', expected_result: 'IdentityProvider record saved with correct protocol', actual_result: 'Verified', status: 'Pass' }],
            user_stories: [
              { detail_id: 'DET-014', phase_ref_id: 'PH-01', type: 'User Story', user_group: 'System Administrator', name: 'Configure Authentication Providers',
                description: 'As a System Administrator, I want to configure SSO identity providers and security policies so that users can authenticate via enterprise IdPs.',
                complexity: 'Medium', effort: '8', priority: 'Must', status: 'Done', flow_item_refs: ['FI-001'],
                acceptance_criteria: [
                  { ac_id: 'AC-082', given: 'Admin opens Authentication Hub', when: 'They configure an OIDC provider', then: 'IdentityProvider record persisted with clientId, secret, and callback URL', test_type: 'Integration', validation_method: 'Manual', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
          {
          function_id: 'FUNC-016', phase_ref_id: ['PH-01'], type: 'Use Case', name: 'Manage Platform Settings',
          description: 'Admin manages global settings and registers connected spoke applications.', complexity: 'Low', effort: '3',
          flow_item_refs: [],
          pages: [
            { page_id: 'PAGE-014', name: 'Global Settings', purpose: 'Platform-wide configuration parameters.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-016' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
            { page_id: 'PAGE-015', name: 'Application Registry', purpose: 'Connected spoke app registration and origin verification.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-016' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
          ],
          test_cases: [{ test_case_id: 'TC-024', test_case: 'Verify application registration persists', expected_result: 'ConnectedApp record created with domain whitelist', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-016', phase_ref_id: 'PH-01', type: 'User Story', user_group: 'System Administrator', name: 'Manage Platform Settings',
            description: 'As a System Administrator, I want to manage global settings and register connected applications so that the platform is properly configured.',
            complexity: 'Low', effort: '3', priority: 'Must', status: 'Done', flow_item_refs: [],
            acceptance_criteria: [
              { ac_id: 'AC-085', given: 'Admin opens Settings page', when: 'They register a new application', then: 'ConnectedApp record created with correct domainWhitelist', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
            ],
          }],
        },
          {
          function_id: 'FUNC-018', phase_ref_id: ['PH-01'], type: 'Use Case', name: 'Edit User Profile',
          description: 'Authenticated user views and updates their profile information.', complexity: 'Low', effort: '2',
          flow_item_refs: [],
          pages: [{ page_id: 'PAGE-017', name: 'User Profile', purpose: 'Profile editing with name, avatar, and role display.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-018' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
          test_cases: [{ test_case_id: 'TC-026', test_case: 'Verify profile update persists', expected_result: 'User firstName/lastName updated via API', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-018', phase_ref_id: 'PH-01', type: 'User Story', user_group: 'System Administrator', name: 'Edit My Profile',
            description: 'As an authenticated user, I want to edit my profile so that my personal information is accurate.',
            complexity: 'Low', effort: '2', priority: 'Should', status: 'Done', flow_item_refs: [],
            acceptance_criteria: [
              { ac_id: 'AC-087', given: 'User navigates to Profile page', when: 'They edit and save their name', then: 'User record updated and UI reflects changes', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
            ],
          }],
        },
        ],
      },
      // ═══════════════════════════════════════════════════════════
      // CAP-002: Operations & Monitoring — 4 UCs
      // ═══════════════════════════════════════════════════════════
      {
        capability_id: 'CAP-002', value_stream_ref_ids: ['VS-006'], phase_ref_id: ['PH-01'], type: 'Experience',
        name: 'Operations & Monitoring', description: 'Support ticket management, notification templates, spoke health monitoring, and messaging configuration.',
        complexity: 'Medium', effort: '13', flow_item_refs: ['FI-006'],
        use_cases: [
          {
            function_id: 'FUNC-015', phase_ref_id: ['PH-01'], type: 'Use Case', name: 'Manage Support Tickets',
            description: 'Admin views, triages, and resolves support tickets.', complexity: 'Medium', effort: '5',
            flow_item_refs: [],
            pages: [{ page_id: 'PAGE-013', name: 'Support Ticket Dashboard', purpose: 'Ticket list with status pipeline, priority filters, and assignment.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-015' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
            test_cases: [{ test_case_id: 'TC-023', test_case: 'Verify ticket status transitions', expected_result: 'Ticket moves through OPEN→IN_PROGRESS→RESOLVED→CLOSED', actual_result: 'Verified', status: 'Pass' }],
            user_stories: [
              { detail_id: 'DET-015', phase_ref_id: 'PH-01', type: 'User Story', user_group: 'System Administrator', name: 'Manage Support Tickets',
                description: 'As a System Administrator, I want to view and manage support tickets so that I can resolve user issues efficiently.',
                complexity: 'Medium', effort: '5', priority: 'Should', status: 'Done', flow_item_refs: [],
                acceptance_criteria: [
                  { ac_id: 'AC-083', given: 'Admin opens Support page', when: 'They view ticket list', then: 'Tickets displayed with status, priority, and assignee', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
                  { ac_id: 'AC-084', given: 'Ticket is OPEN', when: 'Admin assigns and starts work', then: 'Status transitions to IN_PROGRESS per SM-004', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
          {
          function_id: 'FUNC-017', phase_ref_id: ['PH-01'], type: 'Use Case', name: 'Configure Notification Templates',
          description: 'Admin creates notification templates and views dispatch history.', complexity: 'Medium', effort: '5',
          flow_item_refs: [],
          pages: [{ page_id: 'PAGE-016', name: 'Notification Management', purpose: 'Template editor, channel config, test sends, and outbound logs.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-017' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
          test_cases: [{ test_case_id: 'TC-025', test_case: 'Verify template Handlebars rendering', expected_result: 'Variables interpolated correctly in preview', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-017', phase_ref_id: 'PH-01', type: 'User Story', user_group: 'System Administrator', name: 'Manage Notification Templates',
            description: 'As a System Administrator, I want to create and test notification templates so that automated communications are properly formatted.',
            complexity: 'Medium', effort: '5', priority: 'Should', status: 'Done', flow_item_refs: [],
            acceptance_criteria: [
              { ac_id: 'AC-086', given: 'Admin creates a notification template', when: 'They preview with test data', then: 'Handlebars variables correctly interpolated in rendered output', test_type: 'Integration', validation_method: 'Manual', owner: 'Engineer', status: 'Pass' },
            ],
          }],
        },
          {
          function_id: 'FUNC-060', phase_ref_id: ['PH-01'], type: 'Use Case', name: 'Monitor Spoke Health',
          description: 'Spoke admin monitors connection health, views tickets, browses logs, and validates AI responses.', complexity: 'Medium', effort: '8',
          flow_item_refs: ['FI-006'],
          pages: [
            { page_id: 'PAGE-040', name: 'Connection Health Dashboard', purpose: 'Gateway connectivity monitoring and WebSocket status.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-060' }], flow_item_refs: ['FI-006'], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
            { page_id: 'PAGE-041', name: 'Spoke Tickets Dashboard', purpose: 'Spoke-scoped support ticket viewer.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-060' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
            { page_id: 'PAGE-042', name: 'Spoke Logs Dashboard', purpose: 'Spoke-scoped centralized log viewer.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-060' }], flow_item_refs: ['FI-006'], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
            { page_id: 'PAGE-043', name: 'AI Validation Dashboard', purpose: 'AI response quality validation and monitoring.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-060' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
          ],
          test_cases: [{ test_case_id: 'TC-060', test_case: 'Verify health dashboard shows WebSocket status', expected_result: 'Connection state reflected in real-time', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-060', phase_ref_id: 'PH-01', type: 'User Story', user_group: 'System Administrator', name: 'Monitor Spoke Health',
            description: 'As a spoke admin, I want to monitor connection health, tickets, logs, and AI quality so that I can maintain spoke reliability.',
            complexity: 'Medium', effort: '8', priority: 'Should', status: 'Done', flow_item_refs: ['FI-006'],
            acceptance_criteria: [
              { ac_id: 'AC-120', given: 'Spoke admin opens Health Dashboard', when: 'Gateway connection is active', then: 'Real-time WebSocket status and API latency metrics displayed', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
            ],
          }],
        },
          {
          function_id: 'FUNC-061', phase_ref_id: ['PH-01'], type: 'Use Case', name: 'Configure Spoke Messaging',
          description: 'Spoke admin manages email templates and in-app alert rules.', complexity: 'Low', effort: '3',
          flow_item_refs: [],
          pages: [
            { page_id: 'PAGE-044', name: 'Email Templates', purpose: 'Spoke-scoped email template management.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-061' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
            { page_id: 'PAGE-045', name: 'In-App Alerts', purpose: 'Alert notification rule configuration.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-061' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
          ],
          test_cases: [{ test_case_id: 'TC-061', test_case: 'Verify email template CRUD', expected_result: 'Templates persisted and rendered correctly', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-061', phase_ref_id: 'PH-01', type: 'User Story', user_group: 'System Administrator', name: 'Manage Spoke Messaging',
            description: 'As a spoke admin, I want to manage email templates and alert configurations so that automated communications work correctly.',
            complexity: 'Low', effort: '3', priority: 'Should', status: 'Done', flow_item_refs: [],
            acceptance_criteria: [
              { ac_id: 'AC-121', given: 'Spoke admin opens Email Templates', when: 'They create a template', then: 'Template saved and available for dispatch', test_type: 'Integration', validation_method: 'Manual', owner: 'Engineer', status: 'Pass' },
            ],
          }],
        },
        ],
      },
      // ═══════════════════════════════════════════════════════════
      // CAP-003: Data Platform — 4 UCs
      // ═══════════════════════════════════════════════════════════
      {
        capability_id: 'CAP-003', value_stream_ref_ids: ['VS-005'], phase_ref_id: ['PH-02'], type: 'Experience',
        name: 'Data Platform', description: 'Data modeling, dynamic spoke objects, external database connections, and form binding configuration.',
        complexity: 'Medium', effort: '13', flow_item_refs: [],
        use_cases: [
          {
            function_id: 'FUNC-012', phase_ref_id: ['PH-02'], type: 'Use Case', name: 'Design Data Models',
            description: 'Developer designs data schemas with relational fields visually.', complexity: 'Medium', effort: '5',
            flow_item_refs: [],
            pages: [{ page_id: 'PAGE-009', name: 'Data Modeler', purpose: 'Drag-and-drop entity relationship designer.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-012' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
            test_cases: [{ test_case_id: 'TC-017', test_case: 'Verify entity creation persists ModelMetadata', expected_result: 'Record saved with fields', actual_result: 'Verified', status: 'Pass' }],
            user_stories: [
              { detail_id: 'DET-012', phase_ref_id: 'PH-02', type: 'User Story', user_group: 'Developer', name: 'Design Data Models Visually',
                description: 'As a Developer, I want to define data models with relational fields in a visual interface so that schema design is accessible.',
                complexity: 'Medium', effort: '5', priority: 'Should', status: 'Done', flow_item_refs: [],
                acceptance_criteria: [
                  { ac_id: 'AC-025', given: 'Developer opens Data Model Designer', when: 'They create entities and relationships', then: 'ModelMetadata records persisted with correct field definitions', test_type: 'Integration', validation_method: 'Manual', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
          {
          function_id: 'FUNC-019', phase_ref_id: ['PH-02'], type: 'Use Case', name: 'Manage Data Sources',
          description: 'Admin configures external database connections and monitors status.', complexity: 'Medium', effort: '5',
          flow_item_refs: [],
          pages: [{ page_id: 'PAGE-018', name: 'Data Sources', purpose: 'External database connection configuration and health monitoring.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-019' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
          test_cases: [{ test_case_id: 'TC-027', test_case: 'Verify data source connection test', expected_result: 'Connection validated and status reported', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-019', phase_ref_id: 'PH-02', type: 'User Story', user_group: 'System Administrator', name: 'Manage Data Sources',
            description: 'As a System Administrator, I want to configure external database connections so that data can flow between systems.',
            complexity: 'Medium', effort: '5', priority: 'Should', status: 'Done', flow_item_refs: [],
            acceptance_criteria: [
              { ac_id: 'AC-088', given: 'Admin opens Storage page', when: 'They configure a data source', then: 'DataSourceConnection record persisted with connection string', test_type: 'Integration', validation_method: 'Manual', owner: 'Engineer', status: 'Pass' },
            ],
          }],
        },
          {
          function_id: 'FUNC-022', phase_ref_id: ['PH-02'], type: 'Use Case', name: 'Manage Spoke Objects',
          description: 'Admin and spoke users manage dynamic spoke objects and define schemas visually.', complexity: 'Medium', effort: '8',
          flow_item_refs: [],
          pages: [
            { page_id: 'PAGE-019', name: 'Spoke Objects Page', purpose: 'Dynamic spoke object record management.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-022b' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
            { page_id: 'PAGE-020', name: 'Spoke Schema Studio', purpose: 'Visual spoke object schema designer.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-022b' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
          ],
          test_cases: [{ test_case_id: 'TC-028', test_case: 'Verify spoke object creation with dynamic fields', expected_result: 'SpokeObjectStore record created with correct schema', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-022b', phase_ref_id: 'PH-02', type: 'User Story', user_group: 'Developer', name: 'Manage Spoke Objects',
            description: 'As a developer, I want to create dynamic spoke objects and define their schemas so that spoke apps have self-service data management.',
            complexity: 'Medium', effort: '8', priority: 'Must', status: 'Done', flow_item_refs: [],
            acceptance_criteria: [
              { ac_id: 'AC-089', given: 'User opens Spoke Objects page', when: 'They create a new spoke object record', then: 'Record persisted with tenant and app scoping', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
            ],
          }],
        },
          {
          function_id: 'FUNC-062', phase_ref_id: ['PH-02'], type: 'Use Case', name: 'Configure Form Bindings',
          description: 'Spoke admin configures data bindings for dynamic forms.', complexity: 'Low', effort: '3',
          flow_item_refs: [],
          pages: [{ page_id: 'PAGE-046', name: 'Forms Binding Page', purpose: 'Data binding configuration for spoke forms.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-062' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
          test_cases: [{ test_case_id: 'TC-062', test_case: 'Verify form binding generates from JSON Schema', expected_result: 'Form fields auto-generated from schema introspection', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-062', phase_ref_id: 'PH-02', type: 'User Story', user_group: 'Developer', name: 'Configure Spoke Form Bindings',
            description: 'As a developer, I want to configure data bindings for spoke forms so that forms are auto-generated from data models.',
            complexity: 'Low', effort: '3', priority: 'Should', status: 'Done', flow_item_refs: [],
            acceptance_criteria: [
              { ac_id: 'AC-122', given: 'Developer opens Forms Binding page', when: 'They bind a data model', then: 'JSON Schema introspection generates appropriate form fields', test_type: 'Integration', validation_method: 'Manual', owner: 'Engineer', status: 'Pass' },
            ],
          }],
        },
        ],
      },
      // ═══════════════════════════════════════════════════════════
      // CAP-004: AI Intelligence Studio — 7 UCs
      // ═══════════════════════════════════════════════════════════
      {
        capability_id: 'CAP-004', value_stream_ref_ids: ['VS-002'], phase_ref_id: ['PH-03'], type: 'Experience',
        name: 'AI Intelligence Studio', description: 'Agent configuration, skill management, tool registry, knowledge bases, provider settings, chatbot sessions, and execution observability.',
        complexity: 'High', effort: '21', flow_item_refs: ['FI-002', 'FI-003'],
        use_cases: [
          {
            function_id: 'FUNC-003', phase_ref_id: ['PH-03'], type: 'Use Case', name: 'Configure AI Agents',
            description: 'Admin creates and configures AI agent personas with system prompts, model bindings, and tool grants.', complexity: 'High', effort: '8',
            flow_item_refs: [],
            pages: [{ page_id: 'PAGE-003', name: 'Agents Manager', purpose: 'CRUD for AI agent personas with provider/model selection.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-003' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
            test_cases: [
              { test_case_id: 'TC-005', test_case: 'Verify agent creation with all providers', expected_result: 'Agent persisted with correct provider/model', actual_result: 'Verified', status: 'Pass' },
              { test_case_id: 'TC-006', test_case: 'Verify tool grants restrict agent capabilities', expected_result: 'Only granted tools appear in runtime schema', actual_result: 'Verified', status: 'Pass' },
            ],
            user_stories: [
              { detail_id: 'DET-003', phase_ref_id: 'PH-03', type: 'User Story', user_group: 'System Administrator', name: 'Configure AI Agent',
                description: 'As a System Administrator, I want to configure an AI agent with a system prompt, model, and provider so that it serves a specific business function.',
                complexity: 'High', effort: '8', priority: 'Must', status: 'Done', flow_item_refs: [],
                acceptance_criteria: [
                  { ac_id: 'AC-006', given: 'Admin navigates to Intelligence → Agents', when: 'They create an agent with name, prompt, model, and provider', then: 'AiAgent record is persisted with correct fields', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-007', given: 'Admin configures an agent', when: 'They select a provider', then: 'ALL active providers (OpenAI, Anthropic, Gemini) appear in dropdown', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
                  { ac_id: 'AC-008', given: 'An agent exists', when: 'Admin grants tools via tool assignment UI', then: 'AiToolGrant junctions created AND agent runtime schema includes only granted tools', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
          {
          function_id: 'FUNC-025', phase_ref_id: ['PH-03'], type: 'Use Case', name: 'Manage Agent Skills',
          description: 'Admin creates skill bundles and assigns them to agents.', complexity: 'Medium', effort: '5',
          flow_item_refs: [],
          pages: [{ page_id: 'PAGE-023', name: 'AI Skills', purpose: 'Skill bundle CRUD and agent assignment.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-025' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
          test_cases: [{ test_case_id: 'TC-031', test_case: 'Verify skill assignment to agent', expected_result: 'AgentSkill junction persisted', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-025', phase_ref_id: 'PH-03', type: 'User Story', user_group: 'System Administrator', name: 'Manage AI Skills',
            description: 'As a System Administrator, I want to create skill bundles and assign them to agents so that agent capabilities are composable.',
            complexity: 'Medium', effort: '5', priority: 'Should', status: 'Done', flow_item_refs: [],
            acceptance_criteria: [
              { ac_id: 'AC-092', given: 'Admin creates a skill bundle', when: 'They assign it to an agent', then: 'AiSkill and AgentSkill junction records persisted', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
            ],
          }],
        },
          {
          function_id: 'FUNC-026', phase_ref_id: ['PH-03'], type: 'Use Case', name: 'Manage Tool Registry',
          description: 'Admin manages the tool registry, configures input schemas, and sets mutation flags.', complexity: 'Medium', effort: '5',
          flow_item_refs: ['FI-003'],
          pages: [{ page_id: 'PAGE-024', name: 'Tool Management', purpose: 'Tool registry with built-in/connector categorization.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-026' }], flow_item_refs: ['FI-003'], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
          test_cases: [{ test_case_id: 'TC-032', test_case: 'Verify tool input schema validation', expected_result: 'Invalid schema rejected with error message', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-026', phase_ref_id: 'PH-03', type: 'User Story', user_group: 'System Administrator', name: 'Manage AI Tool Registry',
            description: 'As a System Administrator, I want to manage the tool registry so that agents have correctly configured tool capabilities.',
            complexity: 'Medium', effort: '5', priority: 'Must', status: 'Done', flow_item_refs: ['FI-003'],
            acceptance_criteria: [
              { ac_id: 'AC-093', given: 'Admin opens Tool Management', when: 'They create a connector tool', then: 'AiTool record persisted with inputSchema and isMutation flag', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
            ],
          }],
        },
          {
          function_id: 'FUNC-027', phase_ref_id: ['PH-03'], type: 'Use Case', name: 'Manage Knowledge Bases',
          description: 'Admin uploads documents, configures embeddings, and tests RAG retrieval.', complexity: 'Medium', effort: '8',
          flow_item_refs: [],
          pages: [{ page_id: 'PAGE-025', name: 'Knowledge Studio', purpose: 'Document management, embedding config, and retrieval testing.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-027' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
          test_cases: [{ test_case_id: 'TC-033', test_case: 'Verify document upload creates embeddings', expected_result: 'KnowledgeDocument and KnowledgeEmbedding records created', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-027', phase_ref_id: 'PH-03', type: 'User Story', user_group: 'System Administrator', name: 'Manage Knowledge Bases',
            description: 'As a System Administrator, I want to upload documents and configure embeddings so that agents can perform RAG-grounded responses.',
            complexity: 'Medium', effort: '8', priority: 'Must', status: 'Done', flow_item_refs: [],
            acceptance_criteria: [
              { ac_id: 'AC-094', given: 'Admin uploads a document to Knowledge Studio', when: 'Embedding pipeline runs', then: 'KnowledgeDocument and KnowledgeEmbedding records created with vector data', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
            ],
          }],
        },
          {
          function_id: 'FUNC-028', phase_ref_id: ['PH-03'], type: 'Use Case', name: 'Configure AI Providers',
          description: 'Admin configures LLM providers with API keys and model settings.', complexity: 'Low', effort: '3',
          flow_item_refs: [],
          pages: [{ page_id: 'PAGE-026', name: 'AI Settings', purpose: 'LLM provider config with key management and model selection.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-028' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
          test_cases: [{ test_case_id: 'TC-034', test_case: 'Verify provider config saves API key', expected_result: 'AiProviderConfig updated with encrypted key', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-028', phase_ref_id: 'PH-03', type: 'User Story', user_group: 'System Administrator', name: 'Configure AI Providers',
            description: 'As a System Administrator, I want to configure LLM providers with API keys so that agents can use different AI models.',
            complexity: 'Low', effort: '3', priority: 'Must', status: 'Done', flow_item_refs: [],
            acceptance_criteria: [
              { ac_id: 'AC-095', given: 'Admin opens AI Settings', when: 'They configure an API key for OpenAI', then: 'AiProviderConfig record created/updated with encrypted key', test_type: 'Integration', validation_method: 'Manual', owner: 'Engineer', status: 'Pass' },
            ],
          }],
        },
          {
          function_id: 'FUNC-029', phase_ref_id: ['PH-03'], type: 'Use Case', name: 'Browse Execution Logs',
          description: 'Admin browses AI execution logs for debugging and monitoring.', complexity: 'Low', effort: '3',
          flow_item_refs: ['FI-002'],
          pages: [{ page_id: 'PAGE-027', name: 'AI Logs', purpose: 'AI invocation logs with timing, tokens, and tool traces.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-029' }], flow_item_refs: ['FI-002'], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
          test_cases: [{ test_case_id: 'TC-035', test_case: 'Verify AI log shows tool call traces', expected_result: 'Tool invocations displayed with input/output', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-029', phase_ref_id: 'PH-03', type: 'User Story', user_group: 'System Administrator', name: 'Browse AI Execution Logs',
            description: 'As a System Administrator, I want to browse AI execution logs so that I can debug and monitor agent behavior.',
            complexity: 'Low', effort: '3', priority: 'Should', status: 'Done', flow_item_refs: ['FI-002'],
            acceptance_criteria: [
              { ac_id: 'AC-096', given: 'Admin opens AI Logs', when: 'They filter by agent', then: 'Execution logs displayed with timing, token usage, and tool call details', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
            ],
          }],
        },
          {
          function_id: 'FUNC-024', phase_ref_id: ['PH-03'], type: 'Use Case', name: 'Manage Chatbot Sessions',
          description: 'Admin manages chatbot configurations and reviews conversation sessions.', complexity: 'Medium', effort: '5',
          flow_item_refs: ['FI-002'],
          pages: [{ page_id: 'PAGE-022', name: 'Chatbot Studio', purpose: 'Chatbot configuration, session viewer, and response analysis.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-024' }], flow_item_refs: ['FI-002'], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
          test_cases: [{ test_case_id: 'TC-030', test_case: 'Verify chatbot session list loads', expected_result: 'Recent sessions displayed with message counts', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-024', phase_ref_id: 'PH-03', type: 'User Story', user_group: 'System Administrator', name: 'Manage Chatbot Sessions',
            description: 'As a System Administrator, I want to review chatbot sessions and configure response behavior so that AI interactions are monitored.',
            complexity: 'Medium', effort: '5', priority: 'Should', status: 'Done', flow_item_refs: ['FI-002'],
            acceptance_criteria: [
              { ac_id: 'AC-091', given: 'Admin opens Chatbot Studio', when: 'They view recent sessions', then: 'Session list shows messages, agent, and timestamps', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
            ],
          }],
        },
        ],
      },
      // ═══════════════════════════════════════════════════════════
      // CAP-005: Workflow & Automation — 4 UCs
      // ═══════════════════════════════════════════════════════════
      {
        capability_id: 'CAP-005', value_stream_ref_ids: ['VS-002', 'VS-005'], phase_ref_id: ['PH-03'], type: 'Experience',
        name: 'Workflow & Automation', description: 'Visual workflow building, agent sandbox testing, integration connectors, and spoke workflow testing.',
        complexity: 'High', effort: '13', flow_item_refs: ['FI-002', 'FI-004'],
        use_cases: [
          {
            function_id: 'FUNC-004', phase_ref_id: ['PH-03'], type: 'Use Case', name: 'Build Visual Workflows',
            description: 'Admin designs multi-step AI workflows with conditional steps, LLM evaluations, and API triggers.', complexity: 'High', effort: '13',
            flow_item_refs: ['FI-004'],
            pages: [{ page_id: 'PAGE-004', name: 'Workflow Builder', purpose: 'React Flow visual workflow designer.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-004' }], flow_item_refs: ['FI-004'], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
            test_cases: [{ test_case_id: 'TC-007', test_case: 'Verify workflow executes steps sequentially', expected_result: 'Steps chain with rolling context', actual_result: 'Verified', status: 'Pass' }],
            user_stories: [
              { detail_id: 'DET-004', phase_ref_id: 'PH-03', type: 'User Story', user_group: 'System Administrator', name: 'Build Visual Workflows',
                description: 'As a System Administrator, I want to build visual workflows with conditional steps and LLM evaluations so that I can automate complex business processes.',
                complexity: 'High', effort: '13', priority: 'Must', status: 'Done', flow_item_refs: ['FI-004'],
                acceptance_criteria: [
                  { ac_id: 'AC-009', given: 'Admin opens Workflow Builder', when: 'They connect nodes via React Flow', then: 'Workflow definition serialized as rfNodes/rfEdges JSON', test_type: 'E2E', validation_method: 'Manual', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-010', given: 'Workflow is activated', when: 'Triggered by agent or cron', then: 'Orchestrator executes steps sequentially with rolling context map', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-011', given: 'A workflow step fails', when: 'Error handling is configured', then: 'globalErrorWorkflowId fallback is triggered', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
          {
            function_id: 'FUNC-005', phase_ref_id: ['PH-03'], type: 'Use Case', name: 'Test Agents in Sandbox',
            description: 'Admin tests agents in an isolated sandbox before activation.', complexity: 'Medium', effort: '5',
            flow_item_refs: ['FI-002'],
            pages: [{ page_id: 'PAGE-005', name: 'Agent Playground', purpose: 'Sandbox chat interface for testing agents without production data.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-005' }], flow_item_refs: ['FI-002'], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
            test_cases: [{ test_case_id: 'TC-008', test_case: 'Verify playground uses test session tables', expected_result: 'AiTestChatSession used instead of AiChatSession', actual_result: 'Verified', status: 'Pass' }],
            user_stories: [
              { detail_id: 'DET-005', phase_ref_id: 'PH-03', type: 'User Story', user_group: 'System Administrator', name: 'Test Agent in Sandbox',
                description: 'As a System Administrator, I want to test an agent in a sandbox before activating it so that I can validate behavior without affecting production.',
                complexity: 'Medium', effort: '5', priority: 'Should', status: 'Done', flow_item_refs: ['FI-002'],
                acceptance_criteria: [
                  { ac_id: 'AC-012', given: 'Admin opens Agent Playground', when: 'They send a test message', then: 'Response uses AiTestChatSession/AiTestChatMessage with full isolation', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
          {
          function_id: 'FUNC-033', phase_ref_id: ['PH-03'], type: 'Use Case', name: 'Manage Integration Connectors',
          description: 'Admin configures external integration connectors.', complexity: 'Medium', effort: '5',
          flow_item_refs: [],
          pages: [{ page_id: 'PAGE-028', name: 'Integrations Hub', purpose: 'External connector configuration and sync management.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-033' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
          test_cases: [{ test_case_id: 'TC-036', test_case: 'Verify connector creation persists', expected_result: 'IntegrationConnector record created', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-033', phase_ref_id: 'PH-03', type: 'User Story', user_group: 'System Administrator', name: 'Manage External Connectors',
            description: 'As a System Administrator, I want to configure external connectors so that data can flow between the platform and third-party systems.',
            complexity: 'Medium', effort: '5', priority: 'Should', status: 'Done', flow_item_refs: [],
            acceptance_criteria: [
              { ac_id: 'AC-097', given: 'Admin opens Integrations Hub', when: 'They create a connector', then: 'IntegrationConnector record persisted with auth config', test_type: 'Integration', validation_method: 'Manual', owner: 'Engineer', status: 'Pass' },
            ],
          }],
        },
          {
          function_id: 'FUNC-063', phase_ref_id: ['PH-03'], type: 'Use Case', name: 'Test Workflow Execution',
          description: 'Spoke admin tests workflow execution in a sandbox environment.', complexity: 'Low', effort: '3',
          flow_item_refs: ['FI-004'],
          pages: [{ page_id: 'PAGE-047', name: 'Workflow Tester', purpose: 'Workflow execution sandbox with step-by-step tracing.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-063' }], flow_item_refs: ['FI-004'], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
          test_cases: [{ test_case_id: 'TC-063', test_case: 'Verify workflow test execution returns results', expected_result: 'Step outputs displayed in test trace', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-063', phase_ref_id: 'PH-03', type: 'User Story', user_group: 'Developer', name: 'Test Workflows in Sandbox',
            description: 'As a developer, I want to test workflows in a sandbox so that I can validate automation logic before activation.',
            complexity: 'Low', effort: '3', priority: 'Should', status: 'Done', flow_item_refs: ['FI-004'],
            acceptance_criteria: [
              { ac_id: 'AC-123', given: 'Developer opens Workflow Tester', when: 'They trigger a test execution', then: 'Step-by-step results displayed with rolling context', test_type: 'Integration', validation_method: 'Manual', owner: 'Engineer', status: 'Pass' },
            ],
          }],
        },
        ],
      },
      // ═══════════════════════════════════════════════════════════
      // CAP-006: AI Chat Overlay — 4+2 UCs
      // ═══════════════════════════════════════════════════════════
      {
        capability_id: 'CAP-006', value_stream_ref_ids: ['VS-002', 'VS-006'], phase_ref_id: ['PH-03', 'PH-04'], type: 'Experience',
        name: 'AI Chat Overlay', description: 'Global, page-aware AI assistant overlay providing contextual chat, streaming responses, DOM intelligence, context inspection, and agent routing across admin and customer portals.',
        complexity: 'High', effort: '13', flow_item_refs: ['FI-002', 'FI-006'],
        use_cases: [
          {
            function_id: 'FUNC-070', phase_ref_id: ['PH-03'], type: 'Use Case', name: 'Resolve Page-Aware Agent',
            description: 'Provide an AI chat interface that resolves the mapped agent for the current route and passes page context.',
            complexity: 'Medium', effort: '3', flow_item_refs: ['FI-002'],
            pages: [{ page_id: 'PAGE-050', name: 'Admin Chat Overlay', purpose: 'Global floating AI panel in admin-app', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-070' }], flow_item_refs: ['FI-002'], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
            test_cases: [
              { test_case_id: 'TC-070', test_case: 'Verify overlay opens and displays context tab', expected_result: 'Overlay expands and displays context info properly', actual_result: 'Verified', status: 'Pass' },
              { test_case_id: 'TC-071', test_case: 'Verify proper agent mapped based on route', expected_result: 'Route resolution returns correct agent id', actual_result: 'Verified', status: 'Pass' }
            ],
            user_stories: [{
              detail_id: 'DET-070', phase_ref_id: 'PH-03', type: 'User Story', user_group: 'System Administrator', name: 'Admin Chat with Context',
              description: 'As an Admin, I want a global AI chat overlay that reads what is on my current admin page so that I get contextual help while managing the platform.',
              complexity: 'Medium', effort: '3', priority: 'Must', status: 'Done', flow_item_refs: ['FI-002'],
              acceptance_criteria: [
                { ac_id: 'AC-150', given: 'Admin opens the chat panel', when: 'The API resolves the route', then: 'The appropriate page or route agent is active', test_type: 'E2E', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                { ac_id: 'AC-151', given: 'Admin switches across pages with different agents', when: 'Agent changes exist', then: 'A handoff banner signals the agent transfer explicitly', test_type: 'Integration', validation_method: 'Manual', owner: 'QA', status: 'Pass' }
              ],
            }],
          },
          {
            function_id: 'FUNC-071', phase_ref_id: ['PH-03'], type: 'Use Case', name: 'Execute DOM Actions',
            description: 'AI executes DOM interactions generated from responses to assist admins with platform configuration.',
            complexity: 'High', effort: '5', flow_item_refs: [],
            pages: [],
            test_cases: [{ test_case_id: 'TC-072', test_case: 'Verify AI can dispatch DOM actions', expected_result: 'DOM inputs properly updated or clicked via WS commands', actual_result: 'Verified', status: 'Pass' }],
            user_stories: [{
              detail_id: 'DET-071', phase_ref_id: 'PH-03', type: 'User Story', user_group: 'System Administrator', name: 'Admin Form Auto-Fill',
              description: 'As an Admin, I want the AI to scan and fill form fields on the current page so that I can speed up data entry.',
              complexity: 'High', effort: '5', priority: 'Should', status: 'Done', flow_item_refs: [],
              acceptance_criteria: [
                { ac_id: 'AC-152', given: 'Admin sends a message', when: 'Chat overlay auto-scans the DOM', then: 'Interactive elements are captured and passed to the backend respecting max byte budgets', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                { ac_id: 'AC-153', given: 'AI returns a dom_fill action in its response via WS', when: 'The WS receives the CHAT_UI_ACTION', then: 'The targeted native input element is updated without refresh', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' }
              ],
            }],
          },
          {
          function_id: 'FUNC-035', phase_ref_id: ['PH-04'], type: 'Use Case', name: 'Configure Page Agent Routes',
          description: 'Spoke admin configures AI page actions and agent routing for CMS pages.', complexity: 'Medium', effort: '5',
          flow_item_refs: ['FI-002'],
          pages: [
            { page_id: 'PAGE-031', name: 'Page Actions', purpose: 'AI-accessible page action definitions.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-035' }], flow_item_refs: ['FI-002'], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
            { page_id: 'PAGE-032', name: 'Page Management', purpose: 'Agent-to-page routing configuration.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-035' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
          ],
          test_cases: [{ test_case_id: 'TC-038', test_case: 'Verify page agent route creates PageAgentRoute record', expected_result: 'Agent correctly routed for target page', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-035', phase_ref_id: 'PH-04', type: 'User Story', user_group: 'System Administrator', name: 'Configure Page AI Routing',
            description: 'As a spoke admin, I want to configure which AI agent handles each page so that contextual chat is available on the correct pages.',
            complexity: 'Medium', effort: '5', priority: 'Should', status: 'Done', flow_item_refs: ['FI-002'],
            acceptance_criteria: [
              { ac_id: 'AC-099', given: 'Admin maps an agent to a page', when: 'Customer opens that page', then: 'Chat overlay uses the mapped agent for contextual responses', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
            ],
          }],
        },
          {
            function_id: 'FUNC-011', phase_ref_id: ['PH-04'], type: 'Use Case', name: 'Chat with Page-Aware AI',
            description: 'Customer interacts with contextual AI assistants on portal pages.', complexity: 'Medium', effort: '5',
            flow_item_refs: ['FI-002'],
            pages: [{ page_id: 'PAGE-008', name: 'Chat Overlay', purpose: 'Floating AI chat panel with streaming responses.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-011' }], flow_item_refs: ['FI-002'], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
            test_cases: [{ test_case_id: 'TC-016', test_case: 'Verify page agent routing', expected_result: 'Correct agent selected per PageAgentRoute', actual_result: 'Verified', status: 'Pass' }],
            user_stories: [
              { detail_id: 'DET-011', phase_ref_id: 'PH-04', type: 'User Story', user_group: 'Customer', name: 'Chat with Page-Aware AI',
                description: 'As a Customer, I want to chat with an AI assistant that has context about the current page so that I get relevant help.',
                complexity: 'Medium', effort: '5', priority: 'Must', status: 'Done', flow_item_refs: ['FI-002'],
                acceptance_criteria: [
                  { ac_id: 'AC-023', given: 'Customer opens chat overlay', when: 'They send a message', then: 'Request routes to page chatAgentId AND response streams via WebSocket', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
                  { ac_id: 'AC-024', given: 'Page has a PageAgentRoute', when: 'Customer is on that page', then: 'Correct agent is automatically selected', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
          {
            function_id: 'FUNC-072', phase_ref_id: ['PH-03'], type: 'Use Case', name: 'Stream Chat Responses',
            description: 'Render AI responses streamed via WebSocket with markdown formatting, code block highlighting, and tool call card display.', complexity: 'Medium', effort: '5',
            flow_item_refs: ['FI-002'],
            pages: [],
            test_cases: [
              { test_case_id: 'TC-074', test_case: 'Verify streaming tokens render incrementally', expected_result: 'Tokens appear character-by-character in chat bubble', actual_result: 'Verified', status: 'Pass' },
              { test_case_id: 'TC-075', test_case: 'Verify tool call cards display with label and status', expected_result: 'Tool cards show tool name, status badge, and expandable result', actual_result: 'Verified', status: 'Pass' },
            ],
            user_stories: [{
              detail_id: 'DET-072', phase_ref_id: 'PH-03', type: 'User Story', user_group: 'System Administrator', name: 'View Streaming AI Responses',
              description: 'As an Admin, I want to see AI responses stream in real-time with proper formatting so that I can follow the assistant\'s reasoning.',
              complexity: 'Medium', effort: '5', priority: 'Must', status: 'Done', flow_item_refs: ['FI-002'],
              acceptance_criteria: [
                { ac_id: 'AC-160', given: 'Admin sends a message in the chat overlay', when: 'AI response streams via WebSocket', then: 'Tokens render incrementally with markdown formatting and code block syntax highlighting', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
                { ac_id: 'AC-161', given: 'AI response includes tool_call actions', when: 'Tool cards are rendered', then: 'Each tool card shows tool name, execution status badge, and expandable result payload', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
              ],
            }],
          },
          {
            function_id: 'FUNC-073', phase_ref_id: ['PH-03'], type: 'Use Case', name: 'Inspect Context Payload',
            description: 'View the resolved agent, page metadata, DOM snapshot summary, and copy context data to clipboard for debugging.', complexity: 'Low', effort: '3',
            flow_item_refs: [],
            pages: [],
            test_cases: [
              { test_case_id: 'TC-076', test_case: 'Verify context tab shows resolved agent and page metadata', expected_result: 'Agent name, route, and page title displayed', actual_result: 'Verified', status: 'Pass' },
              { test_case_id: 'TC-077', test_case: 'Verify copy button copies context JSON to clipboard', expected_result: 'Clipboard contains serialized context payload', actual_result: 'Verified', status: 'Pass' },
            ],
            user_stories: [{
              detail_id: 'DET-073', phase_ref_id: 'PH-03', type: 'User Story', user_group: 'System Administrator', name: 'Inspect Chat Context',
              description: 'As an Admin, I want to inspect what context the AI is using so that I can debug and verify agent behavior.',
              complexity: 'Low', effort: '3', priority: 'Should', status: 'Done', flow_item_refs: [],
              acceptance_criteria: [
                { ac_id: 'AC-162', given: 'Admin opens the Context Inspector tab', when: 'An agent is resolved', then: 'Resolved agent name, current route, page metadata, and DOM snapshot summary are displayed', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
                { ac_id: 'AC-163', given: 'Admin views Context Inspector', when: 'They click Copy', then: 'Full serialized context payload is copied to clipboard', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
              ],
            }],
          },
        ],
      },
      // ═══════════════════════════════════════════════════════════
      // CAP-007: No-Code Page Builder — 6 UCs
      // ═══════════════════════════════════════════════════════════
      {
        capability_id: 'CAP-007', value_stream_ref_ids: ['VS-003'], phase_ref_id: ['PH-04'], type: 'Experience',
        name: 'No-Code Page Builder', description: 'Visual page building, advanced code editing, brand theming, publishing lifecycle, A/B experimentation, and component sandbox.',
        complexity: 'High', effort: '21', flow_item_refs: ['FI-005'],
        use_cases: [
          {
            function_id: 'FUNC-006', phase_ref_id: ['PH-04'], type: 'Use Case', name: 'Build Visual Pages',
            description: 'Marketer builds pages by dragging components onto a canvas with real-time preview.', complexity: 'High', effort: '13',
            flow_item_refs: ['FI-005'],
            pages: [{ page_id: 'PAGE-006', name: 'Page Builder Canvas', purpose: 'Drag-and-drop visual page editor with component palette.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-006' }], flow_item_refs: ['FI-005'], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
            test_cases: [
              { test_case_id: 'TC-009', test_case: 'Verify component drag updates JSON AST', expected_result: 'AST contains new component node', actual_result: 'Verified', status: 'Pass' },
              { test_case_id: 'TC-010', test_case: 'Verify responsive viewport switching', expected_result: 'Preview scales to Desktop/Tablet/Mobile', actual_result: 'Verified', status: 'Pass' },
            ],
            user_stories: [
              { detail_id: 'DET-006', phase_ref_id: 'PH-04', type: 'User Story', user_group: 'Marketer', name: 'Drag-and-Drop Page Building',
                description: 'As a Marketer, I want to drag and drop components onto a canvas to create landing pages so that I do not depend on engineering.',
                complexity: 'High', effort: '13', priority: 'Must', status: 'Done', flow_item_refs: ['FI-005'],
                acceptance_criteria: [
                  { ac_id: 'AC-013', given: 'Marketer opens page builder', when: 'They drag a component onto the canvas', then: 'Page JSON AST is updated with the new component node', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
                  { ac_id: 'AC-014', given: 'Page is being edited', when: 'Marketer switches viewport size', then: 'Preview canvas resizes to selected viewport', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
                ],
              },
            ],
          },
          {
            function_id: 'FUNC-007', phase_ref_id: ['PH-04'], type: 'Use Case', name: 'Publish Page Revisions',
            description: 'Pages move through Draft→Review→Live lifecycle with immutable revision history.', complexity: 'High', effort: '8',
            flow_item_refs: ['FI-005'],
            pages: [], test_cases: [
              { test_case_id: 'TC-011', test_case: 'Verify save creates PageRevision', expected_result: 'New revision with incremented version', actual_result: 'Verified', status: 'Pass' },
              { test_case_id: 'TC-012', test_case: 'Verify status transition enforcement', expected_result: 'Only admin can promote REVIEW→LIVE', actual_result: 'Verified', status: 'Pass' },
            ],
            user_stories: [
              { detail_id: 'DET-007', phase_ref_id: 'PH-04', type: 'User Story', user_group: 'System Administrator', name: 'Page Revision Audit Trail',
                description: 'As an IT Admin, I want every page save to create an immutable revision so that I have a complete audit trail.',
                complexity: 'Medium', effort: '5', priority: 'Must', status: 'Done', flow_item_refs: [],
                acceptance_criteria: [
                  { ac_id: 'AC-015', given: 'A page exists', when: 'Content is saved', then: 'New PageRevision record created with incrementing version and full AST snapshot', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-016', given: 'Page is in DRAFT', when: 'Marketer submits for review', then: 'Status transitions to REVIEW AND only admin can promote to LIVE', test_type: 'E2E', validation_method: 'Automation', owner: 'QA', status: 'Pass' },
                ],
              },
            ],
          },
          {
            function_id: 'FUNC-008', phase_ref_id: ['PH-04'], type: 'Use Case', name: 'Configure A/B Experiments',
            description: 'Split test page variants with traffic allocation and conversion tracking.', complexity: 'High', effort: '13',
            flow_item_refs: [],
            pages: [], test_cases: [
              { test_case_id: 'TC-013', test_case: 'Verify experiment variant creation', expected_result: 'Experiment and ExperimentVariant records created', actual_result: 'Verified', status: 'Pass' },
            ],
            user_stories: [
              { detail_id: 'DET-008', phase_ref_id: 'PH-04', type: 'User Story', user_group: 'Marketer', name: 'Configure A/B Tests',
                description: 'As a Marketer, I want to configure A/B tests on a page so that I can optimize conversion rates.',
                complexity: 'High', effort: '13', priority: 'Could', status: 'Done', flow_item_refs: [],
                acceptance_criteria: [
                  { ac_id: 'AC-017', given: 'A published page exists', when: 'Marketer creates experiment with two variants', then: 'Experiment and ExperimentVariant records created', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-018', given: 'Experiment is active', when: 'User visits page', then: 'Gateway randomly serves variant A or B AND logs exposure', test_type: 'E2E', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
          {
          function_id: 'FUNC-036', phase_ref_id: ['PH-04'], type: 'Use Case', name: 'Edit Pages with Code IDE',
          description: 'Developer or power user edits page code directly with Monaco, live React rendering, and AI assistance.', complexity: 'High', effort: '13',
          flow_item_refs: ['FI-005'],
          pages: [{ page_id: 'PAGE-033', name: 'Advanced Page Builder', purpose: 'Monaco code editor with react-live preview, styles tab, data payloads, and AI assistant.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-036' }], flow_item_refs: ['FI-005'], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
          test_cases: [
            { test_case_id: 'TC-039', test_case: 'Verify Monaco editor syntax highlighting', expected_result: 'JSX syntax correctly highlighted', actual_result: 'Verified', status: 'Pass' },
            { test_case_id: 'TC-040', test_case: 'Verify react-live preview renders component', expected_result: 'Component preview updates on code change', actual_result: 'Verified', status: 'Pass' },
          ],
          user_stories: [{
            detail_id: 'DET-036', phase_ref_id: 'PH-04', type: 'User Story', user_group: 'Developer', name: 'Code-Level Page Editing',
            description: 'As a developer, I want to edit page code directly with Monaco and see live React previews so that I have fine-grained control over page output.',
            complexity: 'High', effort: '13', priority: 'Must', status: 'Done', flow_item_refs: ['FI-005'],
            acceptance_criteria: [
              { ac_id: 'AC-100', given: 'Developer opens Advanced Builder for a page', when: 'They write JSX in Monaco editor', then: 'react-live renders the component in real-time preview panel', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
              { ac_id: 'AC-101', given: 'Developer saves code in Advanced Builder', when: 'Save completes', then: 'Page record updated with new code content AND PageRevision created', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
            ],
          }],
        },
          {
          function_id: 'FUNC-034', phase_ref_id: ['PH-04'], type: 'Use Case', name: 'Configure Brand & Theming',
          description: 'Designer configures brand identity, color palette, and component styling for the spoke application.', complexity: 'Medium', effort: '5',
          flow_item_refs: [],
          pages: [
            { page_id: 'PAGE-029', name: 'Brand Settings', purpose: 'Brand identity, colors, typography, and logo configuration.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-034' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
            { page_id: 'PAGE-030', name: 'Component Theming', purpose: 'Component-level styling overrides and design system preview.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-034' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
          ],
          test_cases: [{ test_case_id: 'TC-037', test_case: 'Verify brand color changes apply to portal', expected_result: 'ThemeConfig updated and CSS variables reflected', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-034', phase_ref_id: 'PH-04', type: 'User Story', user_group: 'Designer', name: 'Configure Brand & Theming',
            description: 'As a Designer, I want to configure brand identity and component styling so that the portal matches brand guidelines.',
            complexity: 'Medium', effort: '5', priority: 'Must', status: 'Done', flow_item_refs: [],
            acceptance_criteria: [
              { ac_id: 'AC-098', given: 'Designer opens Brand settings', when: 'They update primary color', then: 'ThemeConfig updated AND portal CSS variables reflect the change', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
            ],
          }],
        },
          {
          function_id: 'FUNC-023', phase_ref_id: ['PH-02'], type: 'Use Case', name: 'Browse Component Sandbox',
          description: 'Developer browses live component showcases for UI pattern reference.', complexity: 'Medium', effort: '5',
          flow_item_refs: [],
          pages: [
            { page_id: 'PAGE-021', name: 'Sandbox Home', purpose: 'Index of all 8 component showcases.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-023b' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
          ],
          test_cases: [{ test_case_id: 'TC-029', test_case: 'Verify all 8 showcase routes load', expected_result: 'Each showcase renders without errors', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-023b', phase_ref_id: 'PH-02', type: 'User Story', user_group: 'Developer', name: 'Browse Component Sandbox',
            description: 'As a developer, I want to browse live component showcases so that I can reference UI patterns when building features.',
            complexity: 'Medium', effort: '5', priority: 'Should', status: 'Done', flow_item_refs: [],
            acceptance_criteria: [
              { ac_id: 'AC-090', given: 'Developer navigates to /sandbox', when: 'They open any showcase', then: 'Live component examples render with interactive demos', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
            ],
          }],
        },
        ],
      },
      // ═══════════════════════════════════════════════════════════
      // CAP-008: Developer Tools — 5 UCs
      // ═══════════════════════════════════════════════════════════
      {
        capability_id: 'CAP-008', value_stream_ref_ids: ['VS-004', 'VS-006'], phase_ref_id: ['PH-05', 'PH-06'], type: 'Experience',
        name: 'Developer Tools', description: 'API Studio with schema registry and mocks, assertion engine, interactive API documentation, and design-time blueprint governance.',
        complexity: 'High', effort: '21', flow_item_refs: ['FI-006'],
        use_cases: [
          {
            function_id: 'FUNC-009', phase_ref_id: ['PH-05'], type: 'Use Case', name: 'Manage API Schemas & Mocks',
            description: 'Developer manages OpenAPI schemas and configures mock specs with failure simulation.', complexity: 'Medium', effort: '8',
            flow_item_refs: [],
            pages: [{ page_id: 'PAGE-007', name: 'API Studio Workspace', purpose: 'Schema editor, mock config, and test runner.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-009' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
            test_cases: [{ test_case_id: 'TC-014', test_case: 'Verify mock returns schema-compliant response', expected_result: 'Response matches OpenAPI spec', actual_result: 'Verified', status: 'Pass' }],
            user_stories: [
              { detail_id: 'DET-009', phase_ref_id: 'PH-05', type: 'User Story', user_group: 'Developer', name: 'Manage API Schemas & Mocks',
                description: 'As a Developer, I want to import OpenAPI schemas and configure mock specs so that frontend development is unblocked.',
                complexity: 'Medium', effort: '8', priority: 'Must', status: 'Done', flow_item_refs: [],
                acceptance_criteria: [
                  { ac_id: 'AC-019', given: 'Developer navigates to API Studio', when: 'They create/import a schema', then: 'ApiSchema record stores the openApiSpec JSON with lifecycle state', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-020', given: 'ApiSchema has MockRoutes', when: 'Request hits mock endpoint', then: 'Compliant response returned with configured latency', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
          {
            function_id: 'FUNC-010', phase_ref_id: ['PH-05'], type: 'Use Case', name: 'Run API Assertion Tests',
            description: 'Automated API assertion testing with headless CI execution.', complexity: 'Medium', effort: '5',
            flow_item_refs: [],
            pages: [], test_cases: [{ test_case_id: 'TC-015', test_case: 'Verify headless runner exit codes', expected_result: 'Exit 0 for pass, 1 for fail', actual_result: 'Verified', status: 'Pass' }],
            user_stories: [
              { detail_id: 'DET-010', phase_ref_id: 'PH-05', type: 'User Story', user_group: 'Developer', name: 'Run API Tests in CI',
                description: 'As a Developer, I want to run assertion test suites in CI so that API contracts are validated before deployment.',
                complexity: 'Medium', effort: '5', priority: 'Must', status: 'Done', flow_item_refs: [],
                acceptance_criteria: [
                  { ac_id: 'AC-021', given: 'StudioCollection has requests with TestScripts', when: 'Headless runner executes', then: 'Returns exit code 0 for pass / 1 for fail', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-022', given: 'CI pipeline runs', when: 'Deploying', then: 'Deprecated ApiSchemas block pipeline', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
          {
          function_id: 'FUNC-037', phase_ref_id: ['PH-05'], type: 'Use Case', name: 'Browse API Documentation',
          description: 'Developer browses interactive API documentation with examples.', complexity: 'Low', effort: '3',
          flow_item_refs: [],
          pages: [{ page_id: 'PAGE-034', name: 'Developer API Docs', purpose: 'Interactive API documentation with endpoint catalog.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-037' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' }],
          test_cases: [{ test_case_id: 'TC-041', test_case: 'Verify API docs render endpoint list', expected_result: 'All Gateway specs documented', actual_result: 'Verified', status: 'Pass' }],
          user_stories: [{
            detail_id: 'DET-037', phase_ref_id: 'PH-05', type: 'User Story', user_group: 'Developer', name: 'Browse API Documentation',
            description: 'As a developer, I want to browse interactive API documentation so that I can integrate with Gateway specs efficiently.',
            complexity: 'Low', effort: '3', priority: 'Should', status: 'Done', flow_item_refs: [],
            acceptance_criteria: [
              { ac_id: 'AC-102', given: 'Developer opens API Docs', when: 'They browse specs', then: 'Specs listed with methods, paths, and example payloads', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
            ],
          }],
        },
          {
            function_id: 'FUNC-038', phase_ref_id: ['PH-06'], type: 'Use Case', name: 'Model Strategy & Architecture',
            description: 'Architect defines strategy layers and architecture components in visual interfaces.', complexity: 'High', effort: '13',
            flow_item_refs: [],
            pages: [
              { page_id: 'PAGE-035', name: 'Blueprint Hub', purpose: 'Design-time overview dashboard with phase progress and metrics.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-038' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
              { page_id: 'PAGE-036', name: 'Strategy View', purpose: 'Strategy layer visualization with capabilities and value streams.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-038' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
              { page_id: 'PAGE-037', name: 'Architecture View', purpose: 'Architecture layer with functions, integrations, and systems.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-038' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
            ],
            test_cases: [
              { test_case_id: 'TC-042', test_case: 'Verify strategy page renders capability cards', expected_result: 'All capabilities displayed with phase badges', actual_result: 'Verified', status: 'Pass' },
              { test_case_id: 'TC-043', test_case: 'Verify architecture page renders function tree', expected_result: 'Functions grouped by capability with detail links', actual_result: 'Verified', status: 'Pass' },
            ],
            user_stories: [{
              detail_id: 'DET-038', phase_ref_id: 'PH-06', type: 'User Story', user_group: 'System Administrator', name: 'Visualize Strategy & Architecture',
              description: 'As a platform architect, I want to visualize strategy and architecture layers so that I have a comprehensive view of the solution blueprint.',
              complexity: 'High', effort: '13', priority: 'Must', status: 'Done', flow_item_refs: [],
              acceptance_criteria: [
                { ac_id: 'AC-103', given: 'Architect opens Strategy page', when: 'Blueprint data is loaded', then: 'All capabilities displayed in grouped cards with phase and effort metadata', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
                { ac_id: 'AC-104', given: 'Architect opens Architecture page', when: 'They expand a capability', then: 'Functions with user stories and acceptance criteria are visible', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
              ],
            }],
          },
          {
            function_id: 'FUNC-039', phase_ref_id: ['PH-06'], type: 'Use Case', name: 'Track Solution Intent Delivery',
            description: 'Product owner tracks phase-scoped delivery progress with user stories, test cases, and page implementation status.', complexity: 'High', effort: '8',
            flow_item_refs: [],
            pages: [
              { page_id: 'PAGE-038', name: 'Solution Intent', purpose: 'Phase-scoped delivery dashboard with user stories and acceptance criteria.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-039' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
              { page_id: 'PAGE-039', name: 'Blueprint Explorer', purpose: 'Navigable tree explorer of entire blueprint with collapsible sidebar.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-039' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
              { page_id: 'PAGE-048', name: 'Flow Modeler', purpose: 'Visual flow modeling with node routing to runtime dashboards.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-039' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
              { page_id: 'PAGE-049', name: 'Import/Export', purpose: 'Blueprint data import and export management.', route_path: '', layout_component: 'StandardPage', is_public: false, required_roles: [], data_object_refs: [], linked_user_stories: [{ detail_ref_id: 'DET-039' }], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' },
            ],
            test_cases: [
              { test_case_id: 'TC-044', test_case: 'Verify solution intent renders per-phase delivery dashboard', expected_result: 'Phase-scoped stories, tests, and progress bars displayed', actual_result: 'Verified', status: 'Pass' },
              { test_case_id: 'TC-045', test_case: 'Verify blueprint explorer tree navigation', expected_result: 'Tree expands and highlights current selection', actual_result: 'Verified', status: 'Pass' },
            ],
            user_stories: [{
              detail_id: 'DET-039', phase_ref_id: 'PH-06', type: 'User Story', user_group: 'System Administrator', name: 'Track Delivery Progress',
              description: 'As a product owner, I want to track phased delivery progress with user stories and test results so that I have a single source of truth for project status.',
              complexity: 'High', effort: '8', priority: 'Must', status: 'Done', flow_item_refs: [],
              acceptance_criteria: [
                { ac_id: 'AC-105', given: 'User opens Solution Intent for a phase', when: 'Phase data loads', then: 'User stories, acceptance criteria, and test case pass/fail status rendered per capability', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
                { ac_id: 'AC-106', given: 'User opens Blueprint Explorer', when: 'They navigate the tree', then: 'Sidebar auto-expands to current selection with breadcrumb trail', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
              ],
            }],
          },
        ],
      },
    ],
    // ═══════════════════════════════════════════════════════════
    // AGENTS (2 CAPs)
    // ═══════════════════════════════════════════════════════════
    agents: [
      {
        capability_id: 'CAP-010', value_stream_ref_ids: ['VS-002'], phase_ref_id: ['PH-03'], type: 'Agent',
        name: 'Conversational Assistant', description: 'General-purpose conversational AI agent with context awareness and data CRUD capabilities.',
        complexity: 'High', effort: '13', flow_item_refs: ['FI-002', 'FI-003'],
        workflow_ref_ids: ['CAP-020'], allowed_flow_item_refs: ['FI-002', 'FI-003'],
        escalation_rules: ['Escalate to human agent if user requests live support', 'Escalate if 3 consecutive tool call failures'],
        skills: [
          {
            function_id: 'FUNC-020', phase_ref_id: ['PH-03'], type: 'Skill', name: 'Context-Aware Chat',
            description: 'Read page context and user state to provide contextual responses.', owner: 'AI Engineering', complexity: 'Medium', effort: '5',
            tools: [
              { detail_id: 'DET-020', phase_ref_id: 'PH-03', type: 'Tool', name: 'Page Context Reader', description: 'Reads current page data for contextualized responses.', owner: 'Platform Engineering', complexity: 'Low', effort: '2',
                acceptance_criteria: [
                  { ac_id: 'AC-030', given: 'User is on a specific page', when: 'Agent invokes page-context-reader tool', then: 'Returns page content, metadata, and user visible data', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
              { detail_id: 'DET-021', phase_ref_id: 'PH-03', type: 'Tool', name: 'Spoke Object CRUD', description: 'Creates, reads, updates, deletes dynamic data objects with tenant/app scoping.', owner: 'Platform Engineering', complexity: 'Medium', effort: '5',
                acceptance_criteria: [
                  { ac_id: 'AC-031', given: 'Agent is granted spoke-object tool', when: 'It invokes a create operation', then: 'SpokeObjectStore record created with correct tenant/app scoping', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-032', given: 'Agent performs a mutation', when: 'Operation succeeds', then: 'DATA_CHANGED WebSocket event fires', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
        ],
      },
      {
        capability_id: 'CAP-011', value_stream_ref_ids: ['VS-002', 'VS-003'], phase_ref_id: ['PH-03'], type: 'Agent',
        name: 'Page Generation Agent', description: 'Specialized agent for AI-driven page creation and modification via CMS and page builder tools.',
        complexity: 'High', effort: '13', flow_item_refs: ['FI-003', 'FI-005'],
        workflow_ref_ids: [], allowed_flow_item_refs: ['FI-005'],
        escalation_rules: ['Escalate to admin if page generation exceeds 3 retries'],
        skills: [
          {
            function_id: 'FUNC-021', phase_ref_id: ['PH-03'], type: 'Skill', name: 'AI Page Generation',
            description: 'Generate page layouts and content from natural language prompts.', owner: 'AI Engineering', complexity: 'High', effort: '8',
            tools: [
              { detail_id: 'DET-022', phase_ref_id: 'PH-03', type: 'Tool', name: 'CMS Builder Tool', description: 'Generates CMS page content from prompts and creates Page records.', owner: 'Platform Engineering', complexity: 'Medium', effort: '5',
                acceptance_criteria: [
                  { ac_id: 'AC-033', given: 'Agent is granted cms-builder tool', when: 'Instructed to create a page', then: 'Valid Page record with JSON AST content is created', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
              { detail_id: 'DET-023', phase_ref_id: 'PH-03', type: 'Tool', name: 'Page Builder Tool', description: 'Manipulates Advanced Builder IDE generating valid React components.', owner: 'Platform Engineering', complexity: 'High', effort: '8',
                acceptance_criteria: [
                  { ac_id: 'AC-034', given: 'Agent is granted page-builder tool', when: 'It generates a React component', then: 'Component is valid JSX parseable by React-Live', test_type: 'Integration', validation_method: 'Manual', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
        ],
      },
    ],

    // ═══════════════════════════════════════════════════════════
    // WORKFLOWS (2 CAPs)
    // ═══════════════════════════════════════════════════════════
    workflows: [
      {
        capability_id: 'CAP-020', value_stream_ref_ids: ['VS-002'], phase_ref_id: ['PH-03'], type: 'Workflow',
        name: 'AI Chat with Tool Calling', description: 'End-to-end conversational AI flow: message → LLM stream → tool execution → response synthesis.',
        complexity: 'High', effort: '13', flow_item_refs: ['FI-002', 'FI-003'],
        activity_diagram: '', inputs: ['message', 'agentId', 'sessionId'], outputs: ['streamedResponse', 'toolResults'],
        steps: [
          {
            function_id: 'FUNC-030', phase_ref_id: ['PH-03'], type: 'Step', name: 'Agent Resolution & Prompt Assembly',
            description: 'Resolve agent from session or page route, assemble system prompt with tool schemas.', complexity: 'Medium', effort: '3',
            actor_type: 'System', actor_ref_id: '', inputs: ['agentId', 'pageRoute'], outputs: ['resolvedAgent', 'toolSchemas'],
            input_flow_item_refs: ['FI-002'], output_flow_item_refs: [], sequence_diagram: '', sequence: 1, trigger_condition: '',
            actions: [
              { detail_id: 'DET-030', phase_ref_id: 'PH-03', type: 'Action', name: 'Resolve Agent', description: 'Load agent persona, tool grants, and system prompt.', owner: 'Platform Engineering',
                inputs: ['agentId'], outputs: ['agent', 'grantedTools'], complexity: 'Low', effort: '2', state_transition_ref: '',
                acceptance_criteria: [
                  { ac_id: 'AC-040', given: 'Chat message arrives', when: 'agentId or PageAgentRoute resolved', then: 'Correct agent system prompt and tool grants loaded', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
          {
            function_id: 'FUNC-031', phase_ref_id: ['PH-03'], type: 'Step', name: 'LLM Streaming with Tool Loop',
            description: 'Stream LLM response, detect tool_calls, execute tools, feed results back, continue.', complexity: 'High', effort: '8',
            actor_type: 'Agent', actor_ref_id: '', inputs: ['prompt', 'toolSchemas'], outputs: ['response', 'toolResults'],
            input_flow_item_refs: ['FI-002'], output_flow_item_refs: ['FI-003'], sequence_diagram: '', sequence: 2, trigger_condition: '',
            actions: [
              { detail_id: 'DET-031', phase_ref_id: 'PH-03', type: 'Action', name: 'Execute Tool Call Loop', description: 'When LLM returns tool_call, resolve tool, execute handler, feed result back.', owner: 'Platform Engineering',
                inputs: ['tool_call'], outputs: ['toolResult'], complexity: 'High', effort: '8', state_transition_ref: '',
                acceptance_criteria: [
                  { ac_id: 'AC-041', given: 'LLM returns a tool_call', when: 'Tool registry resolves the tool', then: 'Tool handler executes AND result fed back to LLM for continuation', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-042', given: 'Tool is marked isMutation=true', when: 'Executed in test session', then: 'Should NOT write to production tables with mutation sandboxing', test_type: 'Security', validation_method: 'Automation', owner: 'Security', status: 'Pass' },
                ],
              },
            ],
          },
        ],
      },
      {
        capability_id: 'CAP-021', value_stream_ref_ids: ['VS-002'], phase_ref_id: ['PH-03'], type: 'Workflow',
        name: 'Deterministic Workflow Orchestrator', description: 'Step-by-step workflow execution with conditionals, LLM evaluations, API triggers, and rolling context.',
        complexity: 'High', effort: '13', flow_item_refs: ['FI-004'],
        activity_diagram: '', inputs: ['workflowId', 'triggerPayload'], outputs: ['finalContext', 'executionLog'],
        steps: [
          {
            function_id: 'FUNC-032', phase_ref_id: ['PH-03'], type: 'Step', name: 'Step Execution Loop',
            description: 'Execute each step based on type (LLM/API/Conditional), merge outputs into rolling context.', complexity: 'High', effort: '13',
            actor_type: 'System', actor_ref_id: '', inputs: ['workflowDefinition', 'triggerPayload'], outputs: ['finalContext'],
            input_flow_item_refs: ['FI-004'], output_flow_item_refs: [], sequence_diagram: '', sequence: 1, trigger_condition: '',
            actions: [
              { detail_id: 'DET-032', phase_ref_id: 'PH-03', type: 'Action', name: 'Execute Step Chain', description: 'Process each step in sequence, handling conditionals, LLM calls, and API triggers.', owner: 'Platform Engineering',
                inputs: ['steps', 'context'], outputs: ['mergedContext'], complexity: 'High', effort: '13', state_transition_ref: 'TR-010',
                acceptance_criteria: [
                  { ac_id: 'AC-043', given: 'Workflow with 3 steps is triggered', when: 'Orchestrator runs', then: 'Each step executes in order with outputs merged into rolling context map', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-044', given: 'Workflow completes', when: 'Execution finishes', then: 'AiExecutionLog and per-node AiNodeExecutionState records persisted', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
        ],
      },
    ],

    // ═══════════════════════════════════════════════════════════
    // INTEGRATIONS (1 CAP)
    // ═══════════════════════════════════════════════════════════
    integrations: [
      {
        capability_id: 'CAP-030', value_stream_ref_ids: ['VS-002'], phase_ref_id: ['PH-03'], type: 'Integration',
        name: 'LLM Provider Gateway', description: 'Multi-provider LLM abstraction supporting OpenAI, Anthropic, Gemini, and open-source models.',
        complexity: 'High', effort: '13', flow_item_refs: ['FI-002'],
        systems: [
          {
            function_id: 'FUNC-040', phase_ref_id: ['PH-03'], type: 'System', name: 'OpenAI Provider',
            description: 'OpenAI chat completion integration with streaming support.', complexity: 'Medium', effort: '5',
            auth: { base_url: 'https://api.openai.com/v1', key: 'OPENAI_API_KEY', type: 'Bearer' },
            specs: [
              { detail_id: 'DET-040', phase_ref_id: 'PH-03', type: 'Spec', name: 'Chat Completion', action: 'POST', url: '/chat/completions', description: 'Stream chat completions with tool calling.',
                complexity: 'Medium', effort: '3', input_flow_item_refs: ['FI-002'], output_flow_item_refs: ['FI-003'],
                acceptance_criteria: [
                  { ac_id: 'AC-050', given: 'OpenAI provider configured with valid API key', when: 'Chat completion requested', then: 'Response streams correctly with token usage tracking', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
          {
            function_id: 'FUNC-041', phase_ref_id: ['PH-03'], type: 'System', name: 'Anthropic Provider',
            description: 'Anthropic Messages API integration.', complexity: 'Medium', effort: '5',
            auth: { base_url: 'https://api.anthropic.com/v1', key: 'ANTHROPIC_API_KEY', type: 'API Key' },
            specs: [
              { detail_id: 'DET-041', phase_ref_id: 'PH-03', type: 'Spec', name: 'Messages', action: 'POST', url: '/messages', description: 'Send messages with Anthropic format.',
                complexity: 'Medium', effort: '3', input_flow_item_refs: ['FI-002'], output_flow_item_refs: [],
                acceptance_criteria: [
                  { ac_id: 'AC-051', given: 'Anthropic provider is active', when: 'Selected by agent', then: 'Messages correctly formatted for Anthropic API', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
          {
            function_id: 'FUNC-042', phase_ref_id: ['PH-03'], type: 'System', name: 'Gemini Provider',
            description: 'Google Gemini Generate Content API integration.', complexity: 'Medium', effort: '5',
            auth: { base_url: 'https://generativelanguage.googleapis.com/v1', key: 'GEMINI_API_KEY', type: 'API Key' },
            specs: [
              { detail_id: 'DET-042', phase_ref_id: 'PH-03', type: 'Spec', name: 'Generate Content', action: 'POST', url: '/models/{model}:generateContent', description: 'Generate content with Google AI format.',
                complexity: 'Medium', effort: '3', input_flow_item_refs: ['FI-002'], output_flow_item_refs: [],
                acceptance_criteria: [
                  { ac_id: 'AC-052', given: 'Gemini provider configured', when: 'Selected in agent config', then: 'Provider appears in dropdown AND requests use correct format', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
                ],
              },
            ],
          },
        ],
      },
    ],

    // ═══════════════════════════════════════════════════════════
    // FOUNDATIONS (5 CAPs)
    // ═══════════════════════════════════════════════════════════
    foundations: [
      {
        capability_id: 'CAP-040', value_stream_ref_ids: ['VS-001'], phase_ref_id: ['PH-01'], type: 'Foundation',
        name: 'JWT Authentication & RBAC', description: 'Stateless JWT authentication with refresh rotation, RBAC permission matrix, and SSO framework.',
        complexity: 'High', effort: '13', flow_item_refs: ['FI-001'],
        supports_flow_item_refs: ['FI-001'],
        subsystems: [
          {
            function_id: 'FUNC-050', phase_ref_id: ['PH-01'], type: 'Subsystem', name: 'JWT Token Engine',
            description: 'Stateless JWT-based authentication with configurable expiry and refresh rotation.', complexity: 'Medium', effort: '5',
            assets: [{ name: 'Auth Flow Diagram' }, { name: 'Token Rotation Runbook' }],
            configurations: [
              { detail_id: 'DET-050', phase_ref_id: 'PH-01', type: 'Configuration', step_name: 'Configure JWT & Security Policy', name: 'JWT Configuration',
                description: 'Set up JWT signing, expiry, and tenant security policies.', system: 'API Gateway', owner: 'SRE', complexity: 'Medium', effort: '3',
                settings: { algorithm: 'HS256', token_expiry: '15m', refresh_expiry: '7d' },
                acceptance_criteria: [
                  { ac_id: 'AC-060', given: 'Valid credentials submitted', when: 'Login succeeds', then: 'Signed JWT returned with correct claims and configurable expiry', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-061', given: 'SecurityPolicy exists with mfaEnforced=true', when: 'User logs in', then: 'Login requires MFA factor via enforcement middleware', test_type: 'Security', validation_method: 'Both', owner: 'Security', status: 'Pass' },
                ],
              },
            ],
          },
          {
            function_id: 'FUNC-051', phase_ref_id: ['PH-01'], type: 'Subsystem', name: 'SSO Integration',
            description: 'Identity provider integration supporting OIDC, SAML, and OAuth2 protocols.', complexity: 'High', effort: '8',
            assets: [{ name: 'SSO Architecture Diagram' }],
            configurations: [
              { detail_id: 'DET-051', phase_ref_id: 'PH-01', type: 'Configuration', step_name: 'Configure Identity Providers', name: 'SSO Setup',
                description: 'Configure external identity providers for federated authentication.', system: 'API Gateway', owner: 'SRE', complexity: 'High', effort: '8',
                settings: { protocols: 'OIDC,SAML,OAuth2' },
                acceptance_criteria: [
                  { ac_id: 'AC-062', given: 'IdentityProvider configured with OIDC', when: 'User initiates SSO login', then: 'OAuth2 authorization code flow completes and platform JWT issued', test_type: 'E2E', validation_method: 'Manual', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
        ],
      },
      {
        capability_id: 'CAP-041', value_stream_ref_ids: ['VS-001'], phase_ref_id: ['PH-01'], type: 'Foundation',
        name: 'Multi-Tenant Isolation', description: 'Tenant provisioning, database-per-tenant routing, row-level scoping, and tenant-aware middleware.',
        complexity: 'High', effort: '13', flow_item_refs: [],
        supports_flow_item_refs: [],
        subsystems: [
          {
            function_id: 'FUNC-052', phase_ref_id: ['PH-01'], type: 'Subsystem', name: 'Tenant Provisioning & Isolation',
            description: 'Provision tenants with SHARED or DEDICATED isolation tiers and enforce data boundaries.', complexity: 'High', effort: '13',
            assets: [{ name: 'Tenant Isolation Architecture' }, { name: 'Database Routing Diagram' }],
            configurations: [
              { detail_id: 'DET-052', phase_ref_id: 'PH-01', type: 'Configuration', step_name: 'Configure Tenant Isolation', name: 'Tenant Setup',
                description: 'Provision tenants with isolation tier and enforce scope middleware.', system: 'API Gateway', owner: 'Platform Engineering', complexity: 'High', effort: '13',
                settings: { tiers: 'SHARED,DEDICATED', middleware: 'tenantScopeMiddleware' },
                acceptance_criteria: [
                  { ac_id: 'AC-063', given: 'Admin creates tenant with SHARED tier', when: 'Users created under tenant', then: 'All queries automatically scoped by tenantId', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-064', given: 'Admin creates tenant with DEDICATED tier', when: 'Tenant provisioned', then: 'Dedicated DB created AND databaseUrl populated AND queries route to isolated DB', test_type: 'Integration', validation_method: 'Both', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-065', given: 'tenantScopeMiddleware is active', when: 'Request accesses tenant-scoped data', then: 'Query auto-filtered by authenticated user tenantId', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
        ],
      },
      {
        capability_id: 'CAP-042', value_stream_ref_ids: ['VS-006'], phase_ref_id: ['PH-01'], type: 'Foundation',
        name: 'Real-Time Event System', description: 'Socket.io event broadcasting with JWT-authenticated connections, room-based targeting, and query invalidation.',
        complexity: 'Medium', effort: '8', flow_item_refs: ['FI-006'],
        supports_flow_item_refs: ['FI-006'],
        subsystems: [
          {
            function_id: 'FUNC-054', phase_ref_id: ['PH-01'], type: 'Subsystem', name: 'WebSocket Infrastructure',
            description: 'Socket.io server with JWT handshake, room management, and event broadcasting.', complexity: 'Medium', effort: '8',
            assets: [{ name: 'WebSocket Event Catalog' }],
            configurations: [
              { detail_id: 'DET-054', phase_ref_id: 'PH-01', type: 'Configuration', step_name: 'Configure WebSocket Rooms & Events', name: 'WebSocket Setup',
                description: 'Configure Socket.io with JWT auth, room targeting, and event constants.', system: 'API Gateway', owner: 'Platform Engineering', complexity: 'Medium', effort: '5',
                settings: { rooms: 'broadcast,admin,user:{id}', events: 'USER_CREATED,USER_UPDATED,LOG_CREATED,DATA_CHANGED' },
                acceptance_criteria: [
                  { ac_id: 'AC-066', given: 'Frontend connects to Socket.io', when: 'JWT handshake validates', then: 'Client joins appropriate rooms (broadcast, admin, user:{id})', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-067', given: 'Mutation occurs in controller', when: 'WS_EVENT emitted', then: 'All clients in target room receive event AND useRealtime() invalidates corresponding query key', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
                ],
              },
            ],
          },
        ],
      },
      {
        capability_id: 'CAP-043', value_stream_ref_ids: ['VS-006'], phase_ref_id: ['PH-01'], type: 'Foundation',
        name: 'Telemetry & Audit', description: 'Centralized log ingestion, structured audit trail, and system diagnostics.',
        complexity: 'Medium', effort: '8', flow_item_refs: [],
        supports_flow_item_refs: [],
        subsystems: [
          {
            function_id: 'FUNC-055', phase_ref_id: ['PH-01'], type: 'Subsystem', name: 'Log Ingestion & Audit Trail',
            description: 'Structured logging with source attribution and audit events for sensitive operations.', complexity: 'Medium', effort: '8',
            assets: [{ name: 'Logging Rules Schema' }, { name: 'Audit Event Catalog' }],
            configurations: [
              { detail_id: 'DET-055', phase_ref_id: 'PH-01', type: 'Configuration', step_name: 'Configure Logging & Audit', name: 'Telemetry Configuration',
                description: 'Set up logging rules, audit trail, and diagnostics specs.', system: 'API Gateway', owner: 'SRE', complexity: 'Medium', effort: '5',
                settings: { severity_levels: 'INFO,WARN,ERROR,FATAL', audit_model: 'AuditLog' },
                acceptance_criteria: [
                  { ac_id: 'AC-068', given: 'LoggingRule configured for a route', when: 'Matching request completes', then: 'SystemLog record created with entity, action, source, userId', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                  { ac_id: 'AC-069', given: 'Telemetry ingested', when: 'Admin browses Logs page', then: 'Logs filterable by severity, source, entity, and date range', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Pass' },
                  { ac_id: 'AC-070', given: 'Sensitive operation occurs (role change, user delete)', when: 'Mutation completes', then: 'AuditLog record created with systematic audit logging', test_type: 'Integration', validation_method: 'Automation', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
        ],
      },
      {
        capability_id: 'CAP-044', value_stream_ref_ids: ['VS-006'], phase_ref_id: ['PH-01'], type: 'Foundation',
        name: 'Notification Engine', description: 'Template-based notification dispatch via email, push, and SMS channels with Handlebars rendering.',
        complexity: 'Medium', effort: '5', flow_item_refs: [],
        supports_flow_item_refs: [],
        subsystems: [
          {
            function_id: 'FUNC-057', phase_ref_id: ['PH-01'], type: 'Subsystem', name: 'Notification Templates & Dispatch',
            description: 'Handlebars template rendering with multi-channel dispatch pipeline.', complexity: 'Medium', effort: '5',
            assets: [{ name: 'Template Variable Reference' }],
            configurations: [
              { detail_id: 'DET-057', phase_ref_id: 'PH-01', type: 'Configuration', step_name: 'Configure Notification Templates', name: 'Notification Setup',
                description: 'Set up notification templates with channel routing and variable binding.', system: 'API Gateway', owner: 'Platform Engineering', complexity: 'Medium', effort: '5',
                settings: { channels: 'EMAIL,PUSH,SMS', engine: 'Handlebars' },
                acceptance_criteria: [
                  { ac_id: 'AC-071', given: 'NotificationTemplate exists with channel EMAIL', when: 'Notification dispatched', then: 'Template rendered with Handlebars AND NotificationLog created', test_type: 'Integration', validation_method: 'Both', owner: 'Engineer', status: 'Pass' },
                ],
              },
            ],
          },
        ],
      },
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // PHASES (6 — Phased Delivery)
  // ═══════════════════════════════════════════════════════════
  phases: [
    {
      phase_id: 'PH-01',
      name: 'Phase 1: Identity, Tenancy & Core Gateway',
      summary: 'Establish the governed platform backbone that all applications and services depend on. Authentication, RBAC, multi-tenant isolation, and the API Gateway foundation.',
      goals: [
        'Production-ready JWT authentication with refresh rotation',
        'RBAC permission matrix enforced across all specs',
        'Multi-tenant isolation (shared + dedicated tiers)',
        'Application registry with origin verification',
        'Basic logging pipeline and telemetry ingestion',
      ],
      objectives: [
        'Users can authenticate and receive tokens',
        'RBAC enforced across specs',
        'Multi-tenant isolation working',
        'Applications can be registered and validated',
        'Logs captured and queryable',
      ],
      demo_refs: ['DEMO-001'],
      capability_refs: ['CAP-001', 'CAP-002', 'CAP-040', 'CAP-041', 'CAP-042', 'CAP-043', 'CAP-044'],
      flow_item_refs: ['FI-001', 'FI-006'],
      dependency_refs: [],
    },
    {
      phase_id: 'PH-02',
      name: 'Phase 2: Data Layer & Spoke Runtime',
      summary: 'Enable real applications (spokes) to operate on the platform with dynamic data, BFF/DTO sanitization, real-time events, and external connector scaffolding.',
      goals: [
        'Dynamic object modeling via JSON Schema',
        'DTO/BFF sanitization layer operational',
        'WebSocket event broadcasting to all spokes',
        'External connector framework scaffolded',
        'Data sync engine for cross-system operations',
      ],
      objectives: [
        'Spoke apps can read/write data via gateway',
        'DTOs are sanitized and consistent',
        'Real-time updates flow to clients',
        'External systems can be connected (basic)',
      ],
      demo_refs: [],
      capability_refs: ['CAP-003'],
      flow_item_refs: ['FI-006'],
      dependency_refs: ['PH-01'],
    },
    {
      phase_id: 'PH-03',
      name: 'Phase 3: AI Orchestration Layer',
      summary: 'Introduce controlled, governed AI execution across the platform. Agent configuration, tool registry, workflow builder, and sandbox testing.',
      goals: [
        'AI agent management with multi-provider support',
        'Tool registry with permission model',
        'Workflow orchestration engine operational',
        'LLM provider integrations (OpenAI, Anthropic, Gemini)',
        'Sandbox testing environment for agent validation',
      ],
      objectives: [
        'Agents can be created and configured',
        'Tools are restricted and permission-enforced',
        'Workflows execute deterministically',
        'AI responses stream via WebSocket',
        'Sandbox isolation works for testing',
      ],
      demo_refs: ['DEMO-002'],
      capability_refs: ['CAP-004', 'CAP-005', 'CAP-006', 'CAP-010', 'CAP-011', 'CAP-020', 'CAP-021', 'CAP-030'],
      flow_item_refs: ['FI-002', 'FI-003', 'FI-004'],
      dependency_refs: ['PH-01', 'PH-02'],
    },
    {
      phase_id: 'PH-04',
      name: 'Phase 4: CMS, Theming & Experience Layer',
      summary: 'Enable non-technical users to create, manage, and publish full application experiences via no-code page builder, sitemap routing, AI-assisted generation, brand theming, and component design system governance.',
      goals: [
        'Visual page builder with drag-and-drop canvas',
        'Advanced Builder IDE with Monaco + react-live preview',
        'JSON AST page structure for component rendering',
        'Sitemap routing engine with role-based visibility',
        'Revision history with audit trail',
        'Publishing workflow (Draft → Review → Live)',
        'Brand identity and component theming configuration',
        'AI page orchestration with agent-to-page routing',
      ],
      objectives: [
        'Pages can be built and previewed',
        'Pages can be published and routed via sitemap',
        'Revisions are tracked and restorable',
        'AI can assist in page generation',
        'Role-based visibility enforced',
        'Brand theming applies to portal in real-time',
        'AI agents can be mapped to specific pages',
      ],
      demo_refs: ['DEMO-003'],
      capability_refs: ['CAP-006', 'CAP-007'],
      flow_item_refs: ['FI-005'],
      dependency_refs: ['PH-01', 'PH-03'],
    },
    {
      phase_id: 'PH-05',
      name: 'Phase 5: Developer Experience & API Studio',
      summary: 'Enable scalable development workflows, contract governance, and parallel engineering via API Studio, mock servers, assertion engine, and CI runner.',
      goals: [
        'API Schema Registry with lifecycle governance',
        'Mock server with failure simulation',
        'Assertion engine for API contract testing',
        'CI headless test runner integration',
        'Code snippet generation for rapid integration',
      ],
      objectives: [
        'APIs can be versioned and governed',
        'Frontend teams can use mocks independently',
        'Tests validate API contracts in CI',
        'Collections can be shared and executed',
        'Developer workflows are decoupled from backend velocity',
      ],
      demo_refs: [],
      capability_refs: ['CAP-008'],
      flow_item_refs: [],
      dependency_refs: ['PH-01', 'PH-02'],
    },
    {
      phase_id: 'PH-06',
      name: 'Phase 6: Design-Time Platform Governance',
      summary: 'Provide comprehensive design-time governance with strategy visualization, architecture modeling, solution intent delivery tracking, blueprint exploration, flow modeling, and import/export — enabling platform architects to maintain a single source of truth for the solution lifecycle.',
      goals: [
        'Blueprint Hub with phase progress metrics',
        'Strategy layer visualization with value streams',
        'Architecture layer with function decomposition',
        'Phase-scoped Solution Intent delivery dashboards',
        'Interactive Blueprint Explorer with tree navigation',
        'Visual Flow Modeler with runtime routing',
        'Blueprint import/export for portability',
      ],
      objectives: [
        'Architects can visualize and navigate the full blueprint',
        'Delivery progress is trackable per phase',
        'User stories and acceptance criteria are browsable',
        'Flow models connect design-time to runtime dashboards',
        'Blueprint data can be exported and imported',
      ],
      demo_refs: [],
      capability_refs: ['CAP-008'],
      flow_item_refs: [],
      dependency_refs: ['PH-01'],
    },
  ],

  // ═══════════════════════════════════════════════════════════
  // DEMOS (3 — Concise Capability Showcases)
  // ═══════════════════════════════════════════════════════════
  demos: [
    {
      demo_id: 'DEMO-001', name: 'Platform Governance Showcase',
      summary: 'Demonstrates core admin governance: authentication, user management, RBAC, tenant provisioning, and telemetry.',
      user_journey: ['Admin logs in with JWT credentials', 'Views system dashboard metrics', 'Creates a new tenant', 'Assigns roles and permissions to users', 'Views telemetry logs filtered by source'],
      goals: ['Prove identity and access governance works end-to-end'],
      objectives: ['Validate auth flow', 'Verify RBAC enforcement', 'Confirm telemetry ingestion'],
      value_stream_refs: ['VS-001', 'VS-006'],
      flow_item_refs: ['FI-001', 'FI-006'],
      state_transition_refs: [],
      experiences: [{ capability_ref_id: 'CAP-001', name: 'Platform Governance & Identity', use_cases: [{ function_ref_id: 'FUNC-001', name: 'Manage Platform Users', user_stories: [{ detail_ref_id: 'DET-001', name: 'View and Manage Users', user_group: 'System Administrator' }] }] }],
      workflows: [],
      integrations: [],
      foundations: [
        { capability_ref_id: 'CAP-040', name: 'JWT Authentication & RBAC', subsystems: [{ function_ref_id: 'FUNC-050', name: 'JWT Token Engine' }] },
        { capability_ref_id: 'CAP-043', name: 'Telemetry & Audit', subsystems: [{ function_ref_id: 'FUNC-055', name: 'Log Ingestion & Audit Trail' }] },
      ],
    },
    {
      demo_id: 'DEMO-002', name: 'AI Agent Interaction Showcase',
      summary: 'Demonstrates the AI orchestration pipeline: chat, tool calling, data mutation, and real-time UI update.',
      user_journey: ['Customer opens portal page', 'Sends chat message to AI assistant', 'Agent streams response via WebSocket', 'Agent calls spoke-object tool to create data', 'DATA_CHANGED event fires and UI auto-refreshes'],
      goals: ['Prove AI tool calling and real-time integration work end-to-end'],
      objectives: ['Validate agent resolution', 'Verify tool execution', 'Confirm WebSocket event propagation'],
      value_stream_refs: ['VS-002'],
      flow_item_refs: ['FI-002', 'FI-003', 'FI-006'],
      state_transition_refs: [],
      experiences: [{ capability_ref_id: 'CAP-006', name: 'AI Chat Overlay', use_cases: [{ function_ref_id: 'FUNC-011', name: 'Chat with Page-Aware AI', user_stories: [{ detail_ref_id: 'DET-011', name: 'Chat with Page-Aware AI', user_group: 'Customer' }] }] }],
      workflows: [{ name: 'AI Chat with Tool Calling', capability_ref_id: 'CAP-020', steps: [{ function_ref_id: 'FUNC-030', name: 'Agent Resolution & Prompt Assembly' }, { function_ref_id: 'FUNC-031', name: 'LLM Streaming with Tool Loop' }] }],
      integrations: [{ name: 'LLM Provider Gateway', capability_ref_id: 'CAP-030', systems: [{ function_ref_id: 'FUNC-040', name: 'OpenAI Provider' }] }],
      foundations: [{ capability_ref_id: 'CAP-042', name: 'Real-Time Event System', subsystems: [{ function_ref_id: 'FUNC-054', name: 'WebSocket Infrastructure' }] }],
    },
    {
      demo_id: 'DEMO-003', name: 'Page Builder to Publish Showcase',
      summary: 'Demonstrates the CMS pipeline: page creation, content editing, and sitemap routing.',
      user_journey: ['Marketer opens page builder', 'Drags components onto canvas', 'Saves page content', 'Page appears in sitemap navigation', 'Customer views published page in portal'],
      goals: ['Prove no-code page builder delivers published content end-to-end'],
      objectives: ['Validate page creation', 'Verify sitemap integration', 'Confirm portal rendering'],
      value_stream_refs: ['VS-003'],
      flow_item_refs: ['FI-005'],
      state_transition_refs: ['TR-001', 'TR-002'],
      experiences: [{ capability_ref_id: 'CAP-007', name: 'No-Code Page Builder', use_cases: [{ function_ref_id: 'FUNC-006', name: 'Build Visual Pages', user_stories: [{ detail_ref_id: 'DET-006', name: 'Drag-and-Drop Page Building', user_group: 'Marketer' }] }] }],
      workflows: [],
      integrations: [],
      foundations: [],
    },
  ],

  metadata: {
    created_date: '2026-04-01',
    status: 'Draft',
    blueprint_owner: 'Platform Architecture',
    version: '3.0.0',
    created_by: 'Blair',
    last_updated: '2026-04-01',
  },
};

/**
 * App Simple Platform — Solution Blueprint (New Format)
 * ═══════════════════════════════════════════════════════
 * Three-layer pyramid: Strategy → Architecture → Solution Intent
 * Generated from legacy blueprint via automated migration.
 *
 * L1 Capabilities → strategy.capabilities
 * L2 Functions    → architecture.functions
 * L3 Details      → strategy.details
 * L4 Criteria     → nested in L3
 * Test Cases      → solution_intent.test_cases
 */
export const demoProject: DesignTimeProject = migrateBlueprintV3(legacyDemoBlueprint);

/** @deprecated — Use `demoProject` instead */
export const demoBlueprint = legacyDemoBlueprint;
