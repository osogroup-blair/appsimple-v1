import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import prisma from '../db/client';
import { tenantClientPool } from '../lib/tenant-client-pool';

// ─── Type Augmentation ────────────────────────────────────────────────────────
declare global {
  namespace Express {
    interface Request {
      tenantDb?: PrismaClient;
      tenantTier?: 'SHARED' | 'DEDICATED';
    }
  }
}

// ─── In-Memory Tenant Lookup Cache ────────────────────────────────────────────
interface TenantCacheEntry {
  isolationTier: 'SHARED' | 'DEDICATED';
  databaseUrl: string | null;
  cachedAt: number;
}

const tenantCache: Map<string, TenantCacheEntry> = new Map();
const CACHE_TTL_MS = 60_000; // 1 minute TTL to avoid per-request DB lookups

/**
 * TenantConnectionResolver Middleware
 * 
 * Sits after tenantEnforcementMiddleware and requireAuth. Checks if the resolved
 * tenant has a dedicated databaseUrl. If so, retrieves a cached PrismaClient for
 * that tenant and attaches it to req.tenantDb.
 * 
 * All downstream code that needs tenant-aware data access uses req.tenantDb
 * instead of the global prisma import for tenant-routable models. If the tenant
 * is SHARED tier, req.tenantDb points to the same global client (+ row-level scoping).
 */
export async function tenantConnectionResolver(req: Request, res: Response, next: NextFunction) {
  try {
    const tenantId = (req as any).tenantId as string | undefined;

    // If no tenantId is set (e.g. admin routes, public routes), default to shared
    if (!tenantId) {
      req.tenantDb = prisma;
      req.tenantTier = 'SHARED';
      return next();
    }

    // Check cache first
    const cached = tenantCache.get(tenantId);
    if (cached && (Date.now() - cached.cachedAt) < CACHE_TTL_MS) {
      if (cached.isolationTier === 'DEDICATED' && cached.databaseUrl) {
        req.tenantDb = await tenantClientPool.getClient(tenantId, cached.databaseUrl);
        req.tenantTier = 'DEDICATED';
      } else {
        req.tenantDb = prisma;
        req.tenantTier = 'SHARED';
      }
      return next();
    }

    // Cache miss — look up tenant in management database
    // Note: isolationTier and databaseUrl are new fields added in the migration.
    // Using any-cast since the generated Prisma types may not reflect these yet.
    const tenant = await (prisma.tenant as any).findUnique({
      where: { id: tenantId },
      select: { isolationTier: true, databaseUrl: true },
    });

    if (!tenant) {
      // Tenant not found — fall back to shared (the enforcement middleware
      // already handles rejection for routes that strictly require a tenant)
      req.tenantDb = prisma;
      req.tenantTier = 'SHARED';
      return next();
    }

    // Cache the lookup result
    tenantCache.set(tenantId, {
      isolationTier: tenant.isolationTier ?? 'SHARED',
      databaseUrl: tenant.databaseUrl ?? null,
      cachedAt: Date.now(),
    });

    // Resolve the client
    if (tenant.isolationTier === 'DEDICATED' && tenant.databaseUrl) {
      req.tenantDb = await tenantClientPool.getClient(tenantId, tenant.databaseUrl);
      req.tenantTier = 'DEDICATED';
    } else {
      req.tenantDb = prisma;
      req.tenantTier = 'SHARED';
    }

    return next();
  } catch (err) {
    console.error('[TenantConnectionResolver] Error resolving tenant database:', err);
    // Safe fallback to shared database to prevent total request failure
    req.tenantDb = prisma;
    req.tenantTier = 'SHARED';
    return next();
  }
}

/**
 * Invalidate the tenant cache for a specific tenant (e.g. after tier change)
 */
export function invalidateTenantCache(tenantId: string): void {
  tenantCache.delete(tenantId);
}

/**
 * Clear entire tenant cache (e.g. on system restart)
 */
export function clearTenantCache(): void {
  tenantCache.clear();
}
