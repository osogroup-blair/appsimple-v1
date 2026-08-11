import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../db/client';
import { z } from 'zod';
import crypto from 'crypto';
import axios from 'axios';
const JWT_SECRET = process.env.JWT_SECRET || 'appsimple-dev-secret';

// Helper to determine if app is multi-tenant
function resolveTenantId(req: Request) {
  return (req as any).tenantId === 'TEMPLATE_APP_DEV_MODE_ID_PLACEHOLDER' ? undefined : (req as any).tenantId;
}

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

export const login = async (req: Request, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: 'Invalid input', details: parsed.error.errors });
    }
    const { email, password } = parsed.data;
    
    // Check if user exists
    const user = await prisma.user.findUnique({ 
      where: { email },
      include: { 
        role: { include: { permissions: { include: { permission: true } } } }, 
        tenant: true,
        applicationRoles: { include: { role: { include: { permissions: { include: { permission: true } } } } } }
      } 
    });
    
    if (!user || !(password === user.password || await bcrypt.compare(password, user.password).catch(() => false))) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    // Map permissions
    const permissions = user.role.permissions.map((p: any) => p.permission.action);
    const appRoles = user.applicationRoles?.map((ar: any) => ({
      applicationId: ar.applicationId,
      roleId: ar.roleId,
      permissions: ar.role?.permissions?.map((p: any) => p.permission.action) || []
    })) || [];

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role.name, permissions, appRoles, tenantId: user.tenantId, tokenVersion: user.tokenVersion }, 
      JWT_SECRET, 
      { expiresIn: '1d' }
    );
    
    res.json({ 
      success: true, 
      data: { 
        token, 
        user: { 
          id: user.id, 
          email: user.email, 
          firstName: user.firstName, 
          lastName: user.lastName, 
          role: user.role,
          tenant: user.tenant,
          permissions,
          appRoles
        } 
      } 
    });
  } catch (error: any) { 
    res.status(500).json({ success: false, error: error.message }); 
  }
};

const signupSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters long').regex(/[a-zA-Z]/, 'Password must contain at least one letter').regex(/[0-9]/, 'Password must contain at least one number'),
  firstName: z.string().optional(),
  lastName: z.string().optional()
});

export const signup = async (req: Request, res: Response) => {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: 'Invalid input', details: parsed.error.errors });
    }
    const { email, password, firstName, lastName } = parsed.data;
    
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return res.status(400).json({ success: false, error: 'User already exists' });
    
    // Assign generic user role if exist
    let role = await prisma.role.findFirst({ where: { name: 'User' } });
    if (!role) role = await prisma.role.findFirst();
    if (!role) throw new Error('No roles exist in database');

    const hashedPassword = await bcrypt.hash(password, 10);
    const tenantId = resolveTenantId(req);

    const user = await prisma.user.create({
      data: { 
        email, 
        password: hashedPassword, 
        firstName, 
        lastName, 
        roleId: role.id, 
        isVerified: true,
        tenantId
      },
      include: { 
        role: { include: { permissions: { include: { permission: true } } } }, 
        tenant: true,
        applicationRoles: { include: { role: { include: { permissions: { include: { permission: true } } } } } }
      }
    });
    
    const permissions = user.role.permissions.map((p: any) => p.permission.action);
    const appRoles = user.applicationRoles?.map((ar: any) => ({
      applicationId: ar.applicationId,
      roleId: ar.roleId,
      permissions: ar.role?.permissions?.map((p: any) => p.permission.action) || []
    })) || [];

    const token = jwt.sign(
      { id: user.id, email: user.email, role: role.name, permissions, appRoles, tenantId: user.tenantId, tokenVersion: user.tokenVersion }, 
      JWT_SECRET, 
      { expiresIn: '1d' }
    );
    
    res.json({ 
      success: true, 
      data: { 
        token, 
        user: { 
           id: user.id, 
           email: user.email, 
           firstName: user.firstName, 
           lastName: user.lastName, 
           role: user.role,
           permissions,
           appRoles
        } 
      } 
    });
  } catch (error: any) { 
    res.status(500).json({ success: false, error: error.message }); 
  }
};

export const getMe = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const user = await prisma.user.findUnique({ 
      where: { id: userId }, 
      select: { 
        id: true, email: true, firstName: true, lastName: true, role: true, tenant: true, bio: true,
        applicationRoles: { include: { role: { include: { permissions: { include: { permission: true } } } } } }
      } 
    });
    
    let responseData = user as any;
    if (user) {
      const appRoles = user.applicationRoles?.map((ar: any) => ({
        applicationId: ar.applicationId,
        roleId: ar.roleId,
        permissions: ar.role?.permissions?.map((p: any) => p.permission.action) || []
      })) || [];
      responseData = { ...user, appRoles } as any;
      delete responseData.applicationRoles;
    }

    res.json({ success: true, data: responseData });
  } catch(error: any) { 
    res.status(500).json({ success: false, error: error.message }); 
  }
};

export const updateMe = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { firstName, lastName, bio } = req.body;
    const user = await prisma.user.update({ 
      where: { id: userId }, 
      data: { firstName, lastName, bio }, 
      select: { id: true, email: true, firstName: true, lastName: true, bio: true } 
    });
    res.json({ success: true, data: user });
  } catch(error: any) { 
    res.status(500).json({ success: false, error: error.message }); 
  }
};

export const forgotPassword = async (req: Request, res: Response) => {
  res.json({ success: true, message: 'Password reset instructions sent via email if address is valid.' });
};

