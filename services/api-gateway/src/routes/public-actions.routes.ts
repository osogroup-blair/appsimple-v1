import { Router, Request, Response } from 'express';
import { SpokeRepository } from '../repositories/spoke.repository';
import { SpokeObject } from '@appsimple/shared-types';
import prisma from '../db/client';
import { resolvePhysicalModelName } from '../controllers/admin.controller';

const router = Router();

// POST /api/public/spoke/actions/:actionName
// POST /api/public/spoke/pages/:pageId/actions/:actionName
router.post(['/actions/:actionName', '/pages/:pageId/actions/:actionName'], async (req: Request, res: Response) => {
  try {
    const { actionName, pageId } = req.params;
    const { payload } = req.body;

    // A lightweight execution path.
    // For now, any action that starts with "create_" or "submit_" just
    // saves the payload into the SpokeObjectStore using the remainder as the schema kind.
    // e.g. "submit_ContactUs" -> kind "ContactUs"
    // e.g. "create_Lead" -> kind "Lead"
    
    let kind = 'GenericAction';
    if (actionName.startsWith('submit_')) {
      kind = actionName.replace('submit_', '');
    } else if (actionName.startsWith('create_')) {
      kind = actionName.replace('create_', '');
    } else {
      kind = actionName;
    }

    const applicationId = (req.headers['x-app-source'] as string) || 'admin-app';
    const physicalModelName = await resolvePhysicalModelName(applicationId, kind);

    const modelNameMap: Record<string, any> = {};
    Object.keys(prisma).forEach(k => {
       if (!k.startsWith('_') && !k.startsWith('$')) {
           modelNameMap[k.toLowerCase()] = k;
       }
    });

    const targetModel = modelNameMap[physicalModelName.toLowerCase()];
    
    if (targetModel && (prisma as any)[targetModel]) {
        // Materialized dedicated schema!
        const record = await (prisma as any)[targetModel].create({
            data: {
                id: require('crypto').randomUUID(),
                ...payload,
                tenant_id: (req.headers['x-tenant-id'] as string) || 'GLOBAL',
                applicationId: (req.headers['x-app-source'] as string) || 'admin-app',
                tenantId: (req.headers['x-tenant-id'] as string) || 'GLOBAL',
                created_at: new Date(),
                updated_at: new Date(),
                comment: '',
            }
        });
        console.log(`[PublicAction] Executed ${actionName}, inserted directly into materialized table: ${targetModel}`);
        return res.status(201).json({ success: true, recordId: record.id, action: actionName });
    }

    // Fallback to polymorphic SpokeObjectStore
    const spoke = SpokeObject.create(kind, 'API');
    
    if (payload && typeof payload === 'object') {
        Object.keys(payload).forEach(key => {
            spoke.set(`platform.${key}`, payload[key]);
        });
    }

    const createdRecord = await SpokeRepository.create({
        kind: kind,
        applicationId: (req.headers['x-app-source'] as string) || 'admin-app',
        tenantId: (req.headers['x-tenant-id'] as string) || null,
        ownerId: null,
        visibility: 'TENANT',
        envelope: spoke.serialize(),
        createdBy: 'PUBLIC_ACTION'
    });

    console.log(`[PublicAction] Executed ${actionName}, mirrored payload to SpokeObjectStore as kind: ${kind}`);

    res.status(201).json({ success: true, recordId: createdRecord.id, action: actionName });
  } catch (error: any) {
    console.error('Public action execution error:', error);
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
});

export default router;
