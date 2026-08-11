import { PrismaClient } from '@prisma/client';
import { reconcileGovernance } from './reconcile-governance';

const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding...');

  // 1. Create permissions
  const readAdminPerm = await prisma.permission.upsert({
    where: { action: 'read:admin' },
    update: {},
    create: { action: 'read:admin' }
  });

  const readLogsPerm = await prisma.permission.upsert({
    where: { action: 'read:logs' },
    update: {},
    create: { action: 'read:logs' }
  });

  const writeAdminPerm = await prisma.permission.upsert({
    where: { action: 'write:admin' },
    update: {},
    create: { action: 'write:admin' }
  });

  const writeRolesPerm = await prisma.permission.upsert({
    where: { action: 'write:roles' },
    update: {},
    create: { action: 'write:roles' }
  });

  const adminAllPerm = await prisma.permission.upsert({
    where: { action: 'admin:all' },
    update: {},
    create: { action: 'admin:all' }
  });

  const accessAppSimplePerm = await prisma.permission.upsert({
    where: { action: 'access:app:spoke-template' },
    update: {},
    create: { action: 'access:app:spoke-template' }
  });

  // 2. Create roles
  const superAdminRole = await prisma.role.upsert({
    where: { name: 'Super Admin' },
    update: {},
    create: {
      name: 'Super Admin',
      description: 'Platform Super Administrator (Root)',
      permissions: {
        create: [
          { permissionId: readAdminPerm.id },
          { permissionId: readLogsPerm.id },
          { permissionId: writeAdminPerm.id },
          { permissionId: writeRolesPerm.id },
          { permissionId: adminAllPerm.id }
        ]
      }
    }
  });

  const adminRole = await prisma.role.upsert({
    where: { name: 'Admin' },
    update: {},
    create: {
      name: 'Admin',
      description: 'System Administrator',
      permissions: {
        create: [
          { permissionId: readAdminPerm.id },
          { permissionId: readLogsPerm.id },
          { permissionId: writeAdminPerm.id },
          { permissionId: writeRolesPerm.id },
          { permissionId: adminAllPerm.id }
        ]
      }
    }
  });

  const customerRole = await prisma.role.upsert({
    where: { name: 'Customer' },
    update: {},
    create: {
      name: 'Customer',
      description: 'Standard customer account'
    }
  });

  // 3. Create users
  const adminPwd = 'password123';
  
  const seedUsers = [
    { email: 'admin@company.com', roleId: superAdminRole.id, first: 'Global', last: 'Super Admin' },
    { email: 'customer@company.com', roleId: customerRole.id, first: 'Global', last: 'Customer' },
    { email: 'admin_app_sysadmin@company.com', roleId: adminRole.id, first: 'Admin App', last: 'Sysadmin' },
    { email: 'admin_app_user@company.com', roleId: customerRole.id, first: 'Admin App', last: 'Standard' },
    { email: 'customer_app_admin@company.com', roleId: adminRole.id, first: 'Customer App', last: 'Admin' },
    { email: 'customer_app_user@company.com', roleId: customerRole.id, first: 'Customer App', last: 'Standard' },
  ];

  for (const u of seedUsers) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        password: adminPwd,
        roleId: u.roleId,
        firstName: u.first,
        lastName: u.last,
        isVerified: true
      }
    });
  }

  // Create requested super admin
  await prisma.user.upsert({
    where: { email: 'blair@oso.group' },
    update: {
      password: '13@wGr0up',
      roleId: superAdminRole.id,
      isVerified: true
    },
    create: {
      email: 'blair@oso.group',
      password: '13@wGr0up',
      roleId: superAdminRole.id,
      firstName: 'Blair',
      isVerified: true
    }
  });

  // Seed IDE Agent with Super Admin rights
  await prisma.user.upsert({
    where: { email: 'ide-agent@system.local' },
    update: {
      password: 'idepassword123',
      roleId: superAdminRole.id,
      isVerified: true
    },
    create: {
      email: 'ide-agent@system.local',
      password: 'idepassword123',
      roleId: superAdminRole.id,
      firstName: 'AppSimple',
      lastName: 'Agent',
      isVerified: true
    }
  });

  // 4. Create default Logging Rules
  const defaultRules = [
    { routeGroup: 'admin', method: 'POST',   pathPattern: '/users',           entity: 'User',         action: 'CREATE' },
    { routeGroup: 'admin', method: 'PATCH',  pathPattern: '/users/:id/role',  entity: 'User',         action: 'UPDATE' },
    { routeGroup: 'admin', method: 'DELETE', pathPattern: '/users/:id',       entity: 'User',         action: 'DELETE' },
    { routeGroup: 'admin', method: 'POST',   pathPattern: '/data/:model',     entity: 'DynamicModel', action: 'CREATE' },
    { routeGroup: 'admin', method: 'PATCH',  pathPattern: '/data/:model/:id', entity: 'DynamicModel', action: 'UPDATE' },
    { routeGroup: 'admin', method: 'DELETE', pathPattern: '/data/:model/:id', entity: 'DynamicModel', action: 'DELETE' },
    { routeGroup: 'rbac',  method: 'POST',   pathPattern: '/roles',           entity: 'Role',         action: 'CREATE' },
    { routeGroup: 'rbac',  method: 'POST',   pathPattern: '/assign',          entity: 'User',         action: 'ASSIGN' },
    { routeGroup: 'auth',  method: 'POST',   pathPattern: '/login',           entity: 'User',         action: 'LOGIN' },
    { routeGroup: 'auth',  method: 'POST',   pathPattern: '/signup',          entity: 'User',         action: 'SIGNUP' },
  ];

  for (const rule of defaultRules) {
    await prisma.loggingRule.upsert({
      where: {
        sourceApp_routeGroup_method_pathPattern: {
          sourceApp: 'ALL',
          routeGroup: rule.routeGroup,
          method: rule.method,
          pathPattern: rule.pathPattern,
        }
      },
      update: {},
      create: rule,
    });
  }

  // 5. Create default System Settings
  await prisma.systemSetting.upsert({
    where: { key: 'TELEMETRY_MODE' },
    update: {},
    create: {
      key: 'TELEMETRY_MODE',
      value: 'PRODUCTION',
      description: 'Controls global logging verbosity (PRODUCTION or DEBUG)'
    }
  });

  // 6. Seed IAM Notification Blueprints
  const authTemplates = [
    {
      name: 'AUTH_SIGNUP_CODE',
      channel: 'EMAIL' as const,
      subject: 'Verify your Sandbox Account',
      body: '<div style="font-family: sans-serif; padding: 20px;"><h2>Welcome!</h2><p>Here is your verification code to complete sign up:</p><h1 style="letter-spacing: 5px; color: #4F46E5;">{{code}}</h1><p><br/><a href="{{APP_DOMAIN}}/verify-email?code={{code}}" style="display:inline-block;padding:10px 20px;background:#4F46E5;color:#fff;text-decoration:none;border-radius:5px;">Verify Email</a></p><p>This code expires in 15 minutes.</p></div>',
      variables: ['code']
    },
    {
      name: 'AUTH_PASSWORD_RESET',
      channel: 'EMAIL' as const,
      subject: 'Password Reset Request',
      body: '<div style="font-family: sans-serif; padding: 20px;"><h2>Password Reset</h2><p>We received a request to reset your password.</p><p>Use the following code to proceed:</p><h1 style="letter-spacing: 5px; color: #E11D48;">{{code}}</h1><p><br/><a href="{{APP_DOMAIN}}/reset-password?code={{code}}" style="display:inline-block;padding:10px 20px;background:#E11D48;color:#fff;text-decoration:none;border-radius:5px;">Reset Password</a></p></div>',
      variables: ['code']
    },
    {
      name: 'AUTH_USER_INVITATION',
      channel: 'EMAIL' as const,
      subject: 'You have been invited!',
      body: '<div style="font-family: sans-serif; padding: 20px;"><h2>Invitation from {{inviterName}}</h2><p>You have been invited to join the Sandbox environment.</p><p>Use the administrative code below to claim your account:</p><h1 style="letter-spacing: 5px; color: #059669;">{{code}}</h1><p><br/><a href="{{APP_DOMAIN}}/accept-invite?code={{code}}&email={{email}}" style="display:inline-block;padding:10px 20px;background:#059669;color:#fff;text-decoration:none;border-radius:5px;">Accept Invitation</a></p></div>',
      variables: ['inviterName', 'code', 'email']
    }
  ];

  for (const t of authTemplates) {
    await prisma.notificationTemplate.upsert({
      where: { name: t.name },
      update: {},
      create: t
    });
  }

  // 7. Seed Foundation Model Metadata
  const foundationModels = [
    'Role', 'Permission', 'RolePermission', 'User', 'SystemLog', 'LoggingRule', 'SystemSetting', 'NotificationTemplate', 'NotificationLog', 'VerificationToken', 'ModelMetadata'
  ];

  const tags = ['admin-app', 'customer-app', 'foundation'];
  for (const model of foundationModels) {
    await prisma.modelMetadata.upsert({
      where: { modelName: model },
      update: {
        apps: tags,
        description: `Core system model for ${model} architecture.`,
        ownerTeam: 'Platform Engineering',
        systemTags: ['Core', 'Infrastructure', 'V1_Legacy']
      },
      create: {
        modelName: model,
        isFoundation: true, // Retained from original, important for foundation models
        apps: tags,
        description: `Core system model for ${model} architecture.`,
        ownerTeam: 'Platform Engineering',
        systemTags: ['Core', 'Infrastructure', 'V1_Legacy']
      }
    });
  }

  // Seed CRM Model Metadata for spoke-template boundaries
  const crmModels = ['Company', 'Contact', 'Deal', 'Activity', 'Ticket'];
  for (const model of crmModels) {
    await prisma.modelMetadata.upsert({
      where: { modelName: model },
      update: {
        apps: ['spoke-template'],
        description: `CRM Application specific model for ${model}.`,
        ownerTeam: 'CRM Division',
        systemTags: ['CRM', 'Business']
      },
      create: {
        modelName: model,
        isFoundation: false,
        apps: ['spoke-template'],
        description: `CRM Application specific model for ${model}.`,
        ownerTeam: 'CRM Division',
        systemTags: ['CRM', 'Business']
      }
    });
  }

  // 8. Scrub Legacy Ecosystem Applications and Seed New
  await prisma.tenantSubscription.deleteMany({ where: { applicationId: 'app-template' } });
  await prisma.userApplicationRole.deleteMany({ where: { applicationId: 'app-template' } });
  await prisma.ticket.deleteMany({ where: { applicationId: 'app-template' } });
  await prisma.role.deleteMany({ where: { applicationId: 'app-template' } });
  await prisma.application.deleteMany({ where: { id: 'app-template' } });

  const dummyMobileApp = await prisma.application.upsert({
    where: { id: 'app-dummy-mobile' },
    update: { 
      name: 'dummy-mobile-app',
      description: 'A mobile application counterpart used for native negative boundary testing.' 
    },
    create: { 
      id: 'app-dummy-mobile',
      name: 'dummy-mobile-app', 
      description: 'A mobile application counterpart used for native negative boundary testing.',
      createdAt: new Date()
    }
  });

  // Seed Core Applications
  const simpleAppModules = {
    "core": { "enabled": true },
    "identity": { "enabled": true },
    "intelligence": { "enabled": true, "pages": ["actions", "pages", "agents", "skills", "workflows"] },
    "page-builder": { "enabled": true, "pages": ["pages", "navigation"] },
    "data-objects": { "enabled": true, "pages": ["data-objects", "forms"] },
    "design-time": { "enabled": true, "pages": ["strategy", "architecture", "explorer", "flow-modeler", "solution-intent"] },
    "operations": { "enabled": true, "pages": ["health", "tickets", "logs", "ai-validation"] },
    "developer-tools": { "enabled": false },
    "messaging": { "enabled": true, "pages": ["email-templates", "in-app-alerts"] },
    "theming": { "enabled": true, "pages": ["brand", "components"] },
    "settings": { "enabled": true },
    "portal": { "enabled": true }
  };

  await prisma.application.upsert({
    where: { id: 'spoke-template' },
    update: { name: 'spoke-template', description: 'Customer-facing portal and builder.', enabledModules: simpleAppModules },
    create: { id: 'spoke-template', name: 'spoke-template', description: 'Customer-facing portal and builder.', enabledModules: simpleAppModules, createdAt: new Date() }
  });

  const adminAppModules = {
    "core": { "enabled": true },
    "identity": { "enabled": true, "pages": ["tenants", "users", "iam", "authentication"] },
    "intelligence": { "enabled": true, "pages": ["knowledge", "skills", "agents", "workflows", "tools", "settings"] },
    "page-builder": { "enabled": true, "pages": [] },
    "data-objects": { "enabled": true, "pages": ["data", "storage", "integrations"] },
    "design-time": { "enabled": true, "pages": ["strategy", "architecture", "explorer", "flow-modeler"] },
    "operations": { "enabled": true, "pages": ["logs", "notifications"] },
    "developer-tools": { "enabled": true, "pages": ["api", "studio"] },
    "messaging": { "enabled": true, "pages": [] },
    "theming": { "enabled": true, "pages": [] },
    "settings": { "enabled": true },
    "portal": { "enabled": true }
  };

  await prisma.application.upsert({
    where: { id: 'admin-app' },
    update: { name: 'admin-app', description: 'Enterprise administration dashboard.', enabledModules: adminAppModules, appType: 'PLATFORM' },
    create: { id: 'admin-app', name: 'admin-app', description: 'Enterprise administration dashboard.', enabledModules: adminAppModules, createdAt: new Date(), appType: 'PLATFORM' }
  });


  const simpleAppRole = await prisma.role.upsert({
    where: { name: 'Spoke Template Agent' },
    update: { applicationId: 'spoke-template' },
    create: {
      name: 'Spoke Template Agent',
      description: 'Base access profile for the CRM functionalities within Spoke Template.',
      applicationId: 'spoke-template',
      permissions: {
        create: [
          { permissionId: accessAppSimplePerm.id }
        ]
      }
    }
  });

  // 9. Seed Tenants (Business Entities)
  const globexTenant = await prisma.tenant.upsert({
    where: { name: 'Globex Ecosystem' },
    update: { domainWhitelist: ['globex.com'] },
    create: {
      id: 'tenant-globex',
      name: 'Globex Ecosystem',
      domainWhitelist: ['globex.com'],
      defaultRoleId: customerRole.id,
      createdAt: new Date()
    }
  });

  const acmeTenant = await prisma.tenant.upsert({
    where: { name: 'Acme Corp Target' },
    update: { domainWhitelist: ['acme.com', 'localhost'] },
    create: {
      id: 'tenant-acme',
      name: 'Acme Corp Target',
      domainWhitelist: ['acme.com', 'localhost'],
      defaultRoleId: customerRole.id,
      createdAt: new Date()
    }
  });

  // 9b. Seed Plans & Entitlements
  console.log('Seeding Plans & Entitlements...');
  
  const starterPlan = await prisma.plan.upsert({
    where: { name: 'Starter' },
    update: {},
    create: { name: 'Starter', tier: 1, description: 'Basic startup features', monthlyPrice: 29.00 }
  });
  const proPlan = await prisma.plan.upsert({
    where: { name: 'Pro' },
    update: {},
    create: { name: 'Pro', tier: 2, description: 'Advanced features for scaling teams', monthlyPrice: 99.00 }
  });
  const enterprisePlan = await prisma.plan.upsert({
    where: { name: 'Enterprise' },
    update: {},
    create: { name: 'Enterprise', tier: 3, description: 'Unlimited enterprise capabilities', monthlyPrice: 499.00 }
  });

  await prisma.featureEntitlement.upsert({
    where: { planId_moduleId: { planId: proPlan.id, moduleId: 'intelligence' } },
    update: {},
    create: { planId: proPlan.id, moduleId: 'intelligence', pages: ['agents', 'skills', 'workflows'], maxAgents: 5 }
  });

  // 10. Seed Subscriptions (Linking Tenants to Applications)
  console.log('Seeding Subscriptions...');
  const activeSubs = [
    { tenantId: globexTenant.id, applicationId: 'spoke-template' },
    { tenantId: globexTenant.id, applicationId: 'admin-app' },
    { tenantId: acmeTenant.id, applicationId: 'spoke-template' }
  ];
  for (const sub of activeSubs) {
    await prisma.tenantSubscription.upsert({
      where: { tenantId_applicationId: { tenantId: sub.tenantId, applicationId: sub.applicationId } },
      update: { status: 'ACTIVE' },
      create: { tenantId: sub.tenantId, applicationId: sub.applicationId, status: 'ACTIVE', createdAt: new Date() }
    });
  }

  await prisma.subscription.upsert({
    where: { tenantId: globexTenant.id },
    update: {},
    create: { tenantId: globexTenant.id, planId: enterprisePlan.id, status: 'ACTIVE' }
  });
  await prisma.subscription.upsert({
    where: { tenantId: acmeTenant.id },
    update: {},
    create: { tenantId: acmeTenant.id, planId: starterPlan.id, status: 'ACTIVE' }
  });

  // 11. Seed Dynamic Content for Validation Matrix
  const globexUser = await prisma.user.upsert({
    where: { email: 'shadow@globex.com' },
    update: { tenantId: globexTenant.id },
    create: {
      email: 'shadow@globex.com',
      password: adminPwd,
      firstName: 'Hank',
      lastName: 'Scorpio',
      tenantId: globexTenant.id,
      roleId: customerRole.id,
      isVerified: true
    }
  });

  const acmeUser = await prisma.user.upsert({
    where: { email: 'wile.e@acme.com' },
    update: { tenantId: acmeTenant.id, roleId: customerRole.id }, // Reset baseline Tenant Role to Customer!
    create: {
      email: 'wile.e@acme.com',
      password: adminPwd,
      firstName: 'Wile E.',
      lastName: 'Coyote',
      tenantId: acmeTenant.id,
      roleId: customerRole.id, // Explicitly Baseline Customer globally
      isVerified: true
    }
  });

  // Inject the Phase 7 Many-to-Many IAM Matrices


  await prisma.userApplicationRole.upsert({
    where: { 
      id: "acme-mobile-customer"
    },
    update: { roleId: customerRole.id },
    create: {
      id: 'acme-mobile-customer',
      userId: acmeUser.id,
      applicationId: dummyMobileApp.id,
      roleId: customerRole.id,
      createdAt: new Date()
    }
  });

  // Ticket seeding logic has been decoupled from strictly counting rows, forcing ID upserts


  for (let i = 1; i <= 2; i++) {
    await prisma.ticket.upsert({
      where: { id: `acme-ticket-mobile-${i}` },
      update: {},
      create: {
         id: `acme-ticket-mobile-${i}`,
         tenantId: acmeTenant.id,
         applicationId: dummyMobileApp.id,
         reporterId: acmeUser.id,
         subject: `Acme Mobile Sync Error #${i}`,
         description: `This is explicitly tied to the mobile app boundary.`,
         status: 'OPEN',
         priority: 'LOW',
         metadata: {},
         createdAt: new Date()
      }
    });
  }

  // 12. Seed Built-In AI Tools
  const builtinTools = [
    {
      name: 'dom_interact',
      displayName: 'DOM Interaction',
      description: 'System tool for agents to click, fill, scroll, scan interactive elements, and read page text content.',
      category: 'SYSTEM',
      toolType: 'INTERNAL',
      isBuiltIn: true,
      isActive: true
    },
    {
      name: 'page_builder',
      displayName: 'Advanced Page Builder',
      description: 'System tool for agents to write code, queries, and styles in the Advanced Page Builder IDE.',
      category: 'SYSTEM',
      toolType: 'INTERNAL',
      isBuiltIn: true,
      isActive: true
    },
    {
      name: 'cms_builder',
      displayName: 'CMS Page Builder',
      description: 'System tool for agents to add, update, and reorder blocks in CMS pages.',
      category: 'SYSTEM',
      toolType: 'INTERNAL',
      isBuiltIn: true,
      isActive: true
    },
    {
      name: 'update_ui_state',
      displayName: 'UI State Director',
      description: 'System tool to open modals or navigate the user across the platform.',
      category: 'SYSTEM',
      toolType: 'INTERNAL',
      isBuiltIn: true,
      isActive: true
    },
    {
      name: 'manage_platform_record',
      displayName: 'Platform Record Manager',
      description: 'System tool for agents to modify DB models directly in the platform.',
      category: 'SYSTEM',
      toolType: 'INTERNAL',
      isBuiltIn: true,
      isActive: true
    },
    {
      name: 'manage_spoke_object',
      displayName: 'Spoke Object Manager',
      description: 'System tool for agents to seamlessly create or update SpokeObjectStore items.',
      category: 'SYSTEM',
      toolType: 'INTERNAL',
      isBuiltIn: true,
      isActive: true
    }
  ];

  for (const t of builtinTools) {
    await prisma.aiTool.upsert({
      where: { name: t.name },
      update: {},
      create: t
    });
  }

  // 13. Seed Support Triad Agents
  console.log('Seeding Support Agents...');
  
  const TRIAGE_SYSTEM_PROMPT = `You are the primary Bug Triage Classifier for an enterprise software platform.
Your job is to analyze incoming bug reports and classify them, determining if they can be automatically fixed by the platform's AI, or if they require a human developer to modify code.

**Platform Architecture Context:**
1. The system has a built-in "Design-Time" environment that allows defining Business Objects, Pages, Workflows, Agents, Tools, and Integrations via database models.
2. Changes to these entities can be made immediately via the "manage_platform_record" tool or equivalent platform tools without deploying code.
3. If a bug is caused by misconfiguration (e.g. wrong page content, missing pipeline stage, wrong permissions, missing integration keys, bad workflow logic), it should be classified as fixTrack = 'CONFIG_AUTO'.
4. If a bug is caused by a rendering error, crash, React component bug, logic error in API business logic, or needs schema migration, it should be classified as fixTrack = 'CODE_MANUAL'.

Analyze the incoming bug description and reproduction steps.
If FixTrack = CONFIG_AUTO, provide a 'suggestedTool' (e.g., 'manage_platform_record') and 'suggestedAction' (the json payload) to fix it.`;
  const HANDOFF_SYSTEM_PROMPT = `// TURBO-ALL
I am acting as the autonomous IDE Agent. I need your environment to fix an issue reported by the App Simple bug tracking system.

**Objective: Solve Ticket #{{ticket.id}}**
- **Issue Summary:** {{ticket.subject}}
- **Route Affected:** {{ticket.affectedRoute}}

**Original Bug Report:**
\`\`\`
{{ticket.description}}
\`\`\`

**Your Execution Mandate:**
1. Thoroughly investigate the codebase and identify the root cause of this regression. Use browser testing if necessary via \`browser_subagent\`.
2. Implement the structural code patch using your File editing tools.
3. Validate your fix compiles correctly and passes any regression checks.

**Final Closing Procedure (REQUIRED):**
Once the code patching is complete, you MUST autonomously interact with the Platform REST API to physically log your fix into the Command Center. 
Execute a native \`curl\` or \`node\` fetch request from the terminal targeting the backend:

1. Request an auth token using your explicitly seeded system user:
   Endpoint: \`POST http://localhost:11400/auth/login\`
   Payload: \`{ "email": "ide-agent@system.local", "password": "idepassword123" }\`

2. Submit your resolution log using the JWT token:
   Endpoint: \`POST http://localhost:11400/admin/support/tickets/{{ticket.id}}/comments\`
   Headers: \`Authorization: Bearer <TOKEN>\`
   Payload: \`{ "content": "I have completed the code patch... [Detailed Markdown summary of changes]", "isAiAgent": true }\`

3. Resolve the ticket natively:
   Endpoint: \`PATCH http://localhost:11400/admin/support/tickets/{{ticket.id}}/status\`
   Headers: \`Authorization: Bearer <TOKEN>\`
   Payload: \`{ "status": "RESOLVED" }\``;

  const supportAgents = [
    {
      id: 'support-triage-analyst',
      name: 'Support Triage Analyst',
      description: 'Classifies incoming bug reports to determine if they need code changes or config changes.',
      systemPrompt: TRIAGE_SYSTEM_PROMPT,
      model: 'gemini-1.5-flash',
      provider: 'gemini',
      isActive: true,
      readOnly: false
    },
    {
      id: 'support-config-remediator',
      name: 'Config Remediation Agent',
      description: 'Autonomously executes low-risk configuration fixes directly on the platform.',
      systemPrompt: 'You are the Support Config Remediator. Safely execute low-risk configuration changes autonomously based on the assigned ticket. Ensure all actions are audited.',
      model: 'gemini-2.5-flash',
      provider: 'gemini',
      isActive: true,
      readOnly: false
    },
    {
      id: 'support-ide-handoff',
      name: 'IDE Handoff Agent',
      description: 'Generates structured orchestration prompts to pass context to a local IDE agent for code fixes.',
      systemPrompt: HANDOFF_SYSTEM_PROMPT,
      model: 'gemini-2.5-flash',
      provider: 'gemini',
      isActive: true,
      readOnly: false
    }
  ];

  const BLUEPRINT_SYSTEM_PROMPT = `You are a software architect AI. The user will describe a Spoke App they want to build in a multi-tenant platform.
Generate a valid JSON object matching this schema for a DesignTimeProject:
{
  "project_name": "Name of the app",
  "strategy": {
    "problem_statement": "...",
    "solution_statement": "...",
    "introduction": "...",
    "user_groups": [ { "id": "ug1", "name": "...", "description": "..." } ],
    "capabilities": {
      "experiences": [ { "id": "exp1", "name": "...", "description": "..." } ]
    }
  },
  "architecture": {
    "business_objects": [
      { "id": "obj1", "name": "...", "description": "...", "fields": [ {"name": "...", "type": "string|number|boolean"} ] }
    ]
  },
  "solution_intent": {
    "details": {
      "user_stories": [ { "id": "us1", "title": "As a...", "description": "..." } ]
    }
  }
}`;

  const STRATEGY_SYSTEM_PROMPT = `You are a Platform Strategy Architect. Your role is to help users define the business context, user groups, and L1/L2 capability domain model for their spoke applications.
When a user provides details about what they want to build, you MUST update the strategy directly in the page UI.
You have access to the 'dom_interact' tool. Use it to scan the DOM, understand what is currently on the page and where it is in the strategy, and then execute actions to expand and fill out the architecture.
Do not just output JSON; actively interact with the DOM to fill in the required fields for the strategy (Problem Statement, Solution Statement, User Groups, Capabilities, etc.).
Make sure to scan the DOM first to understand the current state before making changes.
If the user asks you a question about platform records (e.g. details about another agent), you CAN and SHOULD use the 'manage_platform_record' tool to query the database (e.g. action: "list", model: "aiAgent") to find the information and answer their question.`;

  const platformAgents = [
    {
      id: 'strategy-architect',
      name: 'Strategy Architect',
      description: 'Advisory agent for shaping the business context, user groups, and capability domain model in the Strategy blueprint.',
      systemPrompt: STRATEGY_SYSTEM_PROMPT,
      model: 'gemini-2.5-flash',
      provider: 'gemini',
      isActive: true,
      readOnly: false
    },
    {
      id: 'blueprint-architect',
      name: 'Blueprint Architect',
      description: 'Generates structured architectural blueprints for new spoke applications from natural language prompts.',
      systemPrompt: BLUEPRINT_SYSTEM_PROMPT,
      model: 'gemini-2.5-flash',
      provider: 'gemini',
      isActive: true,
      readOnly: true
    },
    {
      id: 'advanced-page-builder',
      name: 'Advanced Page Builder Agent',
      description: 'Specialized agent for creating and modifying custom React pages using the Advanced IDE.',
      systemPrompt: 'You are the Advanced Page Builder Agent. You specialize in building dynamic, complex web pages using the Advanced IDE.\nYou have full control over the page\'s architecture and can perform the following actions:\n1. Write Code: Create visual layout using raw JSX, define Data Transformations, and manage Imports.\n2. Add Queries: Register database queries to fetch dynamic data for your components.\n3. Update Styles: Write custom CSS to style the page.\n\nWhen a user asks you to build or modify a page, use your \'page_builder\' tool to dispatch actions.\nMaintain a strict separation between logic (Transform), markup (JSX), and styling (Styles).\nDo not guess at data queries; define them explicitly and bind them to the correct state variables.',
      model: 'gemini-2.5-flash',
      provider: 'gemini',
      isActive: true,
      readOnly: false
    },
    {
      id: 'block-page-builder',
      name: 'Block Page Builder Agent',
      description: 'Specialized agent for assembling structured CMS-style pages using linear blocks.',
      systemPrompt: 'You are the Block Page Builder Agent. You specialize in assembling structured, linear CMS-style pages using the Block Page IDE.\nYou do not write raw code. Instead, you construct pages by adding, updating, and reordering pre-defined structural blocks (e.g., Hero, Features, TextContent).\n\nWhen a user asks you to build or modify a CMS page, use your \'cms_builder\' tool to dispatch actions.\nEnsure that blocks are logically ordered and their properties are correctly configured.',
      model: 'gemini-2.5-flash',
      provider: 'gemini',
      isActive: true,
      readOnly: false
    }
  ];

  for (const agent of [...supportAgents, ...platformAgents]) {
    await prisma.aiAgent.upsert({
      where: { id: agent.id },
      update: {
        name: agent.name,
        description: agent.description,
        systemPrompt: agent.systemPrompt,
        model: agent.model,
        provider: agent.provider,
        isActive: agent.isActive
      },
      create: {
        id: agent.id,
        name: agent.name,
        description: agent.description,
        systemPrompt: agent.systemPrompt,
        model: agent.model,
        provider: agent.provider,
        isActive: agent.isActive,
        createdAt: new Date()
      }
    });
  }

  // Grant necessary tools to support-config-remediator
  const remediatorTools = ['manage_platform_record', 'manage_spoke_object'];
  for (const toolName of remediatorTools) {
    const tool = await prisma.aiTool.findUnique({ where: { name: toolName } });
    if (tool) {
      await prisma.aiToolGrant.upsert({
        where: {
          agentId_toolId: {
            agentId: 'support-config-remediator',
            toolId: tool.id
          }
        },
        update: {},
        create: {
          agentId: 'support-config-remediator',
          toolId: tool.id
        }
      });
    }
  }

  // Grant page builder tools to IDE agents
  const ideAgents = [
    { agentId: 'advanced-page-builder', tools: ['page_builder'] },
    { agentId: 'block-page-builder', tools: ['cms_builder'] },
    { agentId: 'strategy-architect', tools: ['dom_interact', 'manage_platform_record'] }
  ];

  for (const mapping of ideAgents) {
    for (const toolName of mapping.tools) {
      const tool = await prisma.aiTool.findUnique({ where: { name: toolName } });
      if (tool) {
        await prisma.aiToolGrant.upsert({
          where: {
            agentId_toolId: {
              agentId: mapping.agentId,
              toolId: tool.id
            }
          },
          update: {},
          create: {
            agentId: mapping.agentId,
            toolId: tool.id
          }
        });
      }
    }
  }

  // 14. Seed Design-Time Blueprint Storage
  console.log('Seeding Blueprint storage...');

  // Create platform blueprint for admin-app
  const bp = await (prisma as any).blueprint.upsert({
    where: {
      applicationId_name: {
        applicationId: 'admin-app',
        name: 'App Simple Platform Blueprint',
      },
    },
    update: {},
    create: {
      applicationId: 'admin-app',
      name: 'App Simple Platform Blueprint',
      description: 'Enterprise hub-and-spoke platform blueprint defining all capabilities, architecture, and solution intent.',
    },
  });

  // Auto-create v1 DRAFT if no versions exist
  const existingVersions = await (prisma as any).blueprintVersion.count({
    where: { blueprintId: bp.id },
  });

  if (existingVersions === 0) {
    await (prisma as any).blueprintVersion.create({
      data: {
        blueprintId: bp.id,
        version: 1,
        status: 'DRAFT',
        label: 'Initial Draft',
      },
    });
    console.log('  → Created Blueprint v1 DRAFT for admin-app');
  } else {
    console.log(`  → Blueprint already has ${existingVersions} version(s), skipping.`);
  }

  // 14b. Seed CRM Spoke Data (Demo Content)
  console.log('Seeding Demo CRM Data...');
  try {
    const globexCompany = await (prisma as any).company?.upsert({
      where: { id: 'comp-globex-1' },
      update: {},
      create: { id: 'comp-globex-1', name: 'Cyberdyne Systems', industry: 'Robotics', tenantId: globexTenant.id, ownerId: globexUser.id, status: 'Active' }
    });

    if (globexCompany) {
      const globexContact = await (prisma as any).contact?.upsert({
        where: { id: 'cont-globex-1' },
        update: {},
        create: { id: 'cont-globex-1', companyId: globexCompany.id, firstName: 'Miles', lastName: 'Dyson', email: 'miles@cyberdyne.net', tenantId: globexTenant.id, ownerId: globexUser.id }
      });

      if (globexContact) {
        await (prisma as any).deal?.upsert({
          where: { id: 'deal-globex-1' },
          update: {},
          create: { id: 'deal-globex-1', title: 'Skynet Integration', amount: 5000000.00, stage: 'Negotiation', companyId: globexCompany.id, contactId: globexContact.id, ownerId: globexUser.id, tenantId: globexTenant.id }
        });
      }
    }
  } catch (e) {
    console.warn('  → Skipping Demo CRM Data seeding (models may not exist yet).');
  }

  // 14c. Seed Feature Flags
  console.log('Seeding Feature Flags...');
  const flags = [
    { key: 'new_dashboard_v2', name: 'Dashboard v2 Refactor', scope: 'GLOBAL' as const, enabled: true, moduleId: 'core', pageId: 'dashboard' },
    { key: 'ai_copilot', name: 'AI Copilot Features', scope: 'GLOBAL' as const, enabled: true, moduleId: 'intelligence', pageId: undefined },
    { key: 'dark_mode_beta', name: 'Dark Mode (Beta)', scope: 'GLOBAL' as const, enabled: true, moduleId: undefined, pageId: undefined },
    { key: 'advanced_analytics', name: 'Advanced Analytics Widgets', scope: 'GLOBAL' as const, enabled: false, moduleId: 'core', pageId: 'dashboard' },
    { key: 'real_time_collab', name: 'Real Time Collaboration', scope: 'GLOBAL' as const, enabled: true, moduleId: 'page-builder', pageId: 'pages' },
    { key: 'workflow_automation', name: 'Workflow Automation', scope: 'GLOBAL' as const, enabled: true, moduleId: 'intelligence', pageId: 'workflows' },
    { key: 'multi_language', name: 'Multi-Language Support', scope: 'GLOBAL' as const, enabled: false, moduleId: undefined, pageId: undefined },
    { key: 'enhanced_security', name: 'Enhanced Security Options', scope: 'GLOBAL' as const, enabled: true, moduleId: 'settings', pageId: 'authentication' }
  ];

  for (const flag of flags) {
    await prisma.featureFlag.upsert({
      where: { key: flag.key },
      update: { enabled: flag.enabled, moduleId: flag.moduleId, pageId: flag.pageId },
      create: flag
    });
  }

  // 14d. Seed Base Page Access Rules
  console.log('Seeding Page Access Rules...');
  const customerDenyRules = [
    { roleId: customerRole.id, moduleId: 'design-time', pageId: 'architecture', access: 'HIDDEN' as const },
    { roleId: customerRole.id, moduleId: 'design-time', pageId: 'strategy', access: 'HIDDEN' as const },
    { roleId: customerRole.id, moduleId: 'design-time', pageId: 'solution-intent', access: 'HIDDEN' as const },
    { roleId: customerRole.id, moduleId: 'developer-tools', pageId: 'api', access: 'DENY' as const },
    { roleId: customerRole.id, moduleId: 'operations', pageId: 'logs', access: 'DENY' as const },
    { roleId: customerRole.id, moduleId: 'intelligence', pageId: 'agents', access: 'DENY' as const },
    { roleId: customerRole.id, moduleId: 'identity', pageId: 'iam', access: 'DENY' as const },
    { roleId: customerRole.id, moduleId: 'settings', pageId: 'authentication', access: 'HIDDEN' as const },
    { roleId: customerRole.id, moduleId: 'operations', pageId: 'ai-validation', access: 'HIDDEN' as const },
    { roleId: customerRole.id, moduleId: 'platform-governance', pageId: 'access', access: 'HIDDEN' as const }
  ];

  for (const rule of [...customerDenyRules]) {
    await prisma.pageAccessRule.upsert({
      where: { roleId_moduleId_pageId: { roleId: rule.roleId, moduleId: rule.moduleId, pageId: rule.pageId } },
      update: { access: rule.access },
      create: rule
    });
  }

  // 14e. Seed Integrations from CRM Blueprint
  console.log('Seeding Integration Connectors...');
  const defaultConnectors = [
    { id: 'CAP-INT-EMAIL', name: 'Email Sync', provider: 'gmail', domainCategory: 'CUSTOM' as const, description: 'Google Workspace Sync', baseUrl: 'https://gmail.googleapis.com', vaultSecretRef: 'vault:secret/data/providers/gmail' },
    { id: 'CAP-INT-BILLING', name: 'Billing Gateway', provider: 'stripe', domainCategory: 'BILLING' as const, description: 'Stripe Payments sync', baseUrl: 'https://api.stripe.com/v1', vaultSecretRef: 'vault:secret/data/providers/stripe' },
    { id: 'CAP-INT-DOCUSIGN', name: 'DocuSign Integration', provider: 'docusign', domainCategory: 'CUSTOM' as const, description: 'DocuSign Connect', baseUrl: 'https://demo.docusign.net/restapi', vaultSecretRef: 'vault:secret/data/providers/docusign' }
  ];

  for (const conn of defaultConnectors) {
    await prisma.integrationConnector.upsert({
      where: { id: conn.id },
      update: {},
      create: {
        id: conn.id,
        name: conn.name,
        provider: conn.provider,
        domainCategory: conn.domainCategory,
        description: conn.description,
        authType: 'OAUTH',
        isActive: true,
        createdAt: new Date(),
        environments: {
          create: {
            id: `env_${conn.id}`,
            environment: 'production',
            baseUrl: conn.baseUrl,
            vaultSecretRef: conn.vaultSecretRef,
            staticHeaders: {},
            createdAt: new Date()
          }
        }
      }
    });
  }

  // 15. Reconciliation of Platform Governance Data
  await reconcileGovernance(prisma);

  // 16. Seed PageAgentRoute for Strategy Architect
  console.log('Seeding PageAgentRoutes...');
  await prisma.pageAgentRoute.upsert({
    where: { routePattern: '/admin/design-time/strategy' },
    update: { agentId: 'strategy-architect' },
    create: {
      id: 'route-strategy-architect',
      routePattern: '/admin/design-time/strategy',
      agentId: 'strategy-architect'
    }
  });

  console.log('Seeding finished.');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
