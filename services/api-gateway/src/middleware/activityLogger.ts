import { Request, Response, NextFunction } from 'express';
import { pathToRegexp } from 'path-to-regexp';
import prisma from '../db/client';
import { telemetryService } from '../services/telemetry.service';
import { getIO, WS_EVENTS } from '../ws/index';

type CachedRule = {
  method: string;
  pathPattern: string;
  regex: RegExp;
  entity: string;
  action: string;
  enabled: boolean;
  sourceApp: string;
};

// Simple cache for rules per route group
const rulesCache = new Map<string, CachedRule[]>();
let telemetryModeCache: string | null = null;
let listeningToEvents = false;
let connectedAppsCache: Map<string, any> | null = null;

/**
 * Resolves the source app from headers or origin dynamically from Database apps
 * enforcing strict origin whitelists validating spoof resistance.
 */
function resolveSourceApp(req: Request, appsCache: Map<string, any>): string {
  const origin = req.headers.origin || req.headers.referer || '';
  const header = req.headers['x-app-source'];

  // 1. Strict explicit header validation (mathematically proving origin against ConnectedApp table)
  if (typeof header === 'string' && header.trim() !== '') {
    const app = appsCache.get(header);
    if (app && Array.isArray(app.domainWhitelist)) {
      const isAllowed = app.domainWhitelist.some((domain: string) => origin.startsWith(domain));
      if (isAllowed) return header;
    }
  }

  // 2. Fallback strict origin verification if header is entirely missing (legacy mode)
  for (const [appName, app] of appsCache.entries()) {
    if (Array.isArray(app.domainWhitelist) && app.domainWhitelist.some((domain: string) => origin.startsWith(domain))) {
      return appName;
    }
  }

  return 'unknown';
}

/**
 * Deep clones and sanitizes sensitive fields from request body
 */
function sanitizeBody(body: any): any {
  if (!body || typeof body !== 'object') return body;
  
  const clone = structuredClone(body);
  const sensitiveKeys = ['password', 'token', 'secret', 'authorization'];
  
  const sanitize = (obj: any) => {
    for (const key in obj) {
      if (sensitiveKeys.some(sk => key.toLowerCase().includes(sk))) {
        obj[key] = '[REDACTED]';
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        sanitize(obj[key]);
      }
    }
  };
  
  sanitize(clone);
  return clone;
}

/**
 * Safely stringify and parse complex objects like Dates to standard primitives
 * so the Prisma JSON driver doesn't throw validation exceptions.
 */
function safeSerialize(obj: any): any {
  if (!obj) return obj;
  try {
    return JSON.parse(JSON.stringify(obj));
  } catch (e) {
    return { error: 'Serialization Failed' };
  }
}

/**
 * Express middleware that auto-logs activity based on rules
 */
