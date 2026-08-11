import { z } from 'zod';
import { AiTool } from './tool-registry';
import prisma from '../../db/client';
import { SpokeObject } from '@appsimple/shared-types';
import { SpokeRepository } from '../../repositories/spoke.repository';

export const manageSpokeObject: AiTool = {
    definition: {
        name: 'manage_spoke_object',
        description: `Dynamic DTO Factory: Create, read, and deep-mutate structured Spoke Objects without requiring backend schema migrations.
        Use 'create' to mint a new isolated object structure (e.g. kind: "Invoice").
        Use 'set' to deeply mutate properties via dot-notation.
        Use 'get' to read a property or entire object view.
        Always pass the applicationId context if creating.`,
        parameters: {
            type: "object",
            properties: {
                action: { type: "string", description: "create, hydrate, set, get, extract" },
                id: { type: "string", description: "Required for set, get, extract actions" },
                kind: { type: "string", description: "Required for create/hydrate actions" },
                path: { type: "string", description: "Dot notation path for set/get" },
                value: { description: "Value to set" },
                applicationId: { type: "string" },
                platformModel: { type: "string" },
                platformId: { type: "string" }
            },
            required: ["action"]
        }
    },
    isMutation: true,
    execute: async (params: any, user: { id: string; role?: string }) => {
        try {
            // 1. Resolve User and Tenant Context
            const dbUser = await prisma.user.findUnique({
                where: { id: user.id }
            });
            
            if (!dbUser) {
                return JSON.stringify({ error: 'Caller context could not be resolved in the database' });
            }

            const permissions: string[] = (user as any).permissions || [];
            const hasSystemAdmin = permissions.includes('*') || permissions.includes('admin:all');
            
            // Helper to evaluate Spoke capability constraints dynamically
            const enforceSpokePermission = (mode: 'read' | 'write', kind: string) => {
                if (hasSystemAdmin) return true;
                const specificPerm = `${mode}:spoke:${kind}`;
                if (permissions.includes(specificPerm)) return true;
                return false;
            };

            switch (params.action) {
                case 'create': {
                    if (!params.kind || !params.applicationId) {
                        return JSON.stringify({ error: 'create action requires kind and applicationId' });
                    }
                    if (!enforceSpokePermission('write', params.kind)) {
                        return JSON.stringify({ error: `Forbidden: Missing write:spoke:${params.kind} permission` });
                    }
                    const spoke = SpokeObject.create(params.kind, 'AI_AGENT');
                    const record = await SpokeRepository.create({
                        kind: params.kind,
                        applicationId: params.applicationId,
                        tenantId: dbUser.tenantId,
                        visibility: 'TENANT',
                        createdBy: 'AI_AGENT',
                        envelope: spoke.serialize()
                    });
                    return JSON.stringify({ success: true, id: record.id, kind: params.kind, structure: spoke.view() });
                }

                case 'hydrate': {
                     if (!params.kind || !params.applicationId || !params.platformModel || !params.platformId) {
                        return JSON.stringify({ error: 'hydrate requires kind, applicationId, platformModel, and platformId' });
                    }
                    const modelDelegate = (prisma as any)[params.platformModel.toLowerCase()];
                    if (!modelDelegate) return JSON.stringify({ error: `Platform model ${params.platformModel} not found` });
                    
                    const platformData = await modelDelegate.findUnique({ where: { id: params.platformId } });
                    if (!platformData) return JSON.stringify({ error: `Record ${params.platformId} not found in ${params.platformModel}` });

                    if (!enforceSpokePermission('write', params.kind)) {
                        return JSON.stringify({ error: `Forbidden: Missing write:spoke:${params.kind} permission` });
                    }
                    const spoke = SpokeObject.fromPlatform(params.kind, platformData, 'AI_AGENT');
                    const record = await SpokeRepository.create({
                        kind: params.kind,
                        applicationId: params.applicationId,
                        visibility: 'TENANT',
                        tenantId: dbUser.tenantId,
                        platformModel: params.platformModel,
                        platformId: params.platformId,
                        createdBy: 'AI_AGENT',
                        envelope: spoke.serialize()
                    });
                    return JSON.stringify({ success: true, id: record.id, kind: params.kind, structure: spoke.view() });
                }

                case 'set': {
                    if (!params.id || !params.path || params.value === undefined) {
                        return JSON.stringify({ error: 'set action requires id, path, and value' });
                    }
                    const record = await SpokeRepository.findFirst({ 
                        id: params.id, tenantId: dbUser.tenantId 
                    });
                    if (!record || record.lifecycle === 'EXPIRED') return JSON.stringify({ error: 'Spoke Object not found or expired' });
                    
                    if (!enforceSpokePermission('write', record.kind)) {
                        return JSON.stringify({ error: `Forbidden: Missing write:spoke:${record.kind} permission` });
                    }

                    const spoke = SpokeObject.deserialize(record.envelope as any);
                    
                    // Dynamic validation: fetch the template to act as a structural shield
                    const template = await prisma.spokeTemplate.findFirst({
                        where: { name: record.kind, applicationId: record.applicationId }
                    });

                    // Force the value through the validation bounds before saving
                    spoke.set(params.path, params.value, template ? (template.schema as Record<string, any>) : undefined);

                    await SpokeRepository.updateContent(params.id, spoke.serialize());

                    return JSON.stringify({ success: true, message: `Set ${params.path}`, value: params.value });
                }

                case 'get': {
                    if (!params.id) return JSON.stringify({ error: 'get action requires id' });
                    const record = await SpokeRepository.findFirst({ 
                        id: params.id, tenantId: dbUser.tenantId 
                    });
                    if (!record || record.lifecycle === 'EXPIRED') return JSON.stringify({ error: 'Spoke Object not found' });
                    
                    if (!enforceSpokePermission('read', record.kind)) {
                        return JSON.stringify({ error: `Forbidden: Missing read:spoke:${record.kind} permission` });
                    }
                    
                    const spoke = SpokeObject.deserialize(record.envelope as any);
                    if (params.path) {
                        return JSON.stringify({ path: params.path, value: spoke.get(params.path) });
                    }
                    return JSON.stringify({ id: params.id, kind: record.kind, view: spoke.view(), meta: spoke.getMeta() });
                }

                case 'extract': {
                    if (!params.id) return JSON.stringify({ error: 'extract action requires id' });
                    const record = await SpokeRepository.findFirst({ 
                        id: params.id, tenantId: dbUser.tenantId 
                    });
                    if (!record || record.lifecycle === 'EXPIRED') return JSON.stringify({ error: 'Spoke Object not found' });
                    
                    if (!enforceSpokePermission('read', record.kind)) {
                        return JSON.stringify({ error: `Forbidden: Missing read:spoke:${record.kind} permission` });
                    }
                    
                    const spoke = SpokeObject.deserialize(record.envelope as any);
                    return JSON.stringify({ 
                        platform: spoke.extractPlatform(), 
                        extensions: spoke.extractExtensions() 
                    });
                }

                default:
                    return JSON.stringify({ error: `Unknown action: ${params.action}` });
            }
        } catch (error: any) {
            console.error(`[AI Tool: manage_spoke_object] Error during execution:`, error);
            return JSON.stringify({ error: error.message || 'Internal tool execution error' });
        }
    }
};
