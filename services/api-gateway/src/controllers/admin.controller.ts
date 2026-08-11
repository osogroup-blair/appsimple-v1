import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import prisma from '../db/client';
import { Prisma } from '@prisma/client';
import { getIO, WS_EVENTS } from '../ws/index';
import { SchemaCompilerService, FOUNDATIONAL_MODELS, BUSINESS_MODELS, SYSTEM_MODELS } from '../services/schema.compiler';
import jwt from 'jsonwebtoken';
import { NotificationService } from '../services/notification.service';
import crypto from 'crypto';
import { federationRouter } from '../lib/federated-db';
import { SyncEngineService } from '../services/sync-engine.service';

export const listUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tenantId, applicationId } = req.query;
    const skip = parseInt(req.query.skip as string) || 0;
    const take = parseInt(req.query.take as string) || 50;
    
    const where: Prisma.UserWhereInput = {};
    
    if (tenantId) where.tenantId = tenantId as string;
    if (applicationId) {
      where.applicationRoles = { some: { applicationId: applicationId as string } };
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: Math.min(take, 200), // Hard limit to 200
        select: { 
          id: true, email: true, role: true, isVerified: true, createdAt: true, firstName: true, lastName: true,
          tenant: { select: { id: true, name: true } },
          applicationRoles: { include: { role: true, application: { select: { id: true, name: true } } } }
        }
      }),
      prisma.user.count({ where })
    ]);
    
    return res.status(200).json({ 
      success: true, 
      data: users,
      meta: { total, skip, take }
    });
  } catch (error) { next(error); }
};

const updateRoleSchema = z.object({
  roleId: z.string().uuid("Invalid Role ID format"),
});

export const updateUserRole = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const initiatorId = (req as any).user?.id;
    const { roleId } = updateRoleSchema.parse(req.body);

    const user = await prisma.user.update({
      where: { id },
      data: { roleId },
      include: { role: true },
    });

    const payload = { userId: user.id, email: user.email, initiatorId };
    try { getIO().to('admin').emit(WS_EVENTS.USER_UPDATED, payload); } catch {}
    try { getIO().to(`user:${user.id}`).emit(WS_EVENTS.USER_UPDATED, payload); } catch {}



    return res.status(200).json({ success: true, data: user });
  } catch (error) { next(error); }
};

// ─── CREATE USER ──────────────────────────────────────────────────────────────
const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  roleId: z.string().uuid('Invalid Role ID format'),
  tenantId: z.string().uuid().optional(),
});

export const createUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const initiatorId = (req as any).user?.id;
    const { email, password, roleId, tenantId } = createUserSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ success: false, error: 'A user with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, password: hashedPassword, roleId, ...(tenantId && { tenantId }) },
      include: { role: true, tenant: true },
    });

    const payload = { userId: user.id, email: user.email, initiatorId };
    try { getIO().to('admin').emit(WS_EVENTS.USER_CREATED, payload); } catch {}



    return res.status(201).json({ success: true, data: { id: user.id, email: user.email, role: user.role, createdAt: user.createdAt } });
  } catch (error) { next(error); }
};

export const inviteUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, roleId, tenantId } = z.object({ 
      email: z.string().email(), 
      roleId: z.string(), 
      tenantId: z.string().uuid().optional() 
    }).parse(req.body);
    
    const existing = await prisma.user.findUnique({ where: { email } });
    
    let user;
    if (existing) {
      if (existing.isVerified) {
        return res.status(400).json({ success: false, error: 'User already exists and is fully verified' });
      }
      user = existing;
      if (roleId && user.roleId !== roleId) {
        user = await prisma.user.update({ where: { id: user.id }, data: { roleId } });
      }
    } else {
      const hashedPassword = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
      const inviterId = (req as any).user?.id || 'SYSTEM';
      user = await prisma.user.create({
        data: { 
          email, 
          password: hashedPassword, 
          roleId, 
          isVerified: false, 
          invitedBy: inviterId,
          ...(tenantId && { tenantId }) 
        }
      });
      try { getIO().to('admin').emit(WS_EVENTS.USER_CREATED, { userId: user.id, email: user.email }); } catch {}
    }
    
    const code = crypto.randomInt(100000, 999999).toString();
    await prisma.verificationToken.upsert({
       where: { identifier_type: { identifier: email, type: 'USER_INVITATION' } },
       create: { 
         identifier: email, 
         token: code, 
         type: 'USER_INVITATION', 
         expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) 
       },
       update: {
         token: code,
         expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
       }
    });
    
    await NotificationService.dispatch('AUTH_USER_INVITATION', email, { code, inviterName: 'Administrator', email });
    
    try { getIO().to('admin').emit(WS_EVENTS.USER_CREATED, { userId: user.id, email: user.email }); } catch {}

    return res.status(200).json({ success: true, message: 'Invitation dispatched successfully.' });
  } catch (error) { next(error); }
};

