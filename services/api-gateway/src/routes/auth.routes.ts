import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { login, logout, signup, getMe, updateMe, forgotPassword, verifyRegistration, resetPassword, acceptInvite, getPublicProviders, getPublicBranding, ssoAuthorize, ssoCallback } from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Rate limiters for sensitive endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // limit each IP to 20 requests per windowMs
  message: { success: false, error: 'Too many authentication attempts from this IP, please try again after 15 minutes' }
});

// Public routes
router.get('/sso/providers', getPublicProviders);
router.get('/sso/authorize', ssoAuthorize);
router.get('/sso/callback', ssoCallback);
router.get('/branding', getPublicBranding);

router.post('/login', authLimiter, login);
router.post('/signup', authLimiter, signup);
router.post('/verify-registration', verifyRegistration);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password', authLimiter, resetPassword);
router.post('/accept-invite', acceptInvite);

// Protected routes (require valid JWT)
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, getMe);
router.patch('/me', requireAuth, updateMe);

export default router;
