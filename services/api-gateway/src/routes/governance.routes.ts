import { Router } from 'express';
import { requireAuth, requirePermission } from '../middleware/auth';
import * as Governance from '../controllers/governance.controller';

const router = Router();

router.use(requireAuth);

router.get('/tasks', requirePermission('read:admin'), Governance.listChangeRequests);
router.get('/tasks/:id', requirePermission('read:admin'), Governance.getChangeRequest);
router.post('/tasks/:id/approve', requirePermission('write:admin'), Governance.approveChangeRequest);
router.post('/tasks/:id/reject', requirePermission('write:admin'), Governance.rejectChangeRequest);

export default router;
