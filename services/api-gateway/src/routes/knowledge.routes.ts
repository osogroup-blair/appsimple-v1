import { Router } from 'express';
import { getKnowledgeStatus, setKnowledgeConfig, triggerSync, getDocuments, createDocument, deleteDocument, getEmbeddingProvider, setEmbeddingProvider } from '../controllers/knowledge.controller';

const router = Router();

// Secure API routes for Knowledge Base UI capabilities
// In a real implementation these would be protected by requireSuperAdmin or equivalent role checks
router.get('/status', getKnowledgeStatus);
router.post('/config', setKnowledgeConfig);
router.post('/sync/:modelName', triggerSync);

// Document Management
router.get('/documents', getDocuments);
router.post('/documents', createDocument);
router.delete('/documents/:id', deleteDocument);

// Settings
router.get('/embedding-provider', getEmbeddingProvider);
router.post('/embedding-provider', setEmbeddingProvider);

export default router;
