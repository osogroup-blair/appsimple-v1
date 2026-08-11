import { Router } from 'express';
import { getAppManifest, updateAppModules } from '../controllers/apps-manifest.controller';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.get('/:id/manifest', getAppManifest); // Allow spoke boot to fetch its own manifest
router.patch('/:id/modules', requireAuth, updateAppModules); // Protected admin route

export default router;
