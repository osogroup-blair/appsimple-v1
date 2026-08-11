import { Request, Response } from 'express';
import prisma from '../db/client';

// Helper to extract application ID
const getAppId = (req: Request): string | undefined => {
    const src = req.headers['x-app-source'];
    if (!src) return undefined;
    if (Array.isArray(src)) return src[0];
    return src;
};

export const listTemplates = async (req: Request, res: Response) => {
    try {
        const tenantId = (req as any).tenantId as string | undefined;
        const appId = getAppId(req);
        
        if (!appId) return res.status(400).json({ error: 'Missing x-app-source header' });
        
        const templates = await prisma.spokeTemplate.findMany({
            where: { tenantId, applicationId: appId },
            orderBy: { createdAt: 'desc' }
        });
        
        return res.json({ success: true, data: templates });
    } catch (e: any) {
        console.error('[SpokeTemplateController] Error listing templates', e);
        return res.status(500).json({ success: false, error: e.message });
    }
};

export const createTemplate = async (req: Request, res: Response) => {
    try {
        const tenantId = (req as any).tenantId as string | undefined;
        const appId = getAppId(req);
        const user = (req as any).user;
        
        if (!appId) return res.status(400).json({ error: 'Missing x-app-source header' });
        
        const { name, description, schema } = req.body;
        if (!name || !schema) return res.status(400).json({ error: 'Missing required fields (name, schema)' });
        
        const template = await prisma.spokeTemplate.create({
            data: {
                name,
                description,
                schema,
                tenantId,
                applicationId: appId,
                createdBy: user?.id || 'SYSTEM'
            }
        });
        
        return res.status(201).json({ success: true, data: template });
    } catch (e: any) {
        console.error('[SpokeTemplateController] Error creating template', e);
        // Prisma unique constraint violation code is P2002
        if (e.code === 'P2002') {
            return res.status(409).json({ success: false, error: `Template with name '${req.body.name}' already exists for this tenant.` });
        }
        return res.status(500).json({ success: false, error: e.message });
    }
};

export const updateTemplate = async (req: Request, res: Response) => {
    try {
        const tenantId = (req as any).tenantId as string | undefined;
        const id = req.params.id as string;
        const { description, schema } = req.body;
        
        const existing = await prisma.spokeTemplate.findUnique({ where: { id } });
        if (!existing || existing.tenantId !== tenantId) {
            return res.status(404).json({ error: 'Template not found' });
        }
        
        const updated = await prisma.spokeTemplate.update({
            where: { id },
            data: { 
                ...(description !== undefined && { description }),
                ...(schema !== undefined && { schema })
            }
        });
        
        return res.json({ success: true, data: updated });
    } catch (e: any) {
        console.error('[SpokeTemplateController] Error updating template', e);
        return res.status(500).json({ success: false, error: e.message });
    }
};

export const deleteTemplate = async (req: Request, res: Response) => {
    try {
        const tenantId = ((req as any).tenantId as string) || null;
        const id = req.params.id as string;
        
        const existing = await prisma.spokeTemplate.findUnique({ where: { id } });
        if (!existing) {
            return res.status(404).json({ error: 'Template not found' });
        }
        
        // If a tenant is authenticated, they can only delete their own templates.
        if (tenantId && existing.tenantId !== tenantId) {
            return res.status(404).json({ error: 'Template not found' });
        }
        
        // Also ensure they are deleting a template belonging to the app they are connecting from
        const appId = getAppId(req);
        if (appId && existing.applicationId !== appId) {
             return res.status(404).json({ error: 'Template not found' });
        }
        
        await prisma.spokeTemplate.delete({ where: { id } });
        return res.json({ success: true });
    } catch (e: any) {
        console.error('[SpokeTemplateController] Error deleting template', e);
        return res.status(500).json({ success: false, error: e.message });
    }
};
