import { Request, Response, NextFunction } from 'express';
import prisma from '../db/client';
import { PrismaClient } from '@prisma/client';

export const getConnections = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const applicationId = (req as any).applicationId;
    const where: any = {};
    if (applicationId) {
      where.OR = [
        { applicationId },
        { applicationId: null }
      ];
    }
    const connections = await prisma.dataSourceConnection.findMany({
      where,
      include: { application: true },
      orderBy: { createdAt: 'desc' }
    });
    return res.status(200).json({ success: true, data: connections });
  } catch (error) {
    next(error);
  }
};

export const createConnection = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, engine, connectionUrl, isActive, applicationId } = req.body;
    
    // Quick validation
    if (!name || !connectionUrl) {
      return res.status(400).json({ success: false, error: 'Name and Connection URL are required' });
    }

    const connection = await prisma.dataSourceConnection.create({
      data: {
        name,
        engine: engine || 'POSTGRES',
        connectionUrl,
        isActive: isActive !== undefined ? isActive : true,
        applicationId: applicationId || null
      }
    });
    
    return res.status(201).json({ success: true, data: connection });
  } catch (error) {
    next(error);
  }
};

export const updateConnection = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { name, engine, connectionUrl, isActive, applicationId } = req.body;

    const connection = await prisma.dataSourceConnection.update({
      where: { id: id as string },
      data: {
        ...(name && { name }),
        ...(engine && { engine }),
        ...(connectionUrl && { connectionUrl }),
        ...(isActive !== undefined && { isActive }),
        ...(applicationId !== undefined && { applicationId: applicationId || null })
      }
    });
    
    return res.status(200).json({ success: true, data: connection });
  } catch (error) {
    next(error);
  }
};

export const deleteConnection = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    await prisma.dataSourceConnection.delete({ where: { id: id as string } });
    return res.status(200).json({ success: true, data: { id } });
  } catch (error) {
    next(error);
  }
};

export const testConnection = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { connectionUrl } = req.body;
    if (!connectionUrl) {
      return res.status(400).json({ success: false, error: 'Connection URI is required to perform validation.' });
    }

    const testClient = new PrismaClient({
      datasources: { db: { url: connectionUrl } }
    });

    try {
      await testClient.$connect();
      // Optional: run a microscopic query to ensure read access
      await testClient.$queryRawUnsafe('SELECT 1;');
      await testClient.$disconnect();
      return res.status(200).json({ success: true, data: { status: 'Verified' } });
    } catch (dbError: any) {
      // Catch native Prisma dialer errors
      await testClient.$disconnect();
      return res.status(400).json({ success: false, error: dbError?.message || 'Physical Database rejection' });
    }
  } catch (error) {
    next(error);
  }
};
