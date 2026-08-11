import { PrismaClient } from '@prisma/client';
import prisma from '../db/client';
import { isTenantRoutableModel } from './tenant-model-registry';

class FederatedDatabaseManager {
  private clients: Map<string, PrismaClient> = new Map();

  /**
   * Determine the target Prisma Client for a given system Model.
   * If the Model is mapped to a remote Connection Hub node, it instantiates/caches a specific client.
   * Otherwise, it returns the Primary baseline database client.
   * 
   * @param modelName The Prisma model name (e.g., 'User', 'Company')
   * @param tenantDb Optional tenant-dedicated PrismaClient from the request context.
   *                 If provided and the model is tenant-routable, this client is preferred.
   */
  public async getClientForModel(modelName: string, tenantDb?: PrismaClient): Promise<PrismaClient> {
    // Tenant-specific routing takes priority for tenant-routable models
    if (tenantDb && isTenantRoutableModel(modelName)) {
      return tenantDb;
    }

    try {
      // 1. Check routing definitions internally using the Global Memory Client
      const metadata = await prisma.modelMetadata.findUnique({
        where: { modelName: modelName },
        include: { dataSource: true }
      });

      // 2. Fallback to Primary Architecture if no mapping exists
      if (!metadata || !metadata.dataSourceId || !metadata.dataSource) {
        return prisma;
      }

      // 3. Isolated Architecture: Connection Hub Routing Enabled
      const connectionId = metadata.dataSourceId;
      const connectionUrl = metadata.dataSource.connectionUrl;

      // Ensure the target Hub node is 'Active'
      if (!metadata.dataSource.isActive) {
         throw new Error(`Federation Error: Target Database Node [${metadata.dataSource.name}] is currently suspended.`);
      }

      // 4. Cache Resolution
      if (this.clients.has(connectionId)) {
        return this.clients.get(connectionId)!;
      }

      // 5. Instantiate new secure Federation Client
      console.log(`[Federation] Booting isolated Prisma engine for database node: ${metadata.dataSource.name}`);
      const federatedClient = new PrismaClient({
        datasources: {
          db: {
            url: connectionUrl,
          },
        },
      });

      // 6. Cache the physical channel
      this.clients.set(connectionId, federatedClient);
      
      return federatedClient;
    } catch (e) {
      console.error(`[Federation] Failed to route model [${modelName}]`, e);
      return prisma; // Safe fallback
    }
  }

  /**
   * Helper to natively fetch the dynamically resolved Prisma Delegate for simple CRUD syntax
   * 
   * @param modelName The Prisma model name
   * @param tenantDb Optional tenant-dedicated PrismaClient from req.tenantDb
   */
  public async getModelDelegate(modelName: string, tenantDb?: PrismaClient): Promise<any> {
    const client = await this.getClientForModel(modelName, tenantDb);
    
    // Normalize casing for internal mapping (e.g., 'User' -> 'user')
    const prismaKey = modelName.charAt(0).toLowerCase() + modelName.slice(1);
    
    if (!(client as any)[prismaKey]) {
      throw new Error(`Prisma Delegate Error: Model [${modelName}] is not mapped inside the active Schema.`);
    }

    return (client as any)[prismaKey];
  }
}

export const federationRouter = new FederatedDatabaseManager();

