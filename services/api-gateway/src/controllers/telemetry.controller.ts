import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { telemetryService } from '../services/telemetry.service';
import prisma from '../db/client';
import { getIO, WS_EVENTS } from '../ws/index';
import { clearRulesCache } from '../middleware/activityLogger';

const logSchema = z.object({
  severity: z.enum(['INFO', 'WARN', 'ERROR', 'FATAL']).optional().default('INFO'),
  source: z.string().min(1),
  message: z.string().min(1),
  metadata: z.any().optional(),
});

export const ingestLog = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = logSchema.parse(req.body);
    const userId = (req as any).user?.id; // Optional if logged in

    const result = await telemetryService.ingest(payload, userId);

    return res.status(201).json({ success: true, data: result });
  } catch (error) { next(error); }
};

export const listLogs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const logs = await telemetryService.list(100);
    return res.status(200).json({ success: true, data: logs });
  } catch (error) { next(error); }
};

const ruleSchema = z.object({
  sourceApp: z.string().default('ALL'),
  routeGroup: z.string(),
  method: z.string(),
  pathPattern: z.string(),
  entity: z.string(),
  action: z.string(),
  enabled: z.boolean().optional()
});

export const listRules = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rules = await (prisma as any).loggingRule.findMany({ orderBy: { routeGroup: 'asc' } });
    return res.status(200).json({ success: true, data: rules });
  } catch (error) { next(error); }
};

export const createRule = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = ruleSchema.parse(req.body);
    const rule = await (prisma as any).loggingRule.create({ data: payload });
    getIO().to('admin').emit(WS_EVENTS.RULES_UPDATED, { action: 'CREATED', rule });
    clearRulesCache();
    return res.status(201).json({ success: true, data: rule });
  } catch (error) { next(error); }
};

export const updateRule = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id;
    const payload = ruleSchema.partial().parse(req.body);
    const rule = await (prisma as any).loggingRule.update({ where: { id }, data: payload });
    getIO().to('admin').emit(WS_EVENTS.RULES_UPDATED, { action: 'UPDATED', rule });
    clearRulesCache();
    return res.status(200).json({ success: true, data: rule });
  } catch (error) { next(error); }
};

export const deleteRule = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id;
    await (prisma as any).loggingRule.delete({ where: { id } });
    getIO().to('admin').emit(WS_EVENTS.RULES_UPDATED, { action: 'DELETED', id });
    clearRulesCache();
    return res.status(200).json({ success: true, data: { id } });
  } catch (error) { next(error); }
};

export const getSettings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = await (prisma as any).systemSetting.findMany({ orderBy: { key: 'asc' } });
    return res.status(200).json({ success: true, data: settings });
  } catch (error) { next(error); }
};

export const updateSetting = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const key = req.params.key;
    const value = req.body.value;
    const setting = await (prisma as any).systemSetting.update({ where: { key }, data: { value } });
    getIO().to('admin').emit(WS_EVENTS.RULES_UPDATED, { action: 'SETTING_UPDATED', setting });
    clearRulesCache(); // Re-trigger cache build so the logger picks up the new mode
    return res.status(200).json({ success: true, data: setting });
  } catch (error) { next(error); }
};
