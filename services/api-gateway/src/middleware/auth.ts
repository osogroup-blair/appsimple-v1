import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../db/client';
import { Prisma } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      tenantId?: string;
      tenantScope?: (modelName: string) => Record<string, any>;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET || 'appsimple-dev-secret';

// JWT Verification Middleware
export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Unauthorized: Missing or invalid token format' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    
    // Ensure the user actually exists in the database. This prevents issues
    // where a token is cryptographically valid, but the DB was reset (common in dev),
    // causing foreign key constraint errors down the line.
    const user = await prisma.user.findUnique({
      where: { id: decoded.id }
    });

    if (!user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Token associated with a non-existent user. Please log in again.' });
    }

    // Tenant Isolation Auth Guard: Ensure the token belongs to the requesting physical application
    if (req.tenantId && decoded.tenantId && req.tenantId !== decoded.tenantId) {
      return res.status(403).json({ success: false, error: 'Forbidden: Security context violation. Token identity boundary mismatch.' });
    }

    // Token Version Auth Guard: Ensure the JWT was not issued before a global logout or password reset
    if (decoded.tokenVersion !== undefined && user.tokenVersion !== decoded.tokenVersion) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session has been invalidated. Please log in again.' });
    }

    // Attach to request for downstream handlers
    (req as any).user = decoded;
    
    // Resolve final tenant hierarchy: Header -> JWT -> SuperAdmin(null)
    req.tenantId = req.tenantId || decoded.tenantId || undefined;
    
    req.tenantScope = (modelName: string) => {
      const user = (req as any).user;
      const isSuperAdmin = user && user.permissions && user.permissions.includes('admin:all');
      
      // 1. Super Admin sees all data regardless of app source or tenant
      if (isSuperAdmin) return {}; 

      const _appSrc = req.headers['x-app-source'] as string | undefined;
      const appSource = _appSrc ? _appSrc.split(',')[0].trim() : undefined;
      if (!req.tenantId && (!appSource || appSource === 'admin-app')) return {};

      const model = Prisma.dmmf.datamodel.models.find((m: any) => m.name.toLowerCase() === modelName.toLowerCase());
      if (!model) return {};

      const andConditions: any[] = [];
      const hasSystemDefault = model.fields.some((f: any) => f.name === 'isSystemDefault');

      // 2. Tenant Isolation
      if (req.tenantId) {
        if (model.fields.some((f: any) => f.name === 'tenantId')) {
           andConditions.push({ tenantId: req.tenantId });
        } else if (model.fields.some((f: any) => f.name === 'tenantIds' && f.isList)) {
           // If the model supports array-based multi-tenant scoping
           if (hasSystemDefault) {
             andConditions.push({ OR: [{ isSystemDefault: true }, { tenantIds: { has: req.tenantId } }] });
           } else {
             andConditions.push({ tenantIds: { has: req.tenantId } });
           }
        }
      }

      // 3. Application (Spoke) Isolation
      if (appSource && appSource !== 'admin-app') {
         if (model.fields.some((f: any) => f.name === 'applicationId')) {
            andConditions.push({ applicationId: appSource });
         } else if (model.fields.some((f: any) => f.name === 'applicationIds' && f.isList)) {
            // If the model supports array-based multi-app scoping
            if (hasSystemDefault) {
              andConditions.push({ OR: [{ isSystemDefault: true }, { applicationIds: { has: appSource } }] });
            } else {
              andConditions.push({ applicationIds: { has: appSource } });
            }
         }
      }

      // If we are in God Mode (no tenantId) but an app source is requested, we scope by app source.
      // If we are scoped, and the model has these fields, the scope object will enforce them.
      if (andConditions.length > 0) {
        return { AND: andConditions };
      }

      return {};
    };

    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Unauthorized: Invalid token' });
  }
};

export const requirePermission = (requiredAction: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    
    // Global Admin Override
    if (user && user.permissions && user.permissions.includes('admin:all')) {
      return next();
    }

    if (!user || !user.permissions || !user.permissions.includes(requiredAction)) {
      return res.status(403).json({ success: false, error: `Forbidden: Requires ${requiredAction}` });
    }
    next();
  };
};

