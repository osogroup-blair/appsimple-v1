import { Request, Response, NextFunction } from 'express';
import prisma from '../db/client';

export const handleMockRequest = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // req.path inside a mounted router includes everything AFTER the mount point.
    // E.g., if GET /mock/123/hello -> req.path = "/123/hello"
    const pathParts = req.path.split('/').filter(Boolean); // ['123', 'hello']
    
    if (pathParts.length < 1) {
      return res.status(400).json({ error: "Missing Schema ID in mock route URL." });
    }

    const schemaId = pathParts[0];
    const wildcardPath = '/' + pathParts.slice(1).join('/'); // '/hello'
    
    const method = req.method;

    // Database Lookup for precise deterministic mock configurations
    const mockRoute = await prisma.mockRoute.findUnique({
      where: {
        schemaId_path_method: {
          schemaId,
          path: wildcardPath,
          method,
        }
      }
    });

    if (!mockRoute || !mockRoute.isActive) {
      return res.status(404).json({
        error: "Mock Route Not Found",
        message: `No active mock configuration tracked for Schema: ${schemaId}, Path: ${wildcardPath}, Method: ${method}`
      });
    }

    // Simulate programmatic network latency safely preventing block loops
    if (mockRoute.latencyMs > 0) {
      await new Promise(resolve => setTimeout(resolve, mockRoute.latencyMs));
    }

    // Deliver exact deterministic HTTP code and JSON JSON payload
    return res.status(mockRoute.responseCode).json(mockRoute.responseBody);

  } catch (error) {
    next(error);
  }
};
