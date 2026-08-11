import { Request, Response, Router } from 'express';
import prisma from '../db/client';
const router = Router();

// ==========================================
// IDENTITY PROVIDERS (IdP)
// ==========================================

router.get('/providers', async (req, res) => {
  try {
    const providers = await (prisma as any).identityProvider.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json(providers);
  } catch (error) {
    console.error('[Auth API] Failed to fetch providers:', error);
    res.status(500).json({ error: 'Failed to fetch Identity Providers' });
  }
});

router.post('/providers', async (req, res) => {
  try {
    const { name, protocol, clientId, clientSecret, metadataUrl } = req.body;
    const provider = await (prisma as any).identityProvider.create({
      data: {
        name,
        protocol,
        clientId,
        clientSecret,
        metadataUrl
      }
    });
    res.json(provider);
  } catch (error) {
    console.error('[Auth API] Failed to create provider:', error);
    res.status(500).json({ error: 'Failed to create Identity Provider' });
  }
});

router.delete('/providers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await (prisma as any).identityProvider.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    console.error('[Auth API] Failed to delete provider:', error);
    res.status(500).json({ error: 'Failed to delete Identity Provider' });
  }
});

// ==========================================
// BRANDING STUDIO
// ==========================================

router.get('/branding', async (req, res) => {
  try {
    let branding = await (prisma as any).authBranding.findFirst({
        where: { tenantId: null }
    });
    
    // Seed default if null
    if (!branding) {
       branding = await (prisma as any).authBranding.create({
           data: {
               primaryColor: '#4F46E5',
               logoUrl: '/logo.svg',
               customDomain: 'auth.platform.io'
           }
       });
    }
    
    res.json(branding);
  } catch (error) {
    console.error('[Auth API] Failed to fetch branding:', error);
    res.status(500).json({ error: 'Failed to fetch Branding configuration' });
  }
});

router.put('/branding', async (req, res) => {
  try {
    const { id, primaryColor, logoUrl, customDomain, termsOfServiceUrl, privacyPolicyUrl } = req.body;
    
    const branding = await (prisma as any).authBranding.update({
      where: { id },
      data: { primaryColor, logoUrl, customDomain, termsOfServiceUrl, privacyPolicyUrl }
    });
    res.json(branding);
  } catch (error) {
    console.error('[Auth API] Failed to update branding:', error);
    res.status(500).json({ error: 'Failed to update Branding configuration' });
  }
});

// ==========================================
// SECURITY & MFA POLICY
// ==========================================

router.get('/security', async (req, res) => {
  try {
    let policy = await (prisma as any).securityPolicy.findFirst({
        where: { tenantId: null }
    });
    
    if (!policy) {
       policy = await (prisma as any).securityPolicy.create({
           data: {
               mfaEnforced: false,
               allowedFactors: ['TOTP'],
               jwtExpirationMins: 15,
               absoluteTimeoutDays: 7,
               passwordMinLength: 12,
               passwordRequireSpecial: true,
               passwordRequireNumber: true,
               passwordRequireUpper: true
           }
       });
    }
    
    res.json(policy);
  } catch (error) {
    console.error('[Auth API] Failed to fetch security policy:', error);
    res.status(500).json({ error: 'Failed to fetch Security configuration' });
  }
});

router.put('/security', async (req, res) => {
  try {
    const { id, mfaEnforced, allowedFactors, jwtExpirationMins, absoluteTimeoutDays, passwordMinLength, passwordRequireSpecial, passwordRequireNumber, passwordRequireUpper } = req.body;
    
    const policy = await (prisma as any).securityPolicy.update({
      where: { id },
      data: {
        mfaEnforced,
        allowedFactors,
        jwtExpirationMins: Number(jwtExpirationMins),
        absoluteTimeoutDays: Number(absoluteTimeoutDays),
        passwordMinLength: Number(passwordMinLength),
        passwordRequireSpecial,
        passwordRequireNumber,
        passwordRequireUpper
      }
    });
    res.json(policy);
  } catch (error) {
    console.error('[Auth API] Failed to update security policy:', error);
    res.status(500).json({ error: 'Failed to update Security configuration' });
  }
});

export const authSettingsRouter = router;
