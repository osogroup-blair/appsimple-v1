import { Router } from 'express';
import { registerApp, getPlatformFoundations } from '../controllers/system.controller';

const router = Router();

router.post('/apps', registerApp);
router.get('/foundations', getPlatformFoundations);

export default router;
