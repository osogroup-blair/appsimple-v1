import { Router } from 'express';
import { parseSchema } from '../controllers/schema.controller';
import { requireAuth, requirePermission } from '../middleware/auth';

const router = Router();

// Only admins can read the backend schema representation
// For Phase 1 we use a generic permission, but could restrict further
router.get('/', requireAuth, requirePermission('read:logs'), parseSchema); // Reusing read:logs for MVP simplicity unless a specific permission is seeded.

export default router;
