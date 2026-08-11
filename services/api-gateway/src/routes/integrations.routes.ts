import { Router } from 'express';
import prisma from '../db/client';

const router = Router();

/**
 * Phase 10.2: Dynamically fetching Interoperability Domains natively.
 * Query Filter: ?domain=AI_PROVIDER
 */
router.get('/', async (req, res) => {
  try {
    const { domain } = req.query;
    
    // Explicit interoperability filters isolating logical matrices
    const whereClause: any = { isActive: true };
    if (domain) {
       whereClause.domainCategory = domain;
    }

    const connectors = await (prisma as any).integrationConnector.findMany({
      where: whereClause,
      include: {
        environments: true
      }
    });

    res.json(connectors);
  } catch (error: any) {
    res.status(500).json({ status: 'ERROR', message: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { id, name, provider, domainCategory, description, baseUrl, vaultSecretRef } = req.body;
    
    // Create connector
    const connector = await (prisma as any).integrationConnector.create({
      data: {
        id, // e.g. CAP-INT-EMAIL
        name,
        provider: provider || 'CUSTOM',
        authType: 'API_KEY',
        domainCategory: domainCategory || 'UTILITY',
        description,
        isActive: true,
        createdAt: new Date(),
        environments: {
          create: [{
            id: `env_${Date.now()}`,
            environment: 'production',
            baseUrl: baseUrl || '',
            vaultSecretRef: vaultSecretRef || null,
            staticHeaders: {},
            createdAt: new Date()
          }]
        }
      },
      include: { environments: true }
    });

    res.json(connector);
  } catch (error: any) {
    res.status(500).json({ status: 'ERROR', message: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, provider, domainCategory, description, baseUrl, vaultSecretRef } = req.body;

    const connector = await (prisma as any).integrationConnector.update({
      where: { id },
      data: {
        name,
        provider,
        domainCategory,
        description,
      }
    });

    // Update first environment (simplified for now)
    const envs = await (prisma as any).environmentMapping.findMany({ where: { connectorId: id } });
    if (envs.length > 0) {
      await (prisma as any).environmentMapping.update({
        where: { id: envs[0].id },
        data: { baseUrl, vaultSecretRef }
      });
    } else {
      await (prisma as any).environmentMapping.create({
        data: {
          id: `env_${Date.now()}`,
          connectorId: id,
          environment: 'production',
          baseUrl: baseUrl || '',
          vaultSecretRef: vaultSecretRef || null,
          staticHeaders: {},
          createdAt: new Date()
        }
      });
    }

    res.json(connector);
  } catch (error: any) {
    res.status(500).json({ status: 'ERROR', message: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await (prisma as any).environmentMapping.deleteMany({ where: { connectorId: id } });
    await (prisma as any).integrationConnector.delete({ where: { id } });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ status: 'ERROR', message: error.message });
  }
});

export default router;
