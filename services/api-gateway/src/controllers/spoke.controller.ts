import { Request, Response, NextFunction } from 'express';
import prisma from '../db/client';
import { SpokeObject, SpokeEnvelope } from '@appsimple/shared-types';
import { SpokeRepository } from '../repositories/spoke.repository';

const extractApplicationId = (req: Request): string => {
    const src = req.headers['x-app-source'];
    return (Array.isArray(src) ? src[0] : src) as string;
};

export const createSpokeObject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { kind, visibility = 'TENANT', ttlMinutes, platformModel, platformId, envelope } = req.body;
    const applicationId = extractApplicationId(req);
    const tenantId = (req as any).tenantId || null;
    const ownerId = (req as any).user?.id || null;

    if (!kind || !applicationId) {
      return res.status(400).json({ success: false, error: 'Missing kind or X-App-Source header.' });
    }

    let storedEnvelope: SpokeEnvelope;
    if (envelope) {
      if (!envelope._meta || envelope._meta.kind !== kind) {
        return res.status(400).json({ success: false, error: 'Envelope _meta.kind must match requested kind.' });
      }
      storedEnvelope = envelope;
    } else {
      const spoke = SpokeObject.create(kind, 'API');
      storedEnvelope = spoke.serialize();
    }

    const record = await SpokeRepository.create({
      kind,
      applicationId: applicationId as string,
      tenantId,
      ownerId,
      visibility: visibility as any,
      ttlMinutes,
      platformModel,
      platformId,
      envelope: storedEnvelope,
      createdBy: ownerId || 'SYSTEM'
    });

    return res.status(201).json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
};

export const listSpokeObjects = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { kind } = req.query as { kind?: string };
    const applicationId = extractApplicationId(req);
    const tenantId = (req as any).tenantId || null;
    const userId = (req as any).user?.id;

    const userPermissions = (req as any).user?.permissions || [];
    const isPlatformAdmin = applicationId === 'admin-app' && userPermissions.includes('admin:all');

    if (!applicationId) {
      return res.status(400).json({ success: false, error: 'Missing X-App-Source header.' });
    }

    const where: any = {
      lifecycle: { notIn: ['EXPIRED', 'ARCHIVED'] }
    };

    if (!isPlatformAdmin) {
      where.applicationId = applicationId as string;
    }

    if (kind) {
      where.kind = kind;
    }

    if (!isPlatformAdmin) {
      if (tenantId) {
        where.tenantId = tenantId;
      }

      where.OR = [
        { visibility: 'PUBLIC' },
        { visibility: 'TENANT', tenantId },
        { visibility: 'PRIVATE', ownerId: userId }
      ];
    }

    const records = await SpokeRepository.findMany(where, { updatedAt: 'desc' });

    return res.status(200).json({ success: true, data: records });
  } catch (error) {
    next(error);
  }
};

export const getSpokeObject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const applicationId = extractApplicationId(req);
    const tenantId = (req as any).tenantId || null;
    const userId = (req as any).user?.id;

    const record = await SpokeRepository.findById(id);

    if (!record || record.lifecycle === 'EXPIRED') {
      return res.status(404).json({ success: false, error: 'Spoke Object not found.' });
    }

    if (record.applicationId !== applicationId) {
      return res.status(403).json({ success: false, error: 'Application isolation boundary violation.' });
    }

    if (record.visibility === 'PRIVATE' && record.ownerId !== userId) {
      return res.status(403).json({ success: false, error: 'Private Spoke Object boundary violation.' });
    }
    if (record.visibility === 'TENANT' && record.tenantId !== tenantId) {
      return res.status(403).json({ success: false, error: 'Tenant isolation boundary violation.' });
    }

    await SpokeRepository.touch(id);

    return res.status(200).json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
};

export const updateSpokeObject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { path, value } = req.body;
    const applicationId = extractApplicationId(req);
    const tenantId = (req as any).tenantId || null;
    const userId = (req as any).user?.id;

    if (!path) {
      return res.status(400).json({ success: false, error: 'Missing path parameter for deep set.' });
    }

    const record = await SpokeRepository.findById(id);

    if (!record || record.lifecycle === 'EXPIRED') {
      return res.status(404).json({ success: false, error: 'Spoke Object not found.' });
    }

    if (record.applicationId !== applicationId) {
      return res.status(403).json({ success: false, error: 'Application isolation boundary violation.' });
    }

    if (record.visibility === 'PRIVATE' && record.ownerId !== userId) {
      return res.status(403).json({ success: false, error: 'Private Spoke Object boundary violation.' });
    }
    if (record.visibility === 'TENANT' && record.tenantId !== tenantId) {
      return res.status(403).json({ success: false, error: 'Tenant isolation boundary violation.' });
    }

    const spoke = SpokeObject.deserialize(record.envelope as any);
    spoke.set(path, value);

    const updated = await SpokeRepository.updateContent(id, spoke.serialize());

    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

export const extractSpokeObject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const applicationId = extractApplicationId(req);
    const tenantId = (req as any).tenantId || null;
    const userId = (req as any).user?.id;

    const record = await SpokeRepository.findById(id);

    if (!record || record.lifecycle === 'EXPIRED') {
      return res.status(404).json({ success: false, error: 'Spoke Object not found.' });
    }

    if (record.applicationId !== applicationId || (record.visibility === 'TENANT' && record.tenantId !== tenantId)) {
      return res.status(403).json({ success: false, error: 'Boundary violation.' });
    }

    const spoke = SpokeObject.deserialize(record.envelope as any);

    return res.status(200).json({
      success: true,
      data: {
        platform: spoke.extractPlatform(),
        extensions: spoke.extractExtensions(),
        meta: spoke.getMeta()
      }
    });
  } catch (error) {
    next(error);
  }
};

export const archiveSpokeObject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const applicationId = extractApplicationId(req);
    const tenantId = (req as any).tenantId || null;
    const userId = (req as any).user?.id;

    const record = await SpokeRepository.findById(id);

    if (!record) return res.status(404).json({ success: false, error: 'Spoke Object not found.' });
    
    if (record.applicationId !== applicationId || (record.visibility === 'TENANT' && record.tenantId !== tenantId)) {
        return res.status(403).json({ success: false, error: 'Boundary violation.' });
    }
    if (record.visibility === 'PRIVATE' && record.ownerId !== userId) {
        return res.status(403).json({ success: false, error: 'Boundary violation.' });
    }

    await SpokeRepository.archive(id);

    return res.status(200).json({ success: true, message: 'Spoke object archived successfully.' });
  } catch (error) {
    next(error);
  }
};