// ─── DELETE USER ──────────────────────────────────────────────────────────────
export const deleteUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const initiatorId = (req as any).user?.id;

    if (id === initiatorId) {
      return res.status(400).json({ success: false, error: 'You cannot delete your own account' });
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    await prisma.user.delete({ where: { id } });

    const payload = { userId: id, email: user.email, initiatorId };
    try { getIO().to('admin').emit(WS_EVENTS.USER_DELETED, payload); } catch {}
    try { getIO().to(`user:${id}`).emit(WS_EVENTS.USER_DELETED, payload); } catch {}



    return res.status(200).json({ success: true, data: { id } });
  } catch (error) { next(error); }
};

export const assignTenantToUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.params.id as string;
    const { tenantId } = req.body;
    
    // Validating tenant actually exists happens intrinsically through Prisma relation failure if non-existent
    const user = await prisma.user.update({
      where: { id: userId },
      data: { tenantId: tenantId || null },
      include: { tenant: true }
    });
    
    return res.status(200).json({ success: true, data: user });
  } catch (error) { next(error); }
};

// ─── IAM APP-ROLE MATRIX ──────────────────────────────────────────────────────
export const assignAppRole = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.params.id as string;
    const { applicationId, roleId } = req.body;
    
    const bindingId = `${userId}_${applicationId}_${roleId}`;
    // Create or update the explicit cross-binding
    const binding = await prisma.userApplicationRole.upsert({
      where: {
        id: bindingId
      },
      update: {},
      create: { id: bindingId, userId, applicationId, roleId, createdAt: new Date() }
    });
    
    // Broadcast invalidation events
    try { getIO().to('admin').emit(WS_EVENTS.USER_UPDATED, { userId }); } catch {}
    
    return res.status(200).json({ success: true, data: binding });
  } catch (error) { next(error); }
};

export const revokeAppRole = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.params.id as string;
    const { applicationId, roleId } = req.params as { applicationId: string; roleId: string };
    
    const bindingId = `${userId}_${applicationId}_${roleId}`;
    await prisma.userApplicationRole.delete({
      where: {
        id: bindingId
      }
    });

    try { getIO().to('admin').emit(WS_EVENTS.USER_UPDATED, { userId }); } catch {}
    
    return res.status(200).json({ success: true, message: 'Revoked.' });
  } catch (error) { next(error); }
};

// --- DYNAMIC DATA EXPLORER (CMS) ---
export const listModels = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawModels = Prisma.dmmf.datamodel.models;
    const applicationId = (req as any).applicationId || (req.headers['x-app-source'] as string);
    
    // Hub Bypass: If no applicationId or it's 'admin-app', return unfiltered native models.
    if (!applicationId || applicationId === 'admin-app') {
      const metadataRecords = await prisma.modelMetadata.findMany();
      const metadataMap = new Map();
      metadataRecords.forEach(meta => metadataMap.set(meta.modelName, meta));

      const publicModels = rawModels
      .filter(m => allowedModelNames.has(m.name))
      .map(model => {
         const bo = blueprintMetadataMap.get(model.name);
         return {
           ...model,
           blueprintName: bo.name,
           taxonomyCategory: bo.is_existing ? 'FOUNDATION' : 'APP',
           metadata: {
             apps: [applicationId],
             isFoundation: !!bo.is_existing,
             tags: [],
             description: bo.description || null,
             ownerTeam: null,
           }
         };
      }) as any[];

    const spokeTemplates = await prisma.spokeTemplate.findMany({ where: { applicationId } });
    for (const template of spokeTemplates) {
      publicModels.push({
        name: template.name,
        blueprintName: template.name,
        taxonomyCategory: 'APP',
        fields: Array.isArray(template.schema) ? template.schema.map((f: any) => ({
          name: f.name,
          type: f.type,
          isRequired: f.required,
          isList: false,
          isId: f.name === 'id' || f.name === 'object_id',
          kind: 'scalar',
          isUnique: false,
          isReadOnly: false,
          hasDefaultValue: false
        })) : [],
        metadata: {
          apps: [applicationId],
          isFoundation: false,
          tags: [],
          description: template.description || null,
          ownerTeam: null,
        }
      });
    }

    return res.status(200).json({ success: true, data: publicModels });
    }

    // Spoke App Logic: Strictly Blueprint-Driven
    const app = await prisma.application.findUnique({
      where: { id: applicationId },
      include: { activeBlueprintVersion: { include: { sections: true } } }
    });

    if (!app || !app.activeBlueprintVersion) {
      return res.status(200).json({ success: true, data: [] });
    }

    const boSection = app.activeBlueprintVersion.sections.find(s => s.sectionKey === 'business_objects');
    if (!boSection || !Array.isArray(boSection.data)) {
      return res.status(200).json({ success: true, data: [] });
    }

    const tenantPrefix = `spk_${(app as any).tenantId || app.id}_`.replace(/-/g, '_');
    const allowedModelNames = new Set<string>();
    const blueprintMetadataMap = new Map();

    for (const bo of boSection.data as any[]) {
       const isFoundationCore = bo.is_existing || FOUNDATIONAL_MODELS.includes(bo.name) || bo.is_dto === false;
       const actualName = bo.platform_model_ref || bo.name;
       const scopedName = isFoundationCore ? actualName : `${tenantPrefix}${actualName}`;
       
       allowedModelNames.add(scopedName);
       blueprintMetadataMap.set(scopedName, bo);
    }

    const publicModels = rawModels
      .filter(m => allowedModelNames.has(m.name))
      .map(model => {
         const bo = blueprintMetadataMap.get(model.name);
         return {
           ...model,
           blueprintName: bo.name,
           taxonomyCategory: bo.is_existing ? 'FOUNDATION' : 'APP',
           metadata: {
             apps: [applicationId],
             isFoundation: !!bo.is_existing,
             tags: [],
             description: bo.description || null,
             ownerTeam: null,
           }
         };
      }) as any[];

    const spokeTemplates = await prisma.spokeTemplate.findMany({ where: { applicationId } });
    for (const template of spokeTemplates) {
      publicModels.push({
        name: template.name,
        blueprintName: template.name,
        taxonomyCategory: 'APP',
        fields: Array.isArray(template.schema) ? template.schema.map((f: any) => ({
          name: f.name,
          type: f.type,
          isRequired: f.required,
          isList: false,
          isId: f.name === 'id' || f.name === 'object_id',
          kind: 'scalar',
          isUnique: false,
          isReadOnly: false,
          hasDefaultValue: false
        })) : [],
        metadata: {
          apps: [applicationId],
          isFoundation: false,
          tags: [],
          description: template.description || null,
          ownerTeam: null,
        }
      });
    }

    return res.status(200).json({ success: true, data: publicModels });
  } catch (error) { next(error); }
};

