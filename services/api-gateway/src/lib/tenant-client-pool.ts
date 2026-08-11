import { PrismaClient } from '@prisma/client';

/**
 * TenantClientPool — Connection Pool Manager for Dedicated Tenant Databases
 * 
 * Maintains a Map<tenantId, PrismaClient> cache with LRU eviction. When a 
 * DEDICATED tier tenant makes a request, this pool lazily creates and caches
 * a PrismaClient pointed at that tenant's isolated database.
 */
export class TenantClientPool {
  private clients: Map<string, { client: PrismaClient; lastAccessed: number }> = new Map();
  private maxPoolSize: number;

  constructor(maxPoolSize: number = 50) {
    this.maxPoolSize = maxPoolSize;
  }

  /**
   * Retrieve or create a cached PrismaClient for a tenant's dedicated database.
   */
  async getClient(tenantId: string, databaseUrl: string): Promise<PrismaClient> {
    const existing = this.clients.get(tenantId);
    if (existing) {
      existing.lastAccessed = Date.now();
      return existing.client;
    }

    // Evict LRU entry if at capacity
    if (this.clients.size >= this.maxPoolSize) {
      await this.evictLRU();
    }

    // Create new client for this tenant
    console.log(`[TenantPool] Creating dedicated PrismaClient for tenant: ${tenantId}`);
    const client = new PrismaClient({
      datasources: {
        db: { url: databaseUrl },
      },
    });

    this.clients.set(tenantId, { client, lastAccessed: Date.now() });
    return client;
  }

  /**
   * Evict the least recently used client from the pool
   */
  private async evictLRU(): Promise<void> {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;

    for (const [key, value] of this.clients) {
      if (value.lastAccessed < oldestTime) {
        oldestTime = value.lastAccessed;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      console.log(`[TenantPool] Evicting LRU client for tenant: ${oldestKey}`);
      const entry = this.clients.get(oldestKey);
      if (entry) {
        await entry.client.$disconnect().catch(() => {});
      }
      this.clients.delete(oldestKey);
    }
  }

  /**
   * Invalidate and disconnect a specific tenant's client (e.g. on decommission)
   */
  async removeClient(tenantId: string): Promise<void> {
    const entry = this.clients.get(tenantId);
    if (entry) {
      await entry.client.$disconnect().catch(() => {});
      this.clients.delete(tenantId);
      console.log(`[TenantPool] Removed client for tenant: ${tenantId}`);
    }
  }

  /**
   * Gracefully disconnect all pooled clients (for shutdown)
   */
  async disconnectAll(): Promise<void> {
    for (const [tenantId, entry] of this.clients) {
      await entry.client.$disconnect().catch(() => {});
      console.log(`[TenantPool] Disconnected client for tenant: ${tenantId}`);
    }
    this.clients.clear();
  }

  /**
   * Return pool stats for health monitoring
   */
  getPoolStats() {
    return {
      activeConnections: this.clients.size,
      maxPoolSize: this.maxPoolSize,
      tenantIds: Array.from(this.clients.keys()),
    };
  }
}

// Singleton pool instance
export const tenantClientPool = new TenantClientPool();
