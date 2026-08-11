import { Request, Response } from 'express';
import prisma from '../db/client';
import { Prisma } from '@prisma/client';
import { AppDataModel, AppDataModelField } from '@appsimple/shared-types';

const EXPOSED_SYSTEM_MODELS = [
    'Application',
    'Tenant',
    'User',
    'Company',
    'Contact',
    'Deal',
    'Activity',
    'Page',
    'AiAgent',
    'AiTool',
    'AiProviderConfig',
    'SpokeObjectStore',
    'SpokeTemplate'
];

const HIDDEN_FIELDS = ['password', 'passwordHash', 'token', 'secret', 'key'];

const mapPrismaType = (type: string, kind: string): AppDataModelField['type'] => {
    if (kind === 'object') return 'relation';
    switch (type) {
        case 'Int':
        case 'Float':
        case 'Decimal': return 'number';
        case 'Boolean': return 'boolean';
        case 'DateTime': return 'datetime';
        case 'Json': return 'json';
        default: return 'string';
    }
};

const getAppId = (req: Request) => {
    const src = req.headers['x-app-source'];
    if (!src) return undefined;
    return Array.isArray(src) ? src[0] : src;
};

export const fetchAppDataModels = async (tenantId?: string, appId?: string): Promise<AppDataModel[]> => {
    const models: AppDataModel[] = [];

    // 1. Introspect Prisma Core Models
    const dmmfModels = Prisma.dmmf.datamodel.models;
    for (const model of dmmfModels) {
        if (EXPOSED_SYSTEM_MODELS.includes(model.name)) {
            
            const fields: AppDataModelField[] = model.fields
                .filter(f => !HIDDEN_FIELDS.includes(f.name))
                .map(f => ({
                    key: f.name,
                    type: mapPrismaType(f.type as string, f.kind),
                    isRequired: f.isRequired,
                    isRelation: f.kind === 'object',
                    defaultValue: f.default
                }));

            models.push({
                name: model.name,
                type: 'CORE',
                description: `Core System Entity: ${model.name}`,
                fields
            });
        }
    }

    // 2. Introspect Spoke Templates (Custom Models)
    if (tenantId) {
        const whereClause: any = { tenantId };
        if (appId) whereClause.applicationId = appId;
        
        const templates = await prisma.spokeTemplate.findMany({
            where: whereClause
        });

        for (const t of templates) {
            const schemaObj = t.schema as Record<string, any> || {};
            const fields: AppDataModelField[] = Object.entries(schemaObj).map(([key, def]) => ({
                key,
                type: def.type === 'string' || def.type === 'number' || def.type === 'boolean' ? def.type : 'string',
                isRequired: false,
                defaultValue: def.default,
                isExtension: true
            }));

            const existingCoreModel = models.find(m => m.name === t.name);
            if (existingCoreModel) {
                existingCoreModel.type = 'HYBRID';
                existingCoreModel.description = `${existingCoreModel.description} (Extended with ${fields.length} Custom Fields)`;
                
                const existingKeys = new Set(existingCoreModel.fields.map(f => f.key));
                for (const f of fields) {
                   if (!existingKeys.has(f.key)) {
                       existingCoreModel.fields.push(f);
                   }
                }
            } else {
                models.push({
                    name: t.name,
                    type: 'SPOKE',
                    description: t.description || `Custom Spoke Template: ${t.name}`,
                    fields
                });
            }
        }
    }

    return models;
};

export const getAppModels = async (req: Request, res: Response) => {
    try {
        const tenantId = (req as any).tenantId;
        const appId = getAppId(req);
        
        if (!appId) {
            return res.status(400).json({ error: 'Missing x-app-source header' });
        }

        const models = await fetchAppDataModels(tenantId, appId);
        return res.status(200).json({ success: true, data: models });

    } catch (e: any) {
        console.error('[DataModelController] Error fetching models:', e);
        return res.status(500).json({ success: false, error: e.message });
    }
};

/**
 * Returns ALL Prisma DMMF model names so the UI can show which ones
 * are available for activation into the Data Objects catalog.
 */
export const getAvailableModels = async (_req: Request, res: Response) => {
    try {
        const dmmfModels = Prisma.dmmf.datamodel.models;
        const allNames = dmmfModels.map(m => m.name);
        return res.status(200).json({ success: true, data: allNames });
    } catch (e: any) {
        console.error('[DataModelController] Error fetching available models:', e);
        return res.status(500).json({ success: false, error: e.message });
    }
};
