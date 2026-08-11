import { Request, Response, NextFunction } from 'express';
import prisma from '../db/client';
import { Prisma } from '@prisma/client';
import { syncModelBatch } from '../services/knowledge.service';
import { z } from 'zod';

// We store enabled models in SystemSetting under key 'RAG_ENABLED_MODELS'
export const getKnowledgeStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // 1. Get enabled models
    const setting = await prisma.systemSetting.findUnique({ where: { key: 'RAG_ENABLED_MODELS' } });
    const enabledModels: string[] = setting && setting.value ? JSON.parse(setting.value) : [];

    // 2. Get vector counts per model
    // Assuming KnowledgeEmbedding table exists and works
    let counts: any[] = [];
    try {
       counts = await prisma.$queryRawUnsafe(`
         SELECT "sourceModel", COUNT(*) as count
         FROM "KnowledgeEmbedding"
         GROUP BY "sourceModel"
       `);
    } catch (e) {
       console.warn("KnowledgeEmbedding table not ready or empty", e);
    }

    const chunksPerModel = counts.reduce((acc, curr) => {
       acc[curr.sourceModel] = Number(curr.count);
       return acc;
    }, {} as Record<string, number>);

    // 3. Get all available models for the explorer
    const rawModels = Prisma.dmmf.datamodel.models.map(m => m.name);

    // Attach relational record counts
    const modelsData = await Promise.all(rawModels.map(async (modelName) => {
        let recordCount = 0;
        try {
            // Prisma client dynamic property access
            recordCount = await (prisma as any)[modelName.charAt(0).toLowerCase() + modelName.slice(1)]?.count() || 0;
        } catch(e) {}

        return {
            name: modelName,
            isEnabled: enabledModels.includes(modelName),
            recordCount,
            chunkCount: chunksPerModel[modelName] || 0
        };
    }));

    // Ignore systemic internal tables that shouldn't be indexed
    const excluded = ['KnowledgeEmbedding', 'SystemSetting', 'VerificationToken', 'ApiConnector', 'AiAgent'];
    const filtered = modelsData.filter(m => !excluded.includes(m.name));

    return res.status(200).json({ success: true, data: filtered });
  } catch (error) { next(error); }
};

export const setKnowledgeConfig = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { modelName, isEnabled } = z.object({
        modelName: z.string(),
        isEnabled: z.boolean()
    }).parse(req.body);

    const setting = await prisma.systemSetting.findUnique({ where: { key: 'RAG_ENABLED_MODELS' } });
    let enabledModels: string[] = setting && setting.value ? JSON.parse(setting.value) : [];

    if (isEnabled && !enabledModels.includes(modelName)) {
        enabledModels.push(modelName);
    } else if (!isEnabled) {
        enabledModels = enabledModels.filter(m => m !== modelName);
    }

    await prisma.systemSetting.upsert({
        where: { key: 'RAG_ENABLED_MODELS' },
        create: { key: 'RAG_ENABLED_MODELS', value: JSON.stringify(enabledModels) },
        update: { value: JSON.stringify(enabledModels) }
    });

    return res.status(200).json({ success: true, enabledModels });
  } catch (error) { next(error); }
};

export const triggerSync = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { modelName } = req.params;
    
    // Background execution (do not await)
    syncModelBatch(modelName as string).catch(e => console.error("Background sync failed:", e));

    return res.status(200).json({ success: true, message: `Sync started for ${modelName}` });
  } catch (error) { next(error); }
};

import { ingestDocument } from '../services/knowledge.service';

export const getDocuments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const docs = await (prisma as any).knowledgeDocument.findMany({
      orderBy: { createdAt: 'desc' }
    });
    return res.status(200).json({ success: true, data: docs });
  } catch (error) { next(error); }
};

export const createDocument = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      title: z.string(),
      sourceType: z.enum(['UPLOAD', 'MARKDOWN', 'CODEBASE']),
      content: z.string().optional(),
      filePath: z.string().optional()
    });
    const { title, sourceType, content, filePath } = schema.parse(req.body);

    const doc = await (prisma as any).knowledgeDocument.create({
      data: { title, sourceType, content, filePath }
    });

    // Trigger async ingestion
    ingestDocument(doc.id).catch(e => console.error("Doc ingestion failed:", e));

    return res.status(201).json({ success: true, data: doc });
  } catch (error) { next(error); }
};

export const deleteDocument = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    // We must cast prisma or use raw if KnowledgeDocument isn't fully typed yet
    await prisma.$executeRawUnsafe(
      `DELETE FROM "KnowledgeEmbedding" WHERE "sourceModel" = $1 AND "sourceId" = $2`,
      'KnowledgeDocument', id
    );
    await (prisma as any).knowledgeDocument.delete({ where: { id } });
    return res.status(200).json({ success: true, message: "Document deleted" });
  } catch (error) { next(error); }
};

export const getEmbeddingProvider = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const provider = await prisma.aiProviderConfig.findFirst({
      where: { isEmbeddingProvider: true }
    });
    return res.status(200).json({ success: true, provider: provider?.provider || null });
  } catch (error) { next(error); }
};

export const setEmbeddingProvider = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { provider } = req.body;
    
    // Reset all to false
    await prisma.aiProviderConfig.updateMany({
      data: { isEmbeddingProvider: false }
    });

    if (provider) {
      // Set the selected one to true
      await prisma.aiProviderConfig.update({
        where: { provider },
        data: { isEmbeddingProvider: true }
      });
    }

    return res.status(200).json({ success: true });
  } catch (error) { next(error); }
};