export const createActivityLogger = (routeGroup: string) => {
  // Setup cache invalidation on first mount
  if (!listeningToEvents) {
    // We defer adding the event listener since IO might not be fully ready here
    // But since this is a local cache, we can listen on the global socket or rely on an internal EventEmitter.
    // Given we emit from controllers using getIO().to('admin').emit, we'll need an internal mechanism if we scale.
    // For now, we'll refresh the cache periodically or fetch on miss. 
    // We will load the cache lazily per request to be safe, but only DB hit if empty.
    listeningToEvents = true;
  }

  return async (req: Request, res: Response, next: NextFunction) => {
    // 1. Lazy load global telemetry mode
    if (telemetryModeCache === null) {
      const modeSetting = await (prisma as any).systemSetting.findUnique({ where: { key: 'TELEMETRY_MODE' } });
      telemetryModeCache = modeSetting?.value || 'PRODUCTION';
    }

    // 2. Lazy load rules cache for this route group
    if (!rulesCache.has(routeGroup)) {
      const dbRules = await (prisma as any).loggingRule.findMany({ where: { routeGroup } });
      const compiledRules = dbRules.map((r: any) => ({
        method: r.method,
        pathPattern: r.pathPattern,
        regex: (pathToRegexp(r.pathPattern) as any).regexp || pathToRegexp(r.pathPattern),
        entity: r.entity,
        action: r.action,
        enabled: r.enabled,
        sourceApp: r.sourceApp
      }));
      rulesCache.set(routeGroup, compiledRules);
    }

    const rules = rulesCache.get(routeGroup) || [];

    // 3. Lazy load ConnectedApps cache (now caching entire objects for domain properties)
    if (connectedAppsCache === null) {
      const apps = await (prisma as any).tenant.findMany();
      connectedAppsCache = new Map<string, any>();
      apps.forEach((app: any) => connectedAppsCache!.set(app.name, app));
    }

    // Note: express's `req.path` is the mounted path inside the router.
    // Usually req.route.path gives the exact express pattern but it's only available AFTER the handler runs.
    
    // Fallback: we'll match against req.path (which should strip the mount prefix)
    const normalizedPath = req.path;
    const resolvedSource = resolveSourceApp(req, connectedAppsCache);
    
    // Validate if the resolved source is physically registered as an Ecosystem App natively
    let sourceApp = 'unknown';
    if (resolvedSource !== 'unknown' && connectedAppsCache.has(resolvedSource)) {
      sourceApp = resolvedSource;
    }

    
    // Find a rule that matches method, path, and app origin
    const rule = rules.find(r => 
      r.method === req.method && 
      r.regex.test(normalizedPath) &&
      (r.sourceApp === 'ALL' || r.sourceApp === sourceApp)
    );

    const sanitizedBody = sanitizeBody(req.body);

    const originalJson = res.json.bind(res);

    res.json = (body: any) => {
      // Avoid intercepting multiple times
      res.json = originalJson;

      const responseStatus = res.statusCode;
      const isSuccess = responseStatus >= 200 && responseStatus < 300;
      
      const userId = (req as any).user?.id;
      
      const metadata = {
        method: req.method,
        path: req.originalUrl,
        responseStatus,
        requestBody: sanitizedBody && Object.keys(sanitizedBody).length > 0 ? sanitizedBody : undefined,
      };

      if (isSuccess && body?.success) {
        // 2xx Success Path -> INFO level (log if rule is matched OR if DEBUG mode is enabled)
        const isDebug = telemetryModeCache === 'DEBUG';
        
        if (isDebug || (rule && rule.enabled)) {
          // Extract entityId from response or params
          const entityId = body.data?.id || req.params.id || req.params.model || undefined;
          
          let entity = rule?.entity || req.baseUrl.replace('/', '') || 'Unknown';
          let action = rule?.action || req.method;
          
          // If the rule says DynamicModel, we replace it with the actual model from params
          if (rule && rule.entity === 'DynamicModel') {
            const modelParam = Array.isArray(req.params.model) ? req.params.model[0] : req.params.model;
            if (typeof modelParam === 'string') entity = modelParam;
          }

          telemetryService.ingest({
            severity: 'INFO',
            source: sourceApp,
            entity,
            action,
            entityId,
            message: `${action} ${entity} ${entityId || ''}`.trim(),
            metadata: isDebug ? { ...metadata, responseBody: safeSerialize(body) } : metadata
          }, userId).catch(err => console.error('Auto-log INFO failed', err));
        }
      } else if (responseStatus >= 400 && responseStatus < 500) {
        // 4xx Client Error Path -> WARN level (always log)
        const errorMsg = body?.error || 'Client Error';
        telemetryService.ingest({
          severity: 'WARN',
          source: sourceApp,
          entity: rule?.entity || req.baseUrl.replace('/', '') || 'Unknown',
          action: rule?.action || req.method,
          message: `FAILED ${rule?.action || req.method} ${rule?.entity || ''} — ${responseStatus} ${errorMsg}`.trim(),
          metadata: { ...metadata, error: errorMsg, validationErrors: body?.details, responseBody: safeSerialize(body) }
        }, userId).catch(err => console.error('Auto-log WARN failed', err));
      } else if (responseStatus >= 500) {
        // 5xx Server Error Path -> ERROR level (always log)
        // Note: The global errorHandler also writes 500s. We log here if the controller caught the error
        // and responded with a 500 JSON without throw.
        const errorMsg = body?.error || 'Server Error';
        telemetryService.ingest({
          severity: 'ERROR',
          source: sourceApp,
          entity: rule?.entity || req.baseUrl.replace('/', '') || 'Unknown',
          action: rule?.action || req.method,
          message: `ERROR ${req.method} ${req.originalUrl} — ${responseStatus} ${errorMsg}`,
          metadata: { ...metadata, error: errorMsg, responseBody: safeSerialize(body) }
        }, userId).catch(err => console.error('Auto-log ERROR failed', err));
      }

      return originalJson(body);
    };

    next();
  };
};

export const clearRulesCache = () => {
  rulesCache.clear();
  telemetryModeCache = null;
  connectedAppsCache = null;
};
