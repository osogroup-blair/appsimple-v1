import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { requireSpokePermission } from '../middleware/auth';
import { tenantEnforcementMiddleware } from '../middleware/tenant.middleware';
import {
  createSpokeObject,
  listSpokeObjects,
  getSpokeObject,
  updateSpokeObject,
  extractSpokeObject,
  archiveSpokeObject
} from '../controllers/spoke.controller';

import {
  listTemplates
} from '../controllers/spoke-template.controller';

const router = Router();

// Base middleware: All Spoke routes require authentication and tenant headers
router.use(requireAuth);
router.use(tenantEnforcementMiddleware);

// Routes with Spoke-specific permission checks via requireSpokePermission
// Note: We use dynamic path param extraction in requireSpokePermission where necessary.

// Template endpoints (Must precede /:id routes to avoid capture)
// Note: We intentionally map these without requiring explicit 'read:spoke' capability,
// as templates act as global structural blueprint definitions available to all Tenant members.
// NOTE: Mutations (POST/PATCH/DELETE) have been removed. Schema creation must occur via the Blueprint compiler.
router.get('/templates', listTemplates);

// Collection endpoints
router.post('/', requireSpokePermission('write'), createSpokeObject);
router.get('/', requireSpokePermission('read'), listSpokeObjects);

// Single object endpoints
router.get('/:id', requireSpokePermission('read'), getSpokeObject);
router.patch('/:id', requireSpokePermission('write'), updateSpokeObject);
router.get('/:id/extract', requireSpokePermission('read'), extractSpokeObject);
router.delete('/:id', requireSpokePermission('delete'), archiveSpokeObject);

export default router;
