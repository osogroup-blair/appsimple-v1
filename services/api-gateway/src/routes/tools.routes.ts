import { Router } from 'express';
import { toolsController } from '../controllers/tools.controller';

const router = Router();

router.get('/', toolsController.listTools);
router.post('/', toolsController.createTool);
router.get('/:id', toolsController.getTool);
router.put('/:id', toolsController.updateTool);
router.delete('/:id', toolsController.deleteTool);
router.post('/:id/test', toolsController.testTool);
router.get('/grants/:agentId', toolsController.getAgentGrants);
router.post('/grants/:agentId', toolsController.setAgentGrants);

export default router;
