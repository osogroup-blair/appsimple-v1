import { Router } from 'express';
import prisma from '../db/client';

const router = Router();

// Get all vault secrets (keys only, values masked)
router.get('/', async (req, res) => {
  try {
    const secrets = await prisma.systemSetting.findMany({
      where: {
        key: {
          startsWith: 'vault:secret/'
        }
      }
    });

    const maskedSecrets = secrets.map(s => ({
      key: s.key,
      description: s.description,
      updatedAt: s.updatedAt,
      isSet: true // Value is always set if record exists
    }));

    res.json(maskedSecrets);
  } catch (error) {
    console.error('Failed to fetch vault secrets', error);
    res.status(500).json({ error: 'Failed to fetch vault secrets' });
  }
});

// Set a vault secret
router.post('/', async (req, res) => {
  try {
    const { key, value, description } = req.body;

    if (!key || !key.startsWith('vault:secret/')) {
      return res.status(400).json({ error: 'Invalid vault key format' });
    }

    if (!value) {
      return res.status(400).json({ error: 'Value is required' });
    }

    const secret = await prisma.systemSetting.upsert({
      where: { key },
      update: {
        value,
        description: description || null
      },
      create: {
        key,
        value,
        description: description || null
      }
    });

    res.json({ success: true, key: secret.key });
  } catch (error) {
    console.error('Failed to save vault secret', error);
    res.status(500).json({ error: 'Failed to save vault secret' });
  }
});

// Delete a vault secret
router.delete('/', async (req, res) => {
  try {
    const key = req.query.key as string;

    if (!key || !key.startsWith('vault:secret/')) {
      return res.status(400).json({ error: 'Invalid vault key format' });
    }

    await prisma.systemSetting.delete({
      where: { key }
    });

    res.json({ success: true });
  } catch (error: any) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Secret not found' });
    }
    console.error('Failed to delete vault secret', error);
    res.status(500).json({ error: 'Failed to delete vault secret' });
  }
});

export default router;
