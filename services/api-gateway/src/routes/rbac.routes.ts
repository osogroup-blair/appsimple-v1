import { Router } from 'express';
import * as rbacController from '../controllers/rbac.controller';
import { requireAuth, requirePermission } from '../middleware/auth';

const router = Router();

// Only users with write:roles permission can access these endpoints
router.use(requireAuth);
router.use(requirePermission('write:roles'));

router.get('/roles', rbacController.getRoles);
router.post('/roles', rbacController.createRole);
router.patch('/roles/:id', rbacController.updateRole);
router.delete('/roles/:id', rbacController.deleteRole);
router.post('/assign', rbacController.assignRoleToUser);
router.get('/permissions', rbacController.getPermissions);

export default router;
