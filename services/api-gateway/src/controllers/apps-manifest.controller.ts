import { Request, Response } from 'express';
import prisma from '../db/client';
import { resolveEntitlements } from '../services/entitlement-engine.service';

export const getAppManifest = async (req: Request, res: Response) => {
  try {
    const appId = req.params.id as string;
    const tenantId = (req as any).tenantId;
    const userId = (req as any).user?.id;

    const manifest = await resolveEntitlements(appId, tenantId, userId);

    res.json({ success: true, data: manifest });
  } catch (error: any) {
    if (error.message?.includes('not found')) {
      return res.status(404).json({ success: false, error: error.message });
    }
    console.error('[Manifest API Error]', error);
    res.status(500).json({ success: false, error: 'Failed to fetch manifest' });
  }
};

export const updateAppModules = async (req: Request, res: Response) => {
  try {
    const appId = req.params.id as string;
    const { enabledModules, moduleConfig } = req.body;

    const dataToUpdate: any = {};
    if (enabledModules !== undefined) {
      dataToUpdate.enabledModules = enabledModules;
    }
    if (moduleConfig !== undefined) {
      dataToUpdate.moduleConfig = moduleConfig;
    }

    const app = await prisma.application.update({
      where: { id: appId },
      data: dataToUpdate,
      select: { id: true, enabledModules: true, moduleConfig: true }
    });

    res.json({ success: true, data: app });
  } catch (error) {
    console.error('[Manifest API Error]', error);
    res.status(500).json({ success: false, error: 'Failed to update modules' });
  }
};
