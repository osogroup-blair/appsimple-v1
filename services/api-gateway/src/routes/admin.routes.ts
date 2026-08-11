import { Router } from 'express';
import { requireAuth, requirePermission, requireDynamicModelPermission } from '../middleware/auth';
import { simulationMiddleware } from '../middleware/simulation';
import { listUsers, updateUserRole, assignTenantToUser, createUser, deleteUser, assignAppRole, revokeAppRole, listModels, getSchema, deploySchema, simulateToken, getModelData, queryModelData, createModelRecord, updateModelRecord, deleteModelRecord, inviteUser, getSettings, updateSetting, updateModelMetadata } from '../controllers/admin.controller';
import * as Notif from '../controllers/notification.controller';
import * as Tenants from '../controllers/admin/tenants.controller';
import * as Applications from '../controllers/admin/applications.controller';
import * as Studio from '../controllers/studio.controller';
import * as StudioStorage from '../controllers/studio-storage.controller';
import * as Support from '../controllers/support.controller';
import * as Connections from '../controllers/connections.controller';
import * as Theme from '../controllers/admin/theme.controller';
import * as DataModels from '../controllers/data-model.controller';

const router = Router();

// Secure all admin routes basically
router.use(requireAuth);

// User Management (still protected globally by original admin permission)
router.get('/users', requirePermission('read:admin'), listUsers);
router.post('/users', requirePermission('write:admin'), createUser);
router.post('/users/invite', requirePermission('write:admin'), inviteUser);
router.patch('/users/:id/role', requirePermission('write:admin'), updateUserRole);
router.patch('/users/:id/tenant', requirePermission('write:admin'), assignTenantToUser);
router.delete('/users/:id', requirePermission('write:admin'), deleteUser);

// Explicit Application IAM Overrides
router.post('/users/:id/app-roles', requirePermission('write:admin'), assignAppRole);
router.delete('/users/:id/app-roles/:applicationId/:roleId', requirePermission('write:admin'), revokeAppRole);

// System Settings
router.get('/settings', requirePermission('read:admin'), getSettings);
router.patch('/settings/:key', requirePermission('write:admin'), updateSetting);

// Connected Ecosystem Tenants & Applications
router.get('/tenants', requirePermission('read:admin'), Tenants.getTenants);
router.post('/tenants', requirePermission('write:admin'), Tenants.createTenant);
router.patch('/tenants/:id', requirePermission('write:admin'), Tenants.updateTenant);
router.delete('/tenants/:id', requirePermission('write:admin'), Tenants.deleteTenant);
router.post('/tenants/:id/subscriptions', requirePermission('write:admin'), Tenants.toggleTenantSubscription);
router.post('/tenants/:id/bulk-app-access', requirePermission('write:admin'), Tenants.bulkAssignAppAccess);

// Tenant Database Isolation Management
router.post('/tenants/:id/provision-dedicated', requirePermission('write:admin'), Tenants.provisionDedicatedDb);
router.post('/tenants/:id/decommission-dedicated', requirePermission('write:admin'), Tenants.decommissionDedicatedDb);
router.get('/tenants/:id/isolation-status', requirePermission('read:admin'), Tenants.getIsolationStatus);
router.post('/tenants/:id/migrate-data', requirePermission('write:admin'), Tenants.migrateDataToDedicated);

router.get('/applications', requirePermission('read:admin'), Applications.getApplications);
router.patch('/applications/:id', requirePermission('write:admin'), Applications.updateApplication);
router.patch('/applications/:id/modules/:moduleId', requirePermission('write:admin'), Applications.toggleApplicationModule);
router.patch('/applications/:id/modules/:moduleId/pages/:pageId', requirePermission('write:admin'), Applications.toggleApplicationPage);

// Theme Engine
router.get('/theme', requirePermission('read:admin'), Theme.getTheme);
router.put('/theme', requirePermission('write:admin'), Theme.updateTheme);

