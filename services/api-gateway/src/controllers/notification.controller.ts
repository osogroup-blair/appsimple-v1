import { Request, Response, NextFunction } from 'express';
import prisma from '../db/client';
import { z } from 'zod';
import { NotificationService } from '../services/notification.service';

export const getTemplates = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const applicationId = (req as any).applicationId;
    const where: any = {};
    if (applicationId) {
       where.OR = [
         { applicationId },
         { applicationId: null }
       ];
    }
    const templates = await prisma.notificationTemplate.findMany({
      where,
      orderBy: { updatedAt: 'desc' }
    });
    return res.status(200).json({ success: true, data: templates });
  } catch (error) { next(error); }
};

export const getTemplateById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const template = await prisma.notificationTemplate.findUnique({ where: { id } });
    if (!template) return res.status(404).json({ success: false, error: 'Template not found' });
    return res.status(200).json({ success: true, data: template });
  } catch (error) { next(error); }
};

const templateSchema = z.object({
  name: z.string().min(1),
  channel: z.enum(['EMAIL', 'PUSH', 'SMS']),
  subject: z.string().optional(),
  body: z.string().min(1),
  variables: z.array(z.string()),
  isActive: z.boolean().default(true),
});

export const createTemplate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = templateSchema.parse(req.body);
    
    // Check dupe name
    const existing = await prisma.notificationTemplate.findUnique({ where: { name: payload.name } });
    if (existing) return res.status(409).json({ success: false, error: 'Template name already exists' });

    const applicationId = (req as any).applicationId;
    const template = await prisma.notificationTemplate.create({ 
      data: { ...payload, applicationId: applicationId || null } 
    });
    return res.status(201).json({ success: true, data: template });
  } catch (error) { next(error); }
};

export const updateTemplate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const payload = templateSchema.parse(req.body);

    const template = await prisma.notificationTemplate.update({
      where: { id },
      data: payload
    });
    return res.status(200).json({ success: true, data: template });
  } catch (error: any) { 
    if (error.code === 'P2025') return res.status(404).json({ success: false, error: 'Template not found' });
    next(error); 
  }
};

export const deleteTemplate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    await prisma.notificationTemplate.delete({ where: { id } });
    return res.status(200).json({ success: true, data: { id } });
  } catch (error: any) { 
    if (error.code === 'P2025') return res.status(404).json({ success: false, error: 'Template not found' });
    next(error); 
  }
};

// ─── TELEMETRY & TESTING ──────────────────────────────────────────────────

export const getOutboundLogs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const logs = await prisma.notificationLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200
    });
    return res.status(200).json({ success: true, data: logs });
  } catch (error) { next(error); }
};

export const testNotification = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { templateName, recipient, variables } = req.body;
    
    if (!templateName || !recipient) {
      return res.status(400).json({ success: false, error: 'templateName and recipient are required.' });
    }

    const result = await NotificationService.dispatch(templateName, recipient, variables || {});
    
    if (!result.success) {
      return res.status(500).json(result);
    }
    return res.status(200).json(result);
  } catch (error) { next(error); }
};
