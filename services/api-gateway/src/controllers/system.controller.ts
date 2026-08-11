import { Request, Response } from 'express';
import prisma from '../db/client';

export const registerApp = async (req: Request, res: Response) => {
  try {
    const { id, name, description } = req.body;

    if (!id || !name) {
      return res.status(400).json({ error: 'App ID and Name are required.' });
    }

    const app = await prisma.application.upsert({
      where: { id },
      update: { name, description },
      create: {
        id,
        name,
        description,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    });

    res.status(200).json({ message: 'Application registered successfully.', app });
  } catch (error: any) {
    console.error('[System Controller] Error registering app:', error.message);
    res.status(500).json({ error: 'Failed to register application.' });
  }
};

export const getPlatformFoundations = async (req: Request, res: Response) => {
  // Hardcoded platform services for MVP
  const foundations = [
    { id: 'FND-001', name: 'User Management', description: 'Core identity and user management provided by the platform.' },
    { id: 'FND-002', name: 'Permissions & RBAC', description: 'Role-based access control and granular permissions.' },
    { id: 'FND-003', name: 'System Logging', description: 'Centralized system logging and telemetry.' },
    { id: 'FND-004', name: 'Ticketing & Support', description: 'Platform-level ticketing and issue tracking.' },
    { id: 'FND-005', name: 'Notifications', description: 'Email, SMS, and in-app notifications.' }
  ];
  
  res.status(200).json({ success: true, foundations });
};