// Multi-DB Connection Hub Architecture
router.get('/connections', requirePermission('read:admin'), Connections.getConnections);
router.post('/connections', requirePermission('write:admin'), Connections.createConnection);
router.post('/connections/test', requirePermission('write:admin'), Connections.testConnection);
router.patch('/connections/:id', requirePermission('write:admin'), Connections.updateConnection);
router.delete('/connections/:id', requirePermission('write:admin'), Connections.deleteConnection);

// Dynamic CMS — Read
router.get('/data-models', requirePermission('read:admin'), DataModels.getAppModels);
router.get('/data-models/available', requirePermission('read:admin'), DataModels.getAvailableModels);
router.get('/data/models', requirePermission('read:admin'), listModels);
router.get('/data/schema', requirePermission('read:admin'), getSchema);
router.post('/data/schema/deploy', requirePermission('write:admin'), deploySchema);
router.patch('/data/metadata/:modelName', requirePermission('write:admin'), updateModelMetadata);
router.get('/data/:model', simulationMiddleware, requireDynamicModelPermission('read'), getModelData);
router.post('/data/:model/query', simulationMiddleware, requireDynamicModelPermission('read'), queryModelData);

// Dynamic CMS — Write
router.post('/data/:model', simulationMiddleware, requireDynamicModelPermission('write'), createModelRecord);
router.patch('/data/:model/:id', simulationMiddleware, requireDynamicModelPermission('write'), updateModelRecord);
router.delete('/data/:model/:id', simulationMiddleware, requireDynamicModelPermission('delete'), deleteModelRecord);

// System Testing Tools
router.post('/system/simulate-token', requirePermission('write:admin'), simulateToken);

// API Studio Sandbox Execute Node
router.post('/studio/execute', requirePermission('write:admin'), Studio.executeSandboxRequest);

// API Studio Sandbox Storage Nodes
router.get('/studio/collections', requirePermission('read:admin'), StudioStorage.getCollections);
router.post('/studio/collections', requirePermission('write:admin'), StudioStorage.createCollection);
router.delete('/studio/collections/:id', requirePermission('write:admin'), StudioStorage.deleteCollection);
router.post('/studio/collections/:collectionId/requests', requirePermission('write:admin'), StudioStorage.createRequest);
router.patch('/studio/requests/:id', requirePermission('write:admin'), StudioStorage.updateRequest);
router.delete('/studio/requests/:id', requirePermission('write:admin'), StudioStorage.deleteRequest);

// --- NOTIFICATION ENGINE ---
router.get('/notifications/templates', requirePermission('read:admin'), Notif.getTemplates);
router.post('/notifications/templates', requirePermission('write:admin'), Notif.createTemplate);
router.get('/notifications/templates/:id', requirePermission('read:admin'), Notif.getTemplateById);
router.patch('/notifications/templates/:id', requirePermission('write:admin'), Notif.updateTemplate);
router.delete('/notifications/templates/:id', requirePermission('write:admin'), Notif.deleteTemplate);

router.get('/notifications/logs', requirePermission('read:admin'), Notif.getOutboundLogs);
router.post('/notifications/test', requirePermission('write:admin'), Notif.testNotification);

// --- SUPPORT TICKETS ---
router.get('/support/metrics', requirePermission('read:admin'), Support.getMetrics);
router.get('/support/tickets', requirePermission('read:admin'), Support.getTickets);
router.get('/support/tickets/:id', requirePermission('read:admin'), Support.getTicketDetail);
router.post('/support/tickets/:id/comments', requirePermission('write:admin'), Support.addComment);
router.patch('/support/tickets/:id/assign', requirePermission('write:admin'), Support.assignTicket);
router.patch('/support/tickets/:id', requirePermission('write:admin'), Support.updateTicket);
router.patch('/support/tickets/:id/status', requirePermission('write:admin'), Support.updateTicketStatus);
router.post('/support/tickets/:id/fix-attempts', requirePermission('write:admin'), Support.createFixAttempt);
router.patch('/support/fix-attempts/:id/approve', requirePermission('write:admin'), Support.approveFixAttempt);
router.patch('/support/fix-attempts/:id/reject', requirePermission('write:admin'), Support.rejectFixAttempt);
router.delete('/support/tickets/:id', requirePermission('write:admin'), Support.deleteTicket);

export default router;
