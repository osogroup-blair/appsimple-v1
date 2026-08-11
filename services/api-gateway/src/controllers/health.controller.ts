import { Request, Response } from 'express';
import prisma from '../db/client';

export const checkHealth = async (req: Request, res: Response) => {
  const start = Date.now();
  
  const metrics = {
    status: 'online',
    latency: 0,
    errorRate: 0, // This would normally pull from Redis or Datadog
    tokenExpiresIn: 'N/A', // If the user has a token, we could decode it here
    services: {
      authentication: { status: 'ok', latency: 0, lastChecked: new Date().toISOString() },
      schemas: { status: 'ok', latency: 0, lastChecked: new Date().toISOString() },
      workflows: { status: 'ok', latency: 0, lastChecked: new Date().toISOString() },
      logs: { status: 'ok', latency: 0, lastChecked: new Date().toISOString() },
      ecosystemBinding: { status: 'ok', latency: 0, lastChecked: new Date().toISOString() }
    }
  };

  try {
    // Ping DB
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    metrics.services.schemas.latency = Date.now() - dbStart;
    metrics.services.workflows.latency = Date.now() - dbStart;
    metrics.services.logs.latency = Date.now() - dbStart;
    metrics.services.authentication.latency = Date.now() - dbStart;
    
    const checkAppId = req.headers['x-app-source'] === 'spoke-template' ? 'spoke-template' : undefined;
    if (checkAppId) {
      const appInfo = await prisma.application.findUnique({ where: { id: checkAppId } });
      if (!appInfo) metrics.services.ecosystemBinding.status = 'down';
    }
    
    metrics.latency = Date.now() - start;
    
    // Check if the user is authenticated from the middleware (if attached)
    if ((req as any).user) {
       // Mocking expiration time for now
       metrics.tokenExpiresIn = '58m 12s';
    }

    res.status(200).json(metrics);
  } catch (error) {
    metrics.status = 'degraded';
    metrics.services.schemas.status = 'down';
    metrics.services.workflows.status = 'down';
    metrics.services.logs.status = 'down';
    metrics.services.authentication.status = 'down';
    metrics.services.ecosystemBinding.status = 'down';
    
    res.status(503).json(metrics);
  }
};
