import prisma from '../db/client';
import { SpokeObject, SpokeEnvelope } from '@appsimple/shared-types';

export interface CreateSpokeParams {
  kind: string;
  applicationId: string;
  tenantId?: string | null;
  ownerId?: string | null;
  visibility: 'PRIVATE' | 'TENANT' | 'PUBLIC';
  ttlMinutes?: number | null;
  platformModel?: string | null;
  platformId?: string | null;
  envelope: SpokeEnvelope;
  createdBy?: string;
}

export class SpokeRepository {
  /**
   * Creates a new SpokeObjectStore record.
   */
  static async create(params: CreateSpokeParams) {
    let platformId = params.platformId;

    // Split-brain synchronization: Reverse sync platform data back to core SQL table
    if (params.platformModel && params.envelope && params.envelope._platform) {
      const modelName = params.platformModel.toLowerCase();
      // Ensure model name maps perfectly to Prisma delegate property
      const safeModelName = modelName === 'systemsetting' ? 'systemSetting' : 
                            modelName === 'notificationtemplate' ? 'notificationTemplate' : modelName;

      const delegate = (prisma as any)[safeModelName];
      if (delegate && Object.keys(params.envelope._platform).length > 0) {
        if (platformId) {
           await delegate.update({
              where: { id: platformId },
              data: params.envelope._platform
           });
        }
      }
    }

    return prisma.spokeObjectStore.create({
      data: {
        kind: params.kind,
        applicationId: params.applicationId,
        tenantId: params.tenantId || null,
        ownerId: params.ownerId || null,
        visibility: params.visibility,
        ttlMinutes: params.ttlMinutes,
        platformModel: params.platformModel,
        platformId: platformId,
        envelope: params.envelope as any,
        createdBy: params.createdBy || 'SYSTEM',
        lastAccessedAt: new Date(),
      }
    });
  }

  /**
   * Finds a unique SpokeObjectStore record by ID.
   */
  static async findById(id: string) {
    return prisma.spokeObjectStore.findUnique({
      where: { id }
    });
  }

  /**
   * Finds a single SpokeObjectStore record matching the query criteria.
   */
  static async findFirst(where: any) {
    return prisma.spokeObjectStore.findFirst({
      where
    });
  }

  /**
   * Finds multiple SpokeObjectStore records matching the query criteria.
   */
  static async findMany(where: any, orderBy?: any) {
    return prisma.spokeObjectStore.findMany({
      where,
      orderBy
    });
  }

  /**
   * Updates an existing SpokeObjectStore record's envelope and metadata.
   */
  static async updateContent(id: string, envelope: SpokeEnvelope) {
    const existing = await prisma.spokeObjectStore.findUnique({ where: { id } });
    if (!existing) throw new Error('SpokeObject not found');

    // Split-brain synchronization: Reverse sync platform data back to core SQL table
    if (existing.platformModel && existing.platformId && envelope._platform) {
      const modelName = existing.platformModel.toLowerCase();
      const safeModelName = modelName === 'systemsetting' ? 'systemSetting' : 
                            modelName === 'notificationtemplate' ? 'notificationTemplate' : modelName;

      const delegate = (prisma as any)[safeModelName];
      if (delegate && Object.keys(envelope._platform).length > 0) {
        await delegate.update({
          where: { id: existing.platformId },
          data: envelope._platform
        });
      }
    }

    return prisma.spokeObjectStore.update({
      where: { id },
      data: {
        envelope: envelope as any,
        lastAccessedAt: new Date()
      }
    });
  }

  /**
   * Touches the lastAccessedAt timestamp for activity tracking.
   */
  static async touch(id: string) {
    return prisma.spokeObjectStore.update({
      where: { id },
      data: { lastAccessedAt: new Date() },
      select: { id: true }
    });
  }

  /**
   * Marks a SpokeObjectStore record as ARCHIVED.
   */
  static async archive(id: string) {
    return prisma.spokeObjectStore.update({
      where: { id },
      data: { lifecycle: 'ARCHIVED' }
    });
  }
}
