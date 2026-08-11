import { Request, Response } from 'express';
import prisma from '../../db/client';
import { TenantProvisionerService } from '../../services/tenant-provisioner.service';

export const getTenants = async (req: Request, res: Response) => {
  try {
    console.log("PRISMA KEYS (TENANTS CONTROLLER):", Object.keys(prisma).filter(k=>!k.startsWith('_')));
    const tenants = await prisma.tenant.findMany({
      include: {
        defaultRole: true,
        subscriptions: {
          include: {
            application: true
          }
        }
      }
    });
    res.json({ tenants });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateTenant = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { defaultRoleId, description, name, stripeCustomerId } = req.body;
    
    const tenant = await prisma.tenant.update({
      where: { id },
      data: {
        defaultRoleId,
        description,
        name,
        stripeCustomerId
      },
      include: {
        defaultRole: true
      }
    });
    
    res.json({ tenant });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const createTenant = async (req: Request, res: Response) => {
  try {
    const { name, description, domainWhitelist } = req.body as { name: string, description?: string, domainWhitelist?: string[] };
    
    const configuredWhitelist = domainWhitelist || [`http://localhost:1500`, `https://${name.toLowerCase().replace(/\s+/g, '-')}.myapp.com`];

    const tenant = await prisma.tenant.create({
      data: {
        name,
        description,
        domainWhitelist: configuredWhitelist
      }
    });
    
    res.status(201).json({ tenant });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteTenant = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    await prisma.tenant.delete({ where: { id } });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const toggleTenantSubscription = async (req: Request, res: Response) => {
  try {
    const tenantId = req.params.id as string;
    const { applicationId, action } = req.body;
    
    if (action === 'CONNECT') {
      await prisma.tenantSubscription.upsert({
        where: { tenantId_applicationId: { tenantId, applicationId } },
        update: { status: 'ACTIVE' },
        create: { tenantId, applicationId, status: 'ACTIVE' }
      });
    } else if (action === 'DISCONNECT') {
      await prisma.tenantSubscription.deleteMany({
        where: { tenantId, applicationId }
      });
    }
    
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const bulkAssignAppAccess = async (req: Request, res: Response) => {
  try {
    const tenantId = req.params.id as string;
    const { userIds, applicationId, roleId } = req.body;
    
    if (!Array.isArray(userIds) || !applicationId || !roleId) {
      return res.status(400).json({ error: "userIds array, applicationId, and roleId are required." });
    }

    const verifiedUsers = await prisma.user.findMany({
      where: { id: { in: userIds }, tenantId: tenantId },
      select: { id: true }
    });

    const validUserIds = verifiedUsers.map(u => u.id);

    const operations = validUserIds.map(userId => 
      prisma.userApplicationRole.upsert({
        where: { userId_applicationId_roleId: { userId, applicationId, roleId } },
        update: {},
        create: { userId, applicationId, roleId }
      })
    );

    await prisma.$transaction(operations);

    res.json({ success: true, processed: validUserIds.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// ─── Phase 6: Tenant Isolation Provisioning Endpoints ────────────────────────

export const provisionDedicatedDb = async (req: Request, res: Response) => {
  try {
    const tenantId = req.params.id as string;
    const { databaseUrl } = req.body;

    if (!databaseUrl) {
      return res.status(400).json({ success: false, error: 'databaseUrl is required' });
    }

    const result = await TenantProvisionerService.provision(tenantId, databaseUrl);
    
    if (!result.success) {
      return res.status(400).json(result);
    }

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const decommissionDedicatedDb = async (req: Request, res: Response) => {
  try {
    const tenantId = req.params.id as string;
    const result = await TenantProvisionerService.decommission(tenantId);

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getIsolationStatus = async (req: Request, res: Response) => {
  try {
    const tenantId = req.params.id as string;
    const status = await TenantProvisionerService.getIsolationStatus(tenantId);

    if (status.error) {
      return res.status(404).json(status);
    }

    res.json(status);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const migrateDataToDedicated = async (req: Request, res: Response) => {
  try {
    const tenantId = req.params.id as string;
    const result = await TenantProvisionerService.migrateDataToDedicated(tenantId);

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};