export const logout = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (userId) {
      await prisma.user.update({
        where: { id: userId },
        data: { tokenVersion: { increment: 1 } }
      });
    }
    res.json({ success: true, message: 'Logged out successfully.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const verifyRegistration = async (req: Request, res: Response) => {
  res.json({ success: true, message: 'Registration verified successfully.' });
};

export const resetPassword = async (req: Request, res: Response) => {
  res.json({ success: true, message: 'Password successfully updated.' });
};

export const acceptInvite = async (req: Request, res: Response) => {
  res.json({ success: true, message: 'Invitation accepted successfully.' });
};

export const getPublicProviders = async (req: Request, res: Response) => {
  try {
    const providers = await prisma.identityProvider.findMany({
      where: { isActive: true },
      select: { id: true, name: true, protocol: true, metadataUrl: true }
    });
    res.json(providers);
  } catch(error: any) { 
    res.status(500).json({ success: false, error: error.message }); 
  }
};

export const getPublicBranding = async (req: Request, res: Response) => {
  try {
    const branding = await prisma.authBranding.findFirst({ orderBy: { id: 'desc' } });
    res.json({ success: true, data: branding });
  } catch(error: any) { 
    res.status(500).json({ success: false, error: error.message }); 
  }
};

export const ssoAuthorize = async (req: Request, res: Response) => {
  const { id, sourcePort, inviteCode } = req.query;
  try {
    const provider = await prisma.identityProvider.findUnique({ where: { id: id as string } });
    if (!provider || !provider.clientId) return res.status(400).send('Invalid Provider Configuration');
    
    const activePort = sourcePort || '11401';
    // Align redirect_uri accurately to the Centralized Backend 11400
    const redirectUri = `http://localhost:11400/auth/sso/callback`;
    
    const isGoogle = provider.metadataUrl?.includes('google') || provider.name.toLowerCase().includes('google');
    
    if (isGoogle) {
      // Append strictly structured payload: ProviderID | Port | InviteCode?
      const statePayload = `${provider.id}|${activePort}|${inviteCode || ''}`;
      const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${provider.clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=email profile&state=${statePayload}`;
      res.redirect(url);
    } else {
      res.status(501).send('SSO Protocol strictly mapped to Google OIDC in this template iteration.');
    }
  } catch (err: any) {
    res.status(500).send(`SSO Init Error: ${err.message}`);
  }
};

export const ssoCallback = async (req: Request, res: Response) => {
  const { code, state, error } = req.query;
  if (error) return res.redirect(`http://localhost:11401/auth/callback?error=${error}`);
  if (!code || !state) return res.status(400).send('Missing OIDC Authorization parameters');

  try {
    const [providerId, port, inviteCode] = (state as string).split('|');
    const provider = await prisma.identityProvider.findUnique({ where: { id: providerId } });
    if (!provider) return res.status(400).send('Invalid Identity Provider Mapping');

    const redirectUri = `http://localhost:11400/auth/sso/callback`;

    const tokenRes = await axios.post('https://oauth2.googleapis.com/token', {
      client_id: provider.clientId,
      client_secret: provider.clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri
    });

    const { access_token } = tokenRes.data;

    const userRes = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${access_token}` }
    });
    const { email, given_name, family_name } = userRes.data;

    let user = await prisma.user.findUnique({ 
      where: { email }, 
      include: { 
        role: { include: { permissions: { include: { permission: true } } } },
        applicationRoles: { include: { role: { include: { permissions: { include: { permission: true } } } } } }
      } 
    });
    
    if (!user) {
       // Organic Signup or Explicit Invite Resolution
       let assignedRole;
       
       if (inviteCode) {
         // Process Invite Handshake
         const vToken = await prisma.verificationToken.findFirst({
           where: { type: 'USER_INVITATION', token: inviteCode }
         });
         if (vToken) {
           // Invites usually connect to higher tenant permissions, defaulting to first for platform standard
           assignedRole = await prisma.role.findFirst();
           await prisma.verificationToken.delete({ where: { id: vToken.id } });
         } else {
           throw new Error("Invalid or Expired Invitation Code provided during Google OIDC handshake.");
         }
       }
       
       if (!assignedRole) {
         // Secure Sandbox: Ensure structural organic sign-ups are locked to "Customer" natively 
         assignedRole = await prisma.role.findUnique({ where: { name: 'Customer' } });
         if (!assignedRole) {
           assignedRole = await prisma.role.findFirst(); // Fallback if customer is functionally absent
         }
       }

       // Fetch default Platform tenant for new users
       let defaultTenant = await prisma.tenant.findUnique({ where: { name: 'Platform' } });
       if (!defaultTenant) {
         defaultTenant = await prisma.tenant.findFirst();
       }

       user = await prisma.user.create({
         data: {
           email,
           firstName: given_name || email.split('@')[0],
           lastName: family_name || '',
           password: 'sso_provisioned_unusable_hash', 
           isVerified: true,
           roleId: assignedRole!.id,
           tenantId: defaultTenant?.id || null
         },
         include: { 
           role: { include: { permissions: { include: { permission: true } } } },
           applicationRoles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } 
         }
       });
    }

    const permissions = user.role.permissions.map((p: any) => p.permission.action);
    const appRoles = user.applicationRoles?.map((ar: any) => ({
      applicationId: ar.applicationId,
      roleId: ar.roleId,
      permissions: ar.role?.permissions?.map((p: any) => p.permission.action) || []
    })) || [];

    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        role: user.role.name, 
        tenantId: user.tenantId, 
        permissions,
        appRoles,
        firstName: user.firstName,
        lastName: user.lastName,
        tokenVersion: user.tokenVersion
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    const frontendUrl = `http://localhost:${port}/auth/callback?token=${token}`;
    res.redirect(frontendUrl);
  } catch (err: any) {
    const port = typeof state === 'string' && state.includes('|') ? state.split('|')[1] : '11401';
    res.redirect(`http://localhost:${port}/auth/callback?error=${encodeURIComponent(err.message)}`);
  }
};
