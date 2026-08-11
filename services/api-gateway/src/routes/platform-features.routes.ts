import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import {
  listFlags,
  getFlag,
  createFlag,
  updateFlag,
  deleteFlag,
  evaluateFlagEndpoint,
  listPlans,
  getPlan,
  createPlan,
  updatePlan,
  deletePlan,
  setEntitlements,
  listSubscriptions,
  createSubscription,
  updateSubscription
} from '../controllers/platform-features.controller';
import {
  createCheckout,
  createPortal,
  handleWebhook,
  getBillingSummary,
  cancelSubscription,
  resumeSubscription,
} from '../controllers/billing.controller';
import {
  listPageAccessRules,
  addPageAccessRule,
  setPageAccessRules,
  deletePageAccessRule,
  resolveUserPageAccess,
} from '../controllers/page-access.controller';

const router = Router();

// Feature Flags CRUD (admin-only)
router.get('/flags', requireAuth, listFlags);
router.post('/flags', requireAuth, createFlag);
router.get('/flags/:id', requireAuth, getFlag);
router.patch('/flags/:id', requireAuth, updateFlag);
router.delete('/flags/:id', requireAuth, deleteFlag);

// Flag evaluation (authenticated — used by spoke manifest resolution)
router.post('/flags/evaluate', requireAuth, evaluateFlagEndpoint);

// Plans CRUD (admin-only)
router.get('/plans', requireAuth, listPlans);
router.post('/plans', requireAuth, createPlan);
router.get('/plans/:id', requireAuth, getPlan);
router.patch('/plans/:id', requireAuth, updatePlan);
router.delete('/plans/:id', requireAuth, deletePlan);

// Entitlements management (admin-only)
router.put('/plans/:id/entitlements', requireAuth, setEntitlements);

// Subscriptions (admin-only)
router.get('/subscriptions', requireAuth, listSubscriptions);
router.post('/subscriptions', requireAuth, createSubscription);
router.patch('/subscriptions/:tenantId', requireAuth, updateSubscription);

// Billing — Checkout & Portal (admin-only)
router.get('/billing/summary', requireAuth, getBillingSummary);
router.post('/billing/checkout', requireAuth, createCheckout);
router.post('/billing/portal', requireAuth, createPortal);
router.post('/billing/cancel', requireAuth, cancelSubscription);
router.post('/billing/resume', requireAuth, resumeSubscription);

// Billing — Webhooks (NO auth — called directly by payment providers)
router.post('/billing/webhook/:provider', handleWebhook);

// Page Access RBAC (admin-only for management, auth for resolve)
router.get('/access/rules', requireAuth, listPageAccessRules);
router.post('/access/rules', requireAuth, addPageAccessRule);
router.put('/access/roles/:roleId/rules', requireAuth, setPageAccessRules);
router.delete('/access/rules/:id', requireAuth, deletePageAccessRule);
router.get('/access/resolve', requireAuth, resolveUserPageAccess);

export default router;
