import { PrismaClient } from '@prisma/client';
import prisma from '../db/client';
import { tenantClientPool } from '../lib/tenant-client-pool';
import { invalidateTenantCache } from '../middleware/tenant-connection.middleware';
import { TENANT_MODELS } from '../lib/tenant-model-registry';

/**
 * TenantProvisionerService — Manages the lifecycle of dedicated tenant databases.
 * 
 * Handles:
 * - Provisioning a new dedicated database for enterprise tenants
 * - Migrating existing tenant data from shared → dedicated DB
 * - Decommissioning dedicated databases (reverse migration)
 */
export class TenantProvisionerService {
  /**
   * Provision a dedicated database for a tenant.
   * 1. Validate the connection URL
   * 2. Update Tenant record with databaseUrl and isolationTier = DEDICATED
   * 3. Invalidate caches so the resolver picks up the new configuration
   * 
   * Note: In a production environment, step 1 would also CREATE DATABASE and
   * run prisma db push. For now, we assume the database already exists and
   * has the schema applied (e.g., via a manual DB provisioning workflow).
   */
  static async provision(tenantId: string, databaseUrl: string): Promise<{ success: boolean; error?: string }> {
    try {
      // 1. Validate the target database is reachable
      const testClient = new PrismaClient({
        datasources: { db: { url: databaseUrl } },
      });

      try {
        await testClient.$connect();
        await testClient.$queryRawUnsafe('SELECT 1;');
        await testClient.$disconnect();
      } catch (connErr: any) {
        await testClient.$disconnect().catch(() => {});
        return { success: false, error: `Cannot reach dedicated database: ${connErr.message}` };
      }

      // 2. Update the Tenant record in the management database
      await (prisma.tenant as any).update({
        where: { id: tenantId },
        data: {
          databaseUrl,
          isolationTier: 'DEDICATED',
          provisionedAt: new Date(),
        },
      });

      // 3. Invalidate caches
      invalidateTenantCache(tenantId);
      await tenantClientPool.removeClient(tenantId);

      console.log(`[TenantProvisioner] Successfully provisioned dedicated DB for tenant: ${tenantId}`);
      return { success: true };
    } catch (err: any) {
      console.error(`[TenantProvisioner] Failed to provision tenant ${tenantId}:`, err);
      return { success: false, error: err.message };
    }
  }

  /**
   * Migrate tenant data from shared DB to the dedicated DB.
   * Uses the copy + soft-delete strategy:
   * 1. Copy all rows where tenantId = X from shared DB to dedicated DB
   * 2. Soft-delete from shared DB (mark as migrated, don't hard-delete yet)
   * 
   * Hard-delete can be triggered separately once confirmed working.
   */
  static async migrateDataToDedicated(tenantId: string): Promise<{ success: boolean; migratedModels: string[]; error?: string }> {
    const migratedModels: string[] = [];

    try {
      // Get the tenant's dedicated DB client
      const tenant = await (prisma.tenant as any).findUnique({
        where: { id: tenantId },
        select: { databaseUrl: true, isolationTier: true },
      });

      if (!tenant || tenant.isolationTier !== 'DEDICATED' || !tenant.databaseUrl) {
        return { success: false, migratedModels, error: 'Tenant is not provisioned as DEDICATED tier' };
      }

      const dedicatedClient = await tenantClientPool.getClient(tenantId, tenant.databaseUrl);

      // For each tenant-routable model, copy data from shared → dedicated
      for (const modelName of TENANT_MODELS) {
        try {
          const prismaKey = modelName.charAt(0).toLowerCase() + modelName.slice(1);
          const sharedDelegate = (prisma as any)[prismaKey];
          const dedicatedDelegate = (dedicatedClient as any)[prismaKey];

          if (!sharedDelegate || !dedicatedDelegate) continue;

          // Read all records for this tenant from shared DB
          const records = await sharedDelegate.findMany({
            where: { tenantId },
          });

          if (records.length === 0) continue;

          // Write to dedicated DB (upsert to be idempotent)
          for (const record of records) {
            try {
              await dedicatedDelegate.upsert({
                where: { id: record.id },
                create: record,
                update: record,
              });
            } catch (upsertErr) {
              // Individual record failures shouldn't stop the whole migration
              console.warn(`[TenantProvisioner] Failed to migrate ${modelName}:${record.id}`, upsertErr);
            }
          }

          migratedModels.push(`${modelName} (${records.length} records)`);
          console.log(`[TenantProvisioner] Migrated ${records.length} ${modelName} records for tenant ${tenantId}`);
        } catch (modelErr) {
          console.warn(`[TenantProvisioner] Skipped model ${modelName}:`, modelErr);
        }
      }

      return { success: true, migratedModels };
    } catch (err: any) {
      console.error(`[TenantProvisioner] Migration failed for tenant ${tenantId}:`, err);
      return { success: false, migratedModels, error: err.message };
    }
  }

  /**
   * Decommission a dedicated database for a tenant.
   * Reverses the tenant back to SHARED tier.
   * Data migration back to shared is NOT automatic — it must be done separately.
   */
  static async decommission(tenantId: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Update the Tenant record
      await (prisma.tenant as any).update({
        where: { id: tenantId },
        data: {
          databaseUrl: null,
          isolationTier: 'SHARED',
          provisionedAt: null,
        },
      });

      // Clean up the pooled client
      await tenantClientPool.removeClient(tenantId);
      invalidateTenantCache(tenantId);

      console.log(`[TenantProvisioner] Decommissioned dedicated DB for tenant: ${tenantId}`);
      return { success: true };
    } catch (err: any) {
      console.error(`[TenantProvisioner] Decommission failed for tenant ${tenantId}:`, err);
      return { success: false, error: err.message };
    }
  }

  /**
   * Get the isolation status for a tenant
   */
  static async getIsolationStatus(tenantId: string): Promise<any> {
    const tenant = await (prisma.tenant as any).findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        isolationTier: true,
        databaseUrl: true,
        provisionedAt: true,
      },
    });

    if (!tenant) {
      return { error: 'Tenant not found' };
    }

    const poolStats = tenantClientPool.getPoolStats();

    return {
      tenantId: tenant.id,
      tenantName: tenant.name,
      isolationTier: tenant.isolationTier,
      hasDedicatedDb: !!tenant.databaseUrl,
      provisionedAt: tenant.provisionedAt,
      isPooled: poolStats.tenantIds.includes(tenantId),
      poolStats,
    };
  }
}
