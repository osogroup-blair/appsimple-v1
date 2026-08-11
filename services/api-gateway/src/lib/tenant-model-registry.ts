/**
 * Tenant Model Classification Registry
 * 
 * Formally classifies which Prisma models live in the management (shared) database
 * vs. which can be routed to a tenant's dedicated database.
 * 
 * For SHARED isolation tier tenants, all models are queried from the shared DB with row-level scoping.
 * For DEDICATED isolation tier tenants, TENANT_MODELS are queried from the tenant's isolated DB.
 */

/**
 * MANAGEMENT_MODELS: Always live in the shared/central database.
 * These are platform infrastructure models that span all tenants.
 */
export const MANAGEMENT_MODELS = new Set([
  'User', 'Role', 'Permission', 'RolePermission',
  'Application', 'Tenant', 'TenantSubscription',
  'UserApplicationRole',
  'SystemLog', 'LoggingRule', 'SystemSetting',
  'NotificationTemplate', 'NotificationLog', 'VerificationToken',
  'ModelMetadata', 'DataSourceConnection',
  'Page', 'PageRevision', 'SitemapNode', 'Experiment', 'ExperimentVariant',
  'AiAgent', 'AiTool', 'AiToolGrant', 'AiSkill', 'AiAgentSkill', 'AiSkillTool',
  'AiWorkflow', 'AiWorkflowVersion', 'AiWorkflowConfig',
  'AiExecutionTrace', 'AiExecutionLog', 'AiNodeExecutionState',
  'AiProviderConfig', 'AiChatSession', 'AiChatMessage',
  'AiInvocationLog', 'AiBackgroundTask', 'AiFeedback',
  'AiTestChatSession', 'AiTestChatMessage',
  'AiWorkflowStep', 'PageAgentRoute',
  'ApiSchema', 'MockRoute', 'AppDomain', 'AppFeature', 'ApiDependency',
  'StudioCollection', 'StudioRequest', 'StudioEnvironment',
  'TestScript', 'CollectionVariable', 'TestResult',
  'IntegrationConnector', 'EnvironmentMapping', 'DataSyncRule', 'SyncEventLog',
  'IdentityProvider', 'AuthBranding', 'SecurityPolicy',
  'ThemeConfig', 'IntegrationsConfig',
  'AuditLog', 'KnowledgeEmbedding', 'KnowledgeDocument',
]);

/**
 * TENANT_MODELS: Business data models that CAN be routed to a dedicated tenant DB.
 * For SHARED tier tenants, these stay in the shared DB with row-level scoping.
 * For DEDICATED tier tenants, these are queried from the tenant's isolated DB.
 */
export const TENANT_MODELS = new Set([
  'Company', 'Contact', 'Deal', 'Activity',
  'Product', 'Order', 'OrderItem',
  'Ticket',
  'SpokeObjectStore', 'SpokeTemplate',
  // All dynamically deployed models via Schema Compiler default here
]);

/**
 * Check if a model should be routed to the tenant's dedicated database
 */
export function isTenantRoutableModel(modelName: string): boolean {
  return TENANT_MODELS.has(modelName);
}

/**
 * Check if a model must always stay in the management database
 */
export function isManagementModel(modelName: string): boolean {
  return MANAGEMENT_MODELS.has(modelName);
}
