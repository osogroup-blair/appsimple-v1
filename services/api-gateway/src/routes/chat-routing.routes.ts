import { Router } from 'express';
import {
  resolveAgent,
  listPageAgentRoutes,
  createPageAgentRoute,
  updatePageAgentRoute,
  deletePageAgentRoute
} from '../controllers/chat-routing.controller';

const router = Router();

// Agent resolution (used by frontend ChatContextProvider)
router.get('/resolve-agent', resolveAgent);

// PageAgentRoute CRUD (admin management)
router.get('/page-agent-routes', listPageAgentRoutes);
router.post('/page-agent-routes', createPageAgentRoute);
router.put('/page-agent-routes/:id', updatePageAgentRoute);
router.delete('/page-agent-routes/:id', deletePageAgentRoute);

export default router;