export const getSchema = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawModels = Prisma.dmmf.datamodel.models;
    const applicationId = (req as any).applicationId || (req.headers['x-app-source'] as string);

    // Hub Bypass
    if (!applicationId || applicationId === 'admin-app') {
      const metadataRecords = await prisma.modelMetadata.findMany();
      const metadataMap = new Map();
      metadataRecords.forEach(meta => metadataMap.set(meta.modelName, meta));

      const publicModels = rawModels.map((model: any) => {
         const meta = metadataMap.get(model.name);
         return {
           ...model,
           blueprintName: model.name,
           taxonomyCategory: FOUNDATIONAL_MODELS.includes(model.name) ? 'FOUNDATION' : BUSINESS_MODELS.includes(model.name) ? 'BUSINESS' : 'APP',
           metadata: meta ? {
             apps: meta.apps,
             isFoundation: meta.isFoundation,
             tags: meta.systemTags,
             description: meta.description,
             ownerTeam: meta.ownerTeam,
           } : null
         };
      });
      return res.status(200).json({ success: true, data: publicModels });
    }

    // Spoke App Logic: Strictly Blueprint-Driven
    const app = await prisma.application.findUnique({
      where: { id: applicationId },
      include: { activeBlueprintVersion: { include: { sections: true } } }
    });

    if (!app || !app.activeBlueprintVersion) {
      return res.status(200).json({ success: true, data: [] });
    }

    const boSection = app.activeBlueprintVersion.sections.find(s => s.sectionKey === 'business_objects');
    if (!boSection || !Array.isArray(boSection.data)) {
      return res.status(200).json({ success: true, data: [] });
    }

    const tenantPrefix = `spk_${(app as any).tenantId || app.id}_`.replace(/-/g, '_');
    const allowedModelNames = new Set<string>();
    const blueprintMetadataMap = new Map();

    for (const bo of boSection.data as any[]) {
       const isFoundationCore = bo.is_existing || FOUNDATIONAL_MODELS.includes(bo.name) || bo.is_dto === false;
       const actualName = bo.platform_model_ref || bo.name;
       const scopedName = isFoundationCore ? actualName : `${tenantPrefix}${actualName}`;
       
       allowedModelNames.add(scopedName);
       blueprintMetadataMap.set(scopedName, bo);
    }

    const publicModels = rawModels
      .filter(m => allowedModelNames.has(m.name))
      .map(model => {
         const bo = blueprintMetadataMap.get(model.name);
         return {
           ...model,
           blueprintName: bo.name,
           taxonomyCategory: bo.is_existing ? 'FOUNDATION' : 'APP',
           metadata: {
             apps: [applicationId],
             isFoundation: !!bo.is_existing,
             tags: [],
             description: bo.description || null,
             ownerTeam: null,
           }
         };
      }) as any[];

    const spokeTemplates = await prisma.spokeTemplate.findMany({ where: { applicationId } });
    for (const template of spokeTemplates) {
      publicModels.push({
        name: template.name,
        blueprintName: template.name,
        taxonomyCategory: 'APP',
        fields: Array.isArray(template.schema) ? template.schema.map((f: any) => ({
          name: f.name,
          type: f.type,
          isRequired: f.required,
          isList: false,
          isId: f.name === 'id' || f.name === 'object_id',
          kind: 'scalar',
          isUnique: false,
          isReadOnly: false,
          hasDefaultValue: false
        })) : [],
        metadata: {
          apps: [applicationId],
          isFoundation: false,
          tags: [],
          description: template.description || null,
          ownerTeam: null,
        }
      });
    }

    return res.status(200).json({ success: true, data: publicModels });
  } catch (error) { next(error); }
};

