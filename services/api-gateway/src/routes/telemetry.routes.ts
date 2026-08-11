import { Router } from 'express';
import { ingestLog, listLogs, listRules, createRule, updateRule, deleteRule, getSettings, updateSetting } from '../controllers/telemetry.controller';
import { requireAuth, requirePermission } from '../middleware/auth';

const router = Router();

// Publicly accessible to frontends (to report their own crashes)
// We use a separate auth middleware strategy in prod to verify the frontend origin
router.post('/log', ingestLog);

// Admin-only access to read logs
router.get('/', requireAuth, requirePermission('read:logs'), listLogs);

// Admin-only access to manage logging rules
router.get('/rules', requireAuth, requirePermission('read:admin'), listRules);
router.post('/rules', requireAuth, requirePermission('write:admin'), createRule);
router.patch('/rules/:id', requireAuth, requirePermission('write:admin'), updateRule);
router.delete('/rules/:id', requireAuth, requirePermission('write:admin'), deleteRule);

// Admin-only access to manage global system settings (Telemetry Modes)
router.get('/settings', requireAuth, requirePermission('read:admin'), getSettings);
router.patch('/settings/:key', requireAuth, requirePermission('write:admin'), updateSetting);

export default router;
