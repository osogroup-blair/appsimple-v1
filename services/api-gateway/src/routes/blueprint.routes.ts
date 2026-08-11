import { Router } from 'express';
import { requireAuth, requirePermission } from '../middleware/auth';
import * as Blueprint from '../controllers/blueprint.controller';

const router = Router();

router.use(requireAuth);

// ── Blueprint CRUD ───────────────────────────────────────────
router.get('/', requirePermission('read:admin'), Blueprint.listBlueprints);
router.post('/', requirePermission('write:admin'), Blueprint.createBlueprint);
router.post('/generate', requirePermission('write:admin'), Blueprint.generateBlueprint);
router.get('/:id', requirePermission('read:admin'), Blueprint.getBlueprint);
router.delete('/:id', requirePermission('write:admin'), Blueprint.deleteBlueprint);
router.post('/:id/deactivate', requirePermission('write:admin'), Blueprint.deactivateBlueprint);

// ── Cleanup ──────────────────────────────────────────────────
router.get('/cleanup/detached', requirePermission('read:admin'), Blueprint.getDetachedSchemas);
router.delete('/cleanup/detached/:id', requirePermission('write:admin'), Blueprint.purgeDetachedSchema);

// ── Versions ─────────────────────────────────────────────────
router.get('/:id/versions', requirePermission('read:admin'), Blueprint.listVersions);
router.get('/:id/versions/:vid', requirePermission('read:admin'), Blueprint.getVersion);
router.get('/:id/versions/:vid/migration-plan', requirePermission('read:admin'), Blueprint.getMigrationPlan);
router.get('/:id/versions/:vid/activation-plan', requirePermission('read:admin'), Blueprint.getActivationPlan);

router.post('/:id/versions/:vid/activate', requirePermission('write:admin'), Blueprint.activateBlueprint);
router.post('/:id/phases/:phaseId/push', requirePermission('write:admin'), Blueprint.pushPhaseToRuntime);
router.get('/:id/phases/:phaseId/push-plan', requirePermission('read:admin'), Blueprint.getPhasePushPlan);
router.get('/:id/phases/:phaseId/push-history', requirePermission('read:admin'), Blueprint.getPushHistory);
router.get('/:id/push-runs/:runId', requirePermission('read:admin'), Blueprint.getPushRun);
router.get('/:id/assets', requirePermission('read:admin'), Blueprint.getSyncedAssets);

// ── Sections ─────────────────────────────────────────────────
// Section keys contain slashes (e.g. "capabilities/experiences"), so we use
// a wildcard catch-all pattern and extract type + key from the full path.
router.get('/:id/sections', requirePermission('read:admin'), Blueprint.getAllSections);
router.get('/:id/sections/:type/:key', requirePermission('read:admin'), Blueprint.getSection);
router.put('/:id/sections/:type/:key', requirePermission('write:admin'), Blueprint.putSection);
router.delete('/:id/sections/:type/:key', requirePermission('write:admin'), Blueprint.deleteSection);

// ── Import / Export ──────────────────────────────────────────
router.post('/:id/import', requirePermission('write:admin'), Blueprint.importBlueprint);
router.get('/:id/export', requirePermission('read:admin'), Blueprint.exportBlueprint);

export default router;
router.post('/:id/assets/pages/:pageId/generate-design', requirePermission('write:admin'), Blueprint.generatePageDesign);