// GLOBAL RATE LIMITER CACHE (Memory map matching UserId to last executed Timestamp)
const deployCooldowns = new Map<string, number>();

// AST VULNERABILITY MITIGATION: Strict nested validation for schema compilation components
const astFieldValidator = z.object({
  name: z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/, "Field name must be purely alphanumeric").max(100),
  type: z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/, "Type must be purely alphanumeric").max(50),
  relationTarget: z.string().optional().nullable().refine((val) => {
    if (!val) return true;
    return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(val);
  }, "Relation targets must strictly match model name rules"),
  defaultValue: z.string().optional().nullable().refine((val) => {
    if (!val) return true;
    // RCE PROTECTION: Reject semicolons, pipes, ampersands, backticks, dollar signs to prevent command chaining!
    return !/[;\|&\$\`<>]/g.test(val); 
  }, "Default value payload triggers RCE safety constraints. Special execution characters blocked."),
  isPrimary: z.boolean().optional(),
  isUnique: z.boolean().optional(),
  isList: z.boolean().optional(),
  isOptional: z.boolean().optional(),
  isUpdatedAt: z.boolean().optional(),
});

const astModelValidator = z.object({
  name: z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/, "Model name must be purely alphanumeric").max(100),
  description: z.string().optional().nullable(),
  isExisting: z.boolean().optional(),
  apps: z.array(z.string()).optional(),
  fields: z.array(astFieldValidator)
});

const deployPayloadValidator = z.array(astModelValidator);

export const deploySchema = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.id || 'anonymous';
    const now = Date.now();
    const lastDeploy = deployCooldowns.get(userId);

    // RATE LIMITING ENFORCEMENT: Block deployment executions exceeding 1 per 5-minute interval 
    // TEMPORARILY DISABLED FOR TESTING
    /*
    if (lastDeploy && (now - lastDeploy) < (5 * 60 * 1000)) {
      const remainingMinutes = Math.ceil(((lastDeploy + 5 * 60 * 1000) - now) / 60000);
      return res.status(429).json({ 
        success: false, 
        error: `Rate limit exceeded. You must wait ${remainingMinutes} minute(s) before deploying again to protect database architecture resources.` 
      });
    }
    */

    const { draftModels } = req.body;
    
    if (!draftModels || !Array.isArray(draftModels)) {
      return res.status(400).json({ success: false, error: 'Invalid payload: draftModels array is required.' });
    }

    // STRICT ZOD SANITIZATION: Validate payloads against RCE prior to file system touch!
    try {
      deployPayloadValidator.parse(draftModels);
    } catch (zodError: any) {
      console.warn("[SECURITY TRIGGER] Blocked malicious schema injection attempt:", zodError.errors);
      return res.status(400).json({ 
        success: false, 
        error: 'Security Sandbox Error: Payload contains unauthorized syntax or restricted shell injection parameters.',
        details: zodError.errors 
      });
    }

    // Map successful execution timestamp dynamically
    deployCooldowns.set(userId, now);

    const result = await SchemaCompilerService.compileSchema(draftModels);
    
    // Respond successfully before the backend cuts the thread to restart
    return res.status(200).json({ success: true, ...result });
  } catch (error: any) {
    console.error('[AdminController] deploySchema Error:', error);
    return res.status(500).json({ success: false, error: error.message || 'Failed to deploy schema' });
  }
};

const updateMetadataSchema = z.object({
  description: z.string().nullable().optional(),
  ownerTeam: z.string().nullable().optional(),
  systemTags: z.array(z.string()).optional(),
  apps: z.array(z.string()).optional(),
  isFoundation: z.boolean().optional(),
  dataSourceId: z.string().nullable().optional()
});

export const updateModelMetadata = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const modelName = req.params.modelName as string;
    const body = updateMetadataSchema.parse(req.body);
    
    const record = await prisma.modelMetadata.upsert({
      where: { modelName },
      update: body,
      create: { 
        modelName, 
        apps: body.apps || [], 
        description: body.description,
        ownerTeam: body.ownerTeam,
        systemTags: body.systemTags || [],
        isFoundation: body.isFoundation ?? false,
        dataSourceId: body.dataSourceId ?? null
      }
    });

    return res.status(200).json({ success: true, data: record });
  } catch (error) { next(error); }
};

export const simulateToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { roleId } = req.body;
    if (!roleId) return res.status(400).json({ success: false, error: 'roleId is required' });

    const role = await prisma.role.findUnique({
      where: { id: roleId },
      include: { permissions: { include: { permission: true } } }
    });

    if (!role) return res.status(404).json({ success: false, error: 'Role not found' });

    const spoofedUser = {
      id: `simulated-${Date.now()}`,
      email: `simulated.${role.name.toLowerCase().replace(/\s+/g, '')}@sandbox.local`,
      roleId: role.id,
      role: {
        id: role.id,
        name: role.name,
        permissions: role.permissions.map(rp => ({
          permission: { action: rp.permission.action }
        }))
      }
    };

    const token = jwt.sign(
      spoofedUser, 
      process.env.JWT_SECRET || 'supersecretkey_change_in_production_12345', 
      { expiresIn: '1h' }
    );
    
    return res.status(200).json({ success: true, token, persona: spoofedUser });
  } catch (error) { next(error); }
};

/**
 * Build a safe Prisma include object from a comma-separated string.
 * Only allows relation fields that actually exist on the model per DMMF.
 */
function buildSafeInclude(modelName: string, includeParam?: string): Record<string, any> | undefined {
  if (!includeParam) return undefined;
  const dmmfModel = Prisma.dmmf.datamodel.models.find(m => m.name.toLowerCase() === modelName.toLowerCase());
  if (!dmmfModel) return undefined;
  const relationFields = new Set(dmmfModel.fields.filter(f => f.kind === 'object').map(f => f.name));
  const requested = includeParam.split(',').map(s => s.trim()).filter(Boolean);
  const include: Record<string, any> = {};
  for (const rel of requested) {
    // Support nested dot notation: e.g. "contacts,deals.activities"
    const parts = rel.split('.');
    if (parts.length === 1 && relationFields.has(parts[0])) {
      include[parts[0]] = true;
    } else if (parts.length === 2 && relationFields.has(parts[0])) {
      include[parts[0]] = { include: { [parts[1]]: true } };
    }
  }
  return Object.keys(include).length > 0 ? include : undefined;
}

/**
 * Resolves a logical blueprint name (e.g. 'Company') to its physical database table name 
 * (e.g. 'spk_tenant_Company') by inspecting the active blueprint for the given application.
 * If no application context is provided, or the app is the Hub (admin-app), it bypasses resolution.
 */
export async function resolvePhysicalModelName(applicationId: string | undefined, logicalName: string): Promise<string> {
  if (!applicationId || applicationId === 'admin-app') {
    return logicalName;
  }
  
  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    include: { activeBlueprintVersion: { include: { sections: true } } }
  });

  if (!app || !app.activeBlueprintVersion) return logicalName;

  const boSection = app.activeBlueprintVersion.sections.find(s => s.sectionKey === 'business_objects');
  if (!boSection || !Array.isArray(boSection.data)) return logicalName;

  const tenantPrefix = `spk_${(app as any).tenantId || app.id}_`.replace(/-/g, '_');
  
  for (const bo of boSection.data as any[]) {
    if (bo.name === logicalName || bo.platform_model_ref === logicalName) {
      const isFoundationCore = bo.is_existing || SYSTEM_MODELS.includes(bo.name) || bo.is_dto === false;
      const actualName = bo.platform_model_ref || bo.name;
      return isFoundationCore ? actualName : `${tenantPrefix}${actualName}`;
    }
  }

  return logicalName;
}

export const getModelData = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawModelParam = req.params.model as string;
    const applicationId = (req as any).applicationId || (req.headers['x-app-source'] as string);
    const model = await resolvePhysicalModelName(applicationId, rawModelParam);
    const includeParam = req.query.include as string | undefined;
    const searchParam = req.query.search as string | undefined;
    const limitParam = parseInt(req.query.limit as string) || 50;
    const sortBy = req.query.sortBy as string || 'createdAt';
    const sortDir = (req.query.sortDir as string || 'desc') as 'asc' | 'desc';

    if (applicationId) {
      const template = await prisma.spokeTemplate.findFirst({ where: { applicationId, name: rawModelParam } });
      if (template) {
        const queryOptions: any = {
           where: { applicationId, kind: rawModelParam },
           take: Math.min(limitParam, 200),
           orderBy: { createdAt: sortDir }
        };
        const records = await prisma.spokeObjectStore.findMany(queryOptions);
        const data = records.map(r => ({ id: r.id, createdAt: r.createdAt, updatedAt: r.updatedAt, ...(r.envelope as any) }));
        return res.status(200).json({ success: true, data });
      }
    }

    const prismaModel = await federationRouter.getModelDelegate(model, (req as any).tenantDb);
    let data;
    if (model.toLowerCase() === 'page') {
      const appSource = req.headers['x-app-source'] as string;
      if (appSource) {
         data = await (prisma as any).$queryRawUnsafe(`SELECT * FROM "Page" WHERE "applicationId" = $1 LIMIT 50`, appSource);
      } else {
         data = await (prisma as any).$queryRawUnsafe(`SELECT * FROM "Page" LIMIT 50`);
      }
    } else {
      const queryOptions: any = { take: Math.min(limitParam, 200) };
      const include = buildSafeInclude(model, includeParam);
      if (include) queryOptions.include = include;

      if (searchParam) {
        const dmmfModel = Prisma.dmmf.datamodel.models.find(m => m.name.toLowerCase() === model.toLowerCase());
        if (dmmfModel) {
          const stringFields = dmmfModel.fields.filter(f => f.type === 'String' && f.kind === 'scalar').map(f => f.name);
          const searchableFields = stringFields.filter(f => !['id', 'ownerId', 'companyId', 'contactId', 'dealId', 'userId', 'password'].includes(f));
          if (searchableFields.length > 0) {
            queryOptions.where = {
              OR: searchableFields.map(field => ({ [field]: { contains: searchParam, mode: 'insensitive' } }))
            };
          }
        }
      }

      const dmmfModel = Prisma.dmmf.datamodel.models.find(m => m.name.toLowerCase() === model.toLowerCase());
      if (dmmfModel && dmmfModel.fields.some(f => f.name === sortBy)) {
        queryOptions.orderBy = { [sortBy]: sortDir };
      } else if (dmmfModel && sortBy === 'createdAt') {
        if (dmmfModel.fields.some(f => f.name === 'grantedAt')) queryOptions.orderBy = { grantedAt: sortDir };
        else if (dmmfModel.fields.some(f => f.name === 'timestamp')) queryOptions.orderBy = { timestamp: sortDir };
        else if (dmmfModel.fields.some(f => f.name === 'updatedAt')) queryOptions.orderBy = { updatedAt: sortDir };
      }

      if ((req as any).tenantScope) {
        queryOptions.where = { ...(queryOptions.where || {}), ...(req as any).tenantScope(model) };
      }

      data = await prismaModel.findMany(queryOptions);
    }
    
    return res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
};

export const queryModelData = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawModelParam = req.params.model as string;
    const applicationId = (req as any).applicationId || (req.headers['x-app-source'] as string);
    const model = await resolvePhysicalModelName(applicationId, rawModelParam);
    const { operation, where, include: includeBody, orderBy, take, skip } = req.body;

    if (applicationId) {
      const template = await prisma.spokeTemplate.findFirst({ where: { applicationId, name: rawModelParam } });
      if (template) {
        const queryOptions: any = {
           where: { applicationId, kind: rawModelParam },
           take: Math.min(take || 50, 200),
           skip: skip || 0
        };
        if (operation === 'count') {
          const count = await prisma.spokeObjectStore.count({ where: queryOptions.where });
          return res.status(200).json({ success: true, data: count });
        }
        const records = await prisma.spokeObjectStore.findMany(queryOptions);
        const data = records.map(r => ({ id: r.id, createdAt: r.createdAt, updatedAt: r.updatedAt, ...(r.envelope as any) }));
        if (operation === 'findOne' || operation === 'findFirst' || operation === 'findUnique') {
           return res.status(200).json({ success: true, data: data[0] || null });
        }
        return res.status(200).json({ success: true, data });
      }
    }
    
    const prismaModel = await federationRouter.getModelDelegate(model, (req as any).tenantDb);

    let safeInclude: Record<string, any> | undefined;
    if (typeof includeBody === 'string') {
      safeInclude = buildSafeInclude(model, includeBody);
    } else if (typeof includeBody === 'object' && includeBody !== null) {
      const dmmfModel = Prisma.dmmf.datamodel.models.find(m => m.name.toLowerCase() === model.toLowerCase());
      if (dmmfModel) {
        const relationFields = new Set(dmmfModel.fields.filter(f => f.kind === 'object').map(f => f.name));
        safeInclude = {};
        for (const [key, val] of Object.entries(includeBody)) {
          if (relationFields.has(key)) safeInclude[key] = val;
        }
        if (Object.keys(safeInclude).length === 0) safeInclude = undefined;
      }
    }

    const queryOptions: any = { where: { ...where, ...((req as any).tenantScope ? (req as any).tenantScope(model) : {}) } };
    if (safeInclude) queryOptions.include = safeInclude;
    if (orderBy) queryOptions.orderBy = orderBy;
    if (take) queryOptions.take = Math.min(take, 200);
    if (skip) queryOptions.skip = skip;

    let data;
    if (operation === 'findOne' || operation === 'findFirst') {
      data = await prismaModel.findFirst(queryOptions);
    } else if (operation === 'findUnique') {
      data = await prismaModel.findUnique(queryOptions);
    } else if (operation === 'count') {
      data = await prismaModel.count({ where });
    } else {
      data = await prismaModel.findMany(queryOptions);
    }
    
    return res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
};

// ─── INLINE CRUD FOR DATA EXPLORER ───────────────────────────────────────────
export const createModelRecord = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawModelParam = req.params.model as string;
    const applicationId = (req as any).applicationId || (req.headers['x-app-source'] as string);
    const model = await resolvePhysicalModelName(applicationId, rawModelParam);
    const initiatorId = (req as any).user?.id;

    if (applicationId) {
      const template = await prisma.spokeTemplate.findFirst({ where: { applicationId, name: rawModelParam } });
      if (template) {
         const { id: _id, createdAt: _ca, updatedAt: _ua, ...envelopeBody } = req.body;
         const record = await prisma.spokeObjectStore.create({
            data: {
               kind: rawModelParam,
               applicationId,
               tenantId: (req as any).tenantScope ? (req as any).tenantScope(model)?.tenantId : null,
               envelope: envelopeBody,
               createdBy: initiatorId,
               id: _id || undefined
            }
         });
         const data = { id: record.id, createdAt: record.createdAt, updatedAt: record.updatedAt, ...(record.envelope as any) };
         try { getIO().to('admin').emit(WS_EVENTS.DATA_CHANGED, { model, initiatorId }); } catch {}
         return res.status(201).json({ success: true, data });
      }
    }
    
    const prismaModel = await federationRouter.getModelDelegate(model, (req as any).tenantDb);
    const { id: _id, createdAt: _ca, updatedAt: _ua, ...body } = req.body;
    let record;

    if (model.toLowerCase() === 'page') {
      body.id = _id || require('crypto').randomUUID();
      body.createdAt = new Date();
      let appSource = req.headers['x-app-source'] as string;
      if (appSource && appSource.includes(',')) appSource = appSource.split(',')[0].trim();
      
      if (appSource) {
         const activeApp = await prisma.application.findUnique({ where: { id: appSource } });
         if (!activeApp) {
           return res.status(400).json({ error: `Network boundary misconfiguration` });
         }
         body.applicationId = appSource;
      }
    } else if (model.toLowerCase() === 'sitemapnode') {
      body.id = _id || require('crypto').randomUUID();
      body.createdAt = new Date();
      body.orderIndex = body.orderIndex || 0;
    } else if (_id) {
      body.id = _id;
      if (model.toLowerCase() === 'aiagent') {
        body.createdAt = new Date();
      }
    }

    if ((req as any).tenantScope) {
      const scopeObj = (req as any).tenantScope(model);
      if (scopeObj?.tenantId) body.tenantId = scopeObj.tenantId;
      if (scopeObj?.tenantIds && scopeObj.tenantIds.has) {
        body.tenantIds = [scopeObj.tenantIds.has];
      }
      if (scopeObj?.applicationId) body.applicationId = scopeObj.applicationId;
      if (scopeObj?.applicationIds && scopeObj.applicationIds.has) {
        body.applicationIds = [scopeObj.applicationIds.has];
      }
    }

    if (model.toLowerCase() === 'page' && 'viewConfig' in body) {
      const vc = body.viewConfig;
      delete body.viewConfig;
      
      record = await prismaModel.create({ data: body });
      
      if (vc) {
        await (prisma as any).$executeRawUnsafe(`UPDATE "Page" SET "viewConfig" = $1::jsonb WHERE id = $2`, JSON.stringify(vc), record.id);
      }
    } else {
      record = await prismaModel.create({ data: body });
    }

    try { getIO().to('admin').emit(WS_EVENTS.DATA_CHANGED, { model, initiatorId }); } catch {}
    try { await SyncEngineService.dispatch(model, 'CREATE', record); } catch (e) { console.error("Sync Engine Error:", e); }
    return res.status(201).json({ success: true, data: record });
  } catch (error) { next(error); }
};

export const updateModelRecord = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawModelParam = req.params.model as string;
    const id = req.params.id as string;
    const applicationId = (req as any).applicationId || (req.headers['x-app-source'] as string);
    const model = await resolvePhysicalModelName(applicationId, rawModelParam);
    const initiatorId = (req as any).user?.id;

    if (applicationId) {
      const template = await prisma.spokeTemplate.findFirst({ where: { applicationId, name: rawModelParam } });
      if (template) {
         const { id: _id, createdAt: _ca, updatedAt: _ua, ...envelopeBody } = req.body;
         const existing = await prisma.spokeObjectStore.findFirst({ where: { id, applicationId, kind: rawModelParam } });
         if (!existing) return res.status(404).json({ success: false, error: 'Record not found' });
         const newEnvelope = { ...(existing.envelope as any), ...envelopeBody };
         const record = await prisma.spokeObjectStore.update({
            where: { id },
            data: { envelope: newEnvelope }
         });
         const data = { id: record.id, createdAt: record.createdAt, updatedAt: record.updatedAt, ...(record.envelope as any) };
         try { getIO().to('admin').emit(WS_EVENTS.DATA_CHANGED, { model, initiatorId }); } catch {}
         return res.status(200).json({ success: true, data });
      }
    }
    
    const prismaModel = await federationRouter.getModelDelegate(model, (req as any).tenantDb);
    const { id: _id, createdAt: _ca, updatedAt: _ua, ...body } = req.body;
    let record;

    if (model.toLowerCase() === 'page' && 'viewConfig' in body) {
      const vc = body.viewConfig;
      delete body.viewConfig;
      
      record = await prismaModel.update({ where: { id }, data: body });
      
      if (vc) {
        await (prisma as any).$executeRawUnsafe(`UPDATE "Page" SET "viewConfig" = $1::jsonb WHERE id = $2`, JSON.stringify(vc), id);
      } else {
        await (prisma as any).$executeRawUnsafe(`UPDATE "Page" SET "viewConfig" = NULL WHERE id = $1`, id);
      }
    } else {
      const scope = (req as any).tenantScope ? (req as any).tenantScope(model) : {};
      record = await prismaModel.update({ where: { id, ...scope }, data: body });
    }

    try { getIO().to('admin').emit(WS_EVENTS.DATA_CHANGED, { model, initiatorId }); } catch {}
    try { await SyncEngineService.dispatch(model, 'UPDATE', record); } catch (e) { console.error("Sync Engine Error:", e); }
    return res.status(200).json({ success: true, data: record });
  } catch (error) { next(error); }
};

export const deleteModelRecord = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawModelParam = req.params.model as string;
    const id = req.params.id as string;
    const applicationId = (req as any).applicationId || (req.headers['x-app-source'] as string);
    const model = await resolvePhysicalModelName(applicationId, rawModelParam);
    const initiatorId = (req as any).user?.id;

    if (applicationId) {
      const template = await prisma.spokeTemplate.findFirst({ where: { applicationId, name: rawModelParam } });
      if (template) {
         await prisma.spokeObjectStore.delete({ where: { id } });
         try { getIO().to('admin').emit(WS_EVENTS.DATA_CHANGED, { model, initiatorId }); } catch {}
         return res.status(200).json({ success: true, data: { id } });
      }
    }
    
    const prismaModel = await federationRouter.getModelDelegate(model, (req as any).tenantDb);
    const scope = (req as any).tenantScope ? (req as any).tenantScope(model) : {};
    await prismaModel.delete({ where: { id, ...scope } });

    try { getIO().to('admin').emit(WS_EVENTS.DATA_CHANGED, { model, initiatorId }); } catch {}
    try { await SyncEngineService.dispatch(model, 'DELETE', { id }); } catch (e) { console.error("Sync Engine Error:", e); }
    return res.status(200).json({ success: true, data: { id } });
  } catch (error) { next(error); }
};

// ─── SYSTEM SETTINGS ─────────────────────────────────────────────────────────

export const getSettings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = await prisma.systemSetting.findMany({
      orderBy: { key: 'asc' }
    });
    return res.status(200).json({ success: true, data: settings });
  } catch (error) { next(error); }
};

const updateSettingSchema = z.object({
  value: z.string()
});

export const updateSetting = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { key } = req.params as { key: string };
    const { value } = updateSettingSchema.parse(req.body);
    const initiatorId = (req as any).user?.id;

    const setting = await prisma.systemSetting.update({
      where: { key },
      data: { value }
    });

    try { getIO().to('admin').emit(WS_EVENTS.DATA_CHANGED, { model: 'SystemSetting', initiatorId }); } catch {}

    return res.status(200).json({ success: true, data: setting });
  } catch (error) { next(error); }
};
