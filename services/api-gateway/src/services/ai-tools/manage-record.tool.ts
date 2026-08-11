import { z } from 'zod';
import prisma from '../../db/client';
import * as crypto from 'crypto';
import { Prisma } from '@prisma/client';

// ─── Role-Based Model Access Control ─────────────────────────────────────────
const ROLE_MODEL_WHITELIST: Record<string, Set<string> | '*'> = {
  'Super Admin': '*',
  'Admin': '*', // Admins are tenant-scoped but can access all models
  'Customer': new Set([
    'company', 'contact', 'deal', 'activity', 'ticket', 'project'
  ]),
  'Viewer': new Set([
    'company', 'contact', 'deal', 'activity' // read-only enforced separately
  ]),
};

const READ_ONLY_ROLES = new Set(['Viewer']);

function isModelAllowed(role: string, modelName: string): boolean {
  const whitelist = ROLE_MODEL_WHITELIST[role];
  if (!whitelist) return false; // Unknown role -> deny
  if (whitelist === '*') return true;
  return whitelist.has(modelName.toLowerCase());
}

function isWriteAllowed(role: string): boolean {
  return !READ_ONLY_ROLES.has(role);
}

function modelHasField(modelName: string, fieldName: string): boolean {
  const model = Prisma.dmmf.datamodel.models.find(
    (m: any) => m.name.toLowerCase() === modelName.toLowerCase()
  );
  return !!model?.fields.some((f: any) => f.name === fieldName);
}

// ─── Zod Input Schema ────────────────────────────────────────────────────────
export const ManageRecordSchema = z.object({
  action: z.enum(['create', 'read', 'update', 'list', 'delete']),
  model: z.string().min(1, "Model name is required"),
  id: z.string().uuid("Must be a valid UUID").optional(),
  data: z.record(z.string(), z.any()).optional(),
  take: z.number().int().min(1).max(50).optional(),
  where: z.record(z.string(), z.any()).optional()
});

// ─── JSON Schema for LLM Tool Definition ─────────────────────────────────────
export const definition = {
  name: "manage_platform_record",
  description: "Unified tool for CRUD operations on Platform Database Records. Actions supported: 'create', 'read', 'update', 'list', 'delete'. Dangerous fields (e.g. password, role, tenantId) are automatically stripped.",
  parameters: {
    type: "object" as const,
    properties: {
      action: { type: "string", description: "'create', 'read', 'update', 'list', 'delete'" },
      model: { type: "string", description: "The database model name (e.g., 'user', 'company', 'contact', 'deal')" },
      id: { type: "string", description: "The UUID of the record (Required for read, update, delete)" },
      data: { type: "object", description: "Key-value mapping of fields to set/update (Required for create, update)" },
      take: { type: "number", description: "Number of records to return (Required for list, max 50)" },
      where: { type: "object", description: "Optional Prisma-style filter object (For list)" }
    },
    required: ["action", "model"]
  }
};

// ─── Dangerous Field Blocklist ───────────────────────────────────────────────
const BLOCKED_FIELDS = new Set([
  'password', 'roleId', 'role', 'tenantId', 
  'createdAt', 'updatedAt', 'isVerified', 'email'
]);

