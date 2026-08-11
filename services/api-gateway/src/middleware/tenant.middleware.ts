import { Request, Response, NextFunction } from 'express';

declare global {
  namespace Express {
    interface Request {
      tenantId?: string;
    }
  }
}

export function tenantEnforcementMiddleware(req: Request, res: Response, next: NextFunction) {
  const tenantId = req.headers['x-tenant-id'] as string;
  const applicationId = req.headers['x-application-id'] as string;
  
  if (tenantId) {
    req.tenantId = tenantId;
  } else {
    // For specific client-facing routes that require RLS bounds, fail fast if no ID is passed.
    // Admin routes (/admin) bypass strictly requiring this header on every call, 
    // unless they are impersonating a Tenant context.
    const isPublicFrontendRoute = req.path.startsWith('/public/cms');
    const isDataPublicRoute = req.path.startsWith('/public/data');
    
    if (isPublicFrontendRoute || isDataPublicRoute) {
      return res.status(400).json({ error: "Missing required X-Tenant-ID structural boundary header." });
    }
  }

  next();
}
