import { Request, Response } from 'express';
import prisma from '../db/client';

export const getCollections = async (req: Request, res: Response) => {
  try {
    const applicationId = (req as any).applicationId;
    const where: any = {};
    if (applicationId) {
      where.OR = [
        { applicationId },
        { applicationId: null }
      ];
    }
    const collections = await prisma.studioCollection.findMany({
      where,
      orderBy: { orderIndex: 'asc' },
      include: {
        requests: { orderBy: { orderIndex: 'asc' } }
      }
    });
    res.json({ success: true, data: collections });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const createCollection = async (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;
    const count = await prisma.studioCollection.count();
    const applicationId = (req as any).applicationId;
    const collection = await prisma.studioCollection.create({
      data: {
        name,
        description: description || null,
        orderIndex: count,
        applicationId: applicationId || null
      },
      include: { requests: true }
    });
    res.json({ success: true, data: collection });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const deleteCollection = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.studioCollection.delete({ where: { id } });
    res.json({ success: true });
  } catch (error: any) {
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, error: 'Collection not found' });
    }
    res.status(500).json({ success: false, error: error.message });
  }
};

export const createRequest = async (req: Request, res: Response) => {
  try {
    const { collectionId } = req.params;
    const { name, method, url, headers, queryParams, body } = req.body;
    const count = await prisma.studioRequest.count({ where: { collectionId } });
    const request = await prisma.studioRequest.create({
      data: {
        collectionId,
        name,
        method,
        url,
        headers: headers || [],
        queryParams: queryParams || [],
        body: body || null,
        orderIndex: count
      }
    });
    res.json({ success: true, data: request });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const updateRequest = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, method, url, headers, queryParams, body } = req.body;
    const request = await prisma.studioRequest.update({
      where: { id },
      data: {
        name,
        method,
        url,
        headers: headers || [],
        queryParams: queryParams || [],
        body: body || null
      }
    });
    res.json({ success: true, data: request });
  } catch (error: any) {
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, error: 'Request not found' });
    }
    res.status(500).json({ success: false, error: error.message });
  }
};

export const deleteRequest = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.studioRequest.delete({ where: { id } });
    res.json({ success: true });
  } catch (error: any) {
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, error: 'Request not found' });
    }
    res.status(500).json({ success: false, error: error.message });
  }
};
