import { Request, Response } from 'express';
import prisma from '../../db/client';

export const getApplications = async (req: Request, res: Response) => {
  try {
    const applications = await prisma.application.findMany();
    res.json({ applications });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const toggleApplicationModule = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const moduleId = req.params.moduleId as string;
    const { enabled } = req.body;

    const application = await prisma.application.findUnique({ where: { id } });
    if (!application) return res.status(404).json({ error: 'Application not found' });

    if (application.appType === 'PLATFORM') {
      return res.status(403).json({ error: 'Cannot modify modules on a platform application. All modules are permanently enabled.' });
    }

    const currentModules: Record<string, any> = application.enabledModules 
      ? JSON.parse(JSON.stringify(application.enabledModules)) 
      : {};
    
    // Update or create the module flag
    if (!currentModules[moduleId]) {
      currentModules[moduleId] = { enabled: false, pages: [] };
    }
    currentModules[moduleId].enabled = enabled;

    const updated = await prisma.application.update({
      where: { id },
      data: { enabledModules: currentModules }
    });

    res.json({ application: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateApplication = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { enabledModules } = req.body;

    const app = await prisma.application.findUnique({ where: { id } });
    if (!app) return res.status(404).json({ error: 'Application not found' });

    if (app.appType === 'PLATFORM') {
      return res.status(403).json({ error: 'Cannot modify modules on a platform application. All modules are permanently enabled.' });
    }

    const application = await prisma.application.update({
      where: { id },
      data: { enabledModules }
    });

    res.json({ application });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const toggleApplicationPage = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const moduleId = req.params.moduleId as string;
    const pageId = req.params.pageId as string;
    const { enabled } = req.body;

    const application = await prisma.application.findUnique({ where: { id } });
    if (!application) return res.status(404).json({ error: 'Application not found' });

    if (application.appType === 'PLATFORM') {
      return res.status(403).json({ error: 'Cannot modify modules on a platform application. All modules are permanently enabled.' });
    }

    const currentModules: Record<string, any> = application.enabledModules 
      ? JSON.parse(JSON.stringify(application.enabledModules)) 
      : {};
    
    if (!currentModules[moduleId]) {
      currentModules[moduleId] = { enabled: false, pages: {} };
    }

    // Default pages object if missing
    if (!currentModules[moduleId].pages || Array.isArray(currentModules[moduleId].pages)) {
       currentModules[moduleId].pages = {};
    }

    currentModules[moduleId].pages[pageId] = enabled;

    const updated = await prisma.application.update({
      where: { id },
      data: { enabledModules: currentModules }
    });

    res.json({ application: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