// ─── Executor (RBAC-hardened) ────────────────────────────────────────────────
export async function execute(rawArgs: unknown, user: { id: string; role?: string; tenantId?: string | null }, socket?: any, sessionId?: string) {
  const parsed = ManageRecordSchema.safeParse(rawArgs);
  if (!parsed.success) {
    return { error: `Validation failed: ${parsed.error.issues.map(i => i.message).join(', ')}` };
  }

  const { action, model, id, data, take, where } = parsed.data;
  const modelName = model.charAt(0).toLowerCase() + model.slice(1);

  // Role-based model access control
  const userRole = user.role || 'Customer';
  if (!isModelAllowed(userRole, modelName)) {
    return { error: `Access denied: role "${userRole}" cannot access model "${modelName}".` };
  }

  if (['create', 'update', 'delete'].includes(action) && !isWriteAllowed(userRole)) {
    return { error: `Access denied: role "${userRole}" has read-only access.` };
  }

  if (!(prisma as any)[modelName]) {
    return { error: `Model "${modelName}" does not exist in the database schema.` };
  }

  switch (action) {
      case 'create': {
          if (!data || Object.keys(data).length === 0) return { error: "Create requires 'data' object." };
          
          const sanitizedData: Record<string, any> = {};
          for (const [key, value] of Object.entries(data)) {
            if (!BLOCKED_FIELDS.has(key)) sanitizedData[key] = value;
          }
          if (Object.keys(sanitizedData).length === 0) return { error: "All requested fields are protected." };
          if (!sanitizedData.id) sanitizedData.id = crypto.randomUUID();
          
          if (modelHasField(modelName, 'tenantId') && user.tenantId) {
            sanitizedData.tenantId = user.tenantId;
          }

          try {
            const created = await (prisma as any)[modelName].create({ data: sanitizedData });
            return { success: true, message: `Created record ${sanitizedData.id}`, data: created };
          } catch (err: any) { return { error: err.message }; }
      }

      case 'update': {
          if (!id) return { error: "Update requires 'id'." };
          if (!data || Object.keys(data).length === 0) return { error: "Update requires 'data' object." };

          const sanitizedData: Record<string, any> = {};
          for (const [key, value] of Object.entries(data)) {
            // we block 'id' overwrite as well
            if (!BLOCKED_FIELDS.has(key) && key !== 'id') sanitizedData[key] = value;
          }
          if (Object.keys(sanitizedData).length === 0) return { error: "All requested fields are protected." };

          try {
            // First verify it exists and belongs to the user
            const existing = await (prisma as any)[modelName].findUnique({ where: { id } });
            if (!existing) return { error: `No record found with id ${id}` };
            if (modelHasField(modelName, 'tenantId') && user.tenantId && existing.tenantId !== user.tenantId) {
              return { error: `No record found with id ${id}` }; // Do not leak existence
            }

            const updated = await (prisma as any)[modelName].update({ where: { id }, data: sanitizedData });
            return { success: true, message: `Updated record ${id}`, data: updated };
          } catch (err: any) { return { error: err.message }; }
      }

      case 'read': {
          if (!id) return { error: "Read requires 'id'." };
          try {
            const record = await (prisma as any)[modelName].findUnique({ where: { id } });
            if (!record) return { error: `No record found with id ${id}` };
            
            // Tenant isolation check
            if (modelHasField(modelName, 'tenantId') && user.tenantId && record.tenantId !== user.tenantId) {
              return { error: `No record found with id ${id}` }; // Don't leak existence
            }
            
            return { success: true, data: record };
          } catch (err: any) { return { error: err.message }; }
      }

      case 'list': {
          try {
            const effectiveWhere = { ...(where || {}) };
            // Super Admin can skip tenantId check if they want across-tenant query, but 
            // the requirements state Admin -> Full Access for Tenant. Since Super Admin doesn't have a specific tenant,
            // we will apply tenant isolation if user.tenantId is defined for all roles.
            if (modelHasField(modelName, 'tenantId') && user.tenantId) {
              effectiveWhere.tenantId = user.tenantId;
            }

            const records = await (prisma as any)[modelName].findMany({ 
              take: take || 10, 
              where: Object.keys(effectiveWhere).length > 0 ? effectiveWhere : undefined 
            });
            return { success: true, count: records.length, data: records };
          } catch (err: any) { return { error: err.message }; }
      }

      case 'delete': {
          if (!id) return { error: "Delete requires 'id'." };
          try {
              // First verify it exists and belongs to the user
              const existing = await (prisma as any)[modelName].findUnique({ where: { id } });
              if (!existing) return { error: `No record found with id ${id}` };
              if (modelHasField(modelName, 'tenantId') && user.tenantId && existing.tenantId !== user.tenantId) {
                return { error: `No record found with id ${id}` }; // Do not leak existence
              }

              const deleted = await (prisma as any)[modelName].delete({ where: { id } });
              return { success: true, message: `Deleted record ${id}` };
          } catch (err: any) { return { error: err.message }; }
      }

      default:
          return { error: `Unsupported action: ${action}` };
  }
}