export const requireDynamicModelPermission = (actionType: 'read' | 'write' | 'delete') => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const model = req.params.model as string;
    if (!model) {
      return res.status(400).json({ success: false, error: 'Bad Request: Missing model parameter' });
    }

    const requiredPermission = `${actionType}:data:${model}`;
    const user = (req as any).user;

    // Development bypass for Phase 1 scaffolding `spoke-template`
    const _appSrc = req.headers['x-app-source'];
    const appSource = (Array.isArray(_appSrc) ? _appSrc[0] : _appSrc) as string | undefined;
    if (appSource === 'spoke-template' && process.env.NODE_ENV !== 'production') {
       return next();
    }

    // Admin override: if they have admin:all, let them through
    if (user && user.permissions && user.permissions.includes('admin:all')) {
      return next();
    }

    if (!user || !user.permissions) {
      return res.status(403).json({ success: false, error: `Forbidden: Missing context permissions` });
    }

    // Direct model-level granting
    if (user.permissions.includes(requiredPermission)) {
      return next();
    }

    // Cascading Application-level granting
    try {
      const meta = await prisma.modelMetadata.findUnique({ where: { modelName: model } });
      if (meta && meta.apps && meta.apps.length > 0) {
        // If the user has "access:app:[AppName]" for any app this model is assigned to, allow access
        const hasAppAccess = meta.apps.some(app => user.permissions.includes(`access:app:${app}`));
        if (hasAppAccess) {
          return next();
        }
      }
    } catch (e) {
      console.error('[RBAC] Error querying ModelMetadata constraints:', e);
    }

    return res.status(403).json({ success: false, error: `Forbidden: Requires either [${requiredPermission}] or associated App-level access` });
  };
};

export const requireSpokePermission = (actionType: 'read' | 'write' | 'delete') => {
  return async (req: Request, res: Response, next: NextFunction) => {
    let kindQuery = req.query?.kind;
    let kind = (Array.isArray(kindQuery) ? kindQuery[0] : kindQuery) as string | undefined;
    const bodyKind = req.body?.kind as string | undefined;
    kind = kind || bodyKind;


    // If no kind is explicitly provided, try to fetch the object by ID to determine its kind
    if (!kind && req.params.id) {
       try {
         const record = await prisma.spokeObjectStore.findUnique({ where: { id: req.params.id as string }, select: { kind: true } });
         if (record) {
           kind = record.kind;
         }
       } catch (e) {
         console.warn('[RBAC] Error fetching spoke object for permission check', e);
       }
    }

    if (!kind) {
      // If we still can't determine kind (e.g. GET /spoke-objects without ?kind filter), it requires admin 
      // or at least standard read access to *something*, but we'll enforce strict mode:
      console.warn(`[RBAC] Unknown Spoke Object kind on route ${req.method} ${req.originalUrl}. Demanding Admin.`);
      const user = (req as any).user;
      if (user && user.permissions && user.permissions.includes('admin:all')) {
        return next();
      }
      return res.status(403).json({ success: false, error: 'Forbidden: Missing Spoke kind context for granular permission check.' });
    }

    const requiredPermission = `${actionType}:spoke:${kind}`;
    const user = (req as any).user;

    // Development bypass for Phase 1 scaffolding `spoke-template`
    const _appSrc = req.headers['x-app-source'];
    const appSource = (Array.isArray(_appSrc) ? _appSrc[0] : _appSrc) as string | undefined;
    if (appSource === 'spoke-template' && process.env.NODE_ENV !== 'production') {
       return next();
    }

    // Admin override
    if (user && user.permissions && user.permissions.includes('admin:all')) {
      return next();
    }

    if (!user || !user.permissions) {
      return res.status(403).json({ success: false, error: `Forbidden: Missing context permissions` });
    }

    // Direct kind-level granting
    if (user.permissions.includes(requiredPermission)) {
      return next();
    }

    return res.status(403).json({ success: false, error: `Forbidden: Requires [${requiredPermission}]` });
  };
};

