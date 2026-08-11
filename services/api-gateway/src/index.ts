import 'dotenv/config';
import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import http from 'http';
import sharp from 'sharp';
import fs from 'fs';
import { initializeWebSockets } from './ws/index';
import { interpolateJSON } from './utils/prop-interpolator';
import { resolvePhysicalModelName } from './controllers/admin.controller';
import { SyncWorkerService } from './services/sync-worker.service';
import { CronDaemonService } from './services/cron-daemon.service';

// Initialize environment variables mapping
dotenv.config();

if (!process.env.JWT_SECRET) {
  console.error('\n[FATAL ERROR] JWT_SECRET environment variable is completely missing. Refusing to boot insecurely.');
  process.exit(1);
}

// Ensure the Node process doesn't crash from unhandled exceptions (BUG-001)
process.on('uncaughtException', (err) => {
  console.error('[UNCAUGHT EXCEPTION] 🚨 Server prevented from crashing:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[UNHANDLED REJECTION] 🚨 Promise:', promise, 'Reason:', reason);
});

const app = express();
const PORT = process.env.PORT || 11400;

const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',') 
  : ['http://localhost:3500', 'http://localhost:1500', 'http://localhost:2500', 'http://localhost:11401', 'http://localhost:11404'];

// Security and utility middlewares
app.use(helmet());
app.use(cors({ origin: allowedOrigins, credentials: true })); // Allows Monorepo Spokes to connect
app.use(express.json({
  limit: '300kb',
  verify: (req: any, _res, buf) => {
    // Preserve raw body for webhook signature verification
    if (req.originalUrl?.startsWith('/platform/billing/webhook')) {
      req.rawBody = buf;
    }
  }
}));

import authRoutes from './routes/auth.routes';
import adminRoutes from './routes/admin.routes';
import rbacRoutes from './routes/rbac.routes';
import telemetryRoutes from './routes/telemetry.routes';
import schemaRoutes from './routes/schema.routes';
import { handleMockRequest } from './controllers/mock.controller';
import { errorHandler } from './middleware/errorHandler';
import { createActivityLogger } from './middleware/activityLogger';
import { aiRoutes } from './routes/ai.routes';
import toolsRoutes from './routes/tools.routes';
import { authProxyMiddleware } from './middleware/auth-proxy.middleware';
import integrationsRoutes from './routes/integrations.routes';
import vaultRoutes from './routes/vault.routes';
import ssoRoutes from './routes/sso.routes';
import { authSettingsRouter } from './controllers/auth-settings.controller';
import prisma from './db/client';
import { PageStatus } from '@prisma/client';
import axios from 'axios';
import { tenantEnforcementMiddleware } from './middleware/tenant.middleware';
import { requireAuth } from './middleware/auth';
import { createTicket } from './controllers/support.controller';
import systemRoutes from './routes/system.routes';
import healthRoutes from './routes/health.routes';
import knowledgeRoutes from './routes/knowledge.routes';
import chatRoutingRoutes from './routes/chat-routing.routes';
import spokeRoutes from './routes/spoke.routes';
import blueprintRoutes from './routes/blueprint.routes';
import appsManifestRoutes from './routes/apps-manifest.routes';
import platformFeaturesRoutes from './routes/platform-features.routes';
import governanceRoutes from './routes/governance.routes';
import publicActionsRoutes from './routes/public-actions.routes';



import { tenantConnectionResolver } from './middleware/tenant-connection.middleware';
import { SYSTEM_MODELS } from './services/schema.compiler';

// --- Routes ---

const path = require('path');
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.use(tenantEnforcementMiddleware);
app.use(tenantConnectionResolver);

app.use('/auth/sso', createActivityLogger('identity-access-loop'), ssoRoutes);
app.use('/auth', createActivityLogger('auth'), authRoutes);
app.use('/admin/auth', createActivityLogger('authentication-hub'), authSettingsRouter);
app.use('/admin', createActivityLogger('admin'), adminRoutes);
app.use('/admin/governance', createActivityLogger('governance'), governanceRoutes);
app.use('/admin/blueprints', createActivityLogger('blueprint-engine'), blueprintRoutes);
app.use('/rbac', createActivityLogger('rbac'), rbacRoutes);
app.use('/telemetry', createActivityLogger('telemetry'), telemetryRoutes);
app.use('/schema', createActivityLogger('schema'), schemaRoutes);
app.use('/ai/tools', createActivityLogger('intelligence-tools'), toolsRoutes);
app.use('/ai', createActivityLogger('intelligence-layer'), aiRoutes);
app.use('/knowledge', createActivityLogger('knowledge-base'), knowledgeRoutes);
app.use('/integrations', createActivityLogger('integration-hub'), integrationsRoutes);
app.use('/vault', createActivityLogger('vault-manager'), vaultRoutes);
app.use('/chat', createActivityLogger('chat-routing'), chatRoutingRoutes);
app.use('/spoke-objects', createActivityLogger('dynamic-dto-factory'), spokeRoutes);
app.use('/apps', appsManifestRoutes);
app.use('/platform', createActivityLogger('platform-features'), platformFeaturesRoutes);
app.use('/mock', handleMockRequest);

// Phase 6 GAP Analysis APIs
app.use('/v1/system', systemRoutes);
app.use('/v1/health', healthRoutes);

// Public Actions API (Replaces Form Binding logic)
app.use('/public/spoke', publicActionsRoutes);

// Phase 11: Public Ticketing Submission (Tenant Enforced & Authenticated)
app.post('/public/support/tickets', requireAuth, createTicket);

// Phase 3: Public CMS Read-Only Endpoint (Tenant Enforced)
app.get('/public/cms', async (req, res) => {
  try {
    const tenantId = req.tenantId;

    // Phase 12 CMS Isolation: Boundary Enforced
    const appSource = req.headers['x-app-source'] as string;
    const appIdBinding = appSource ? appSource : null;

    // Raw query to bypass Prisma schema stripping the ungenerated columns (e.g. pageId)
    const sitemap = await (prisma as any).$queryRawUnsafe(`SELECT * FROM "SitemapNode" ORDER BY "orderIndex" ASC`);
    
    let pagesList: any[] = [];
    let integrationsConfigList;
    let isSynthesized = false;

    if (appIdBinding) {
       integrationsConfigList = await (prisma as any).$queryRawUnsafe(`SELECT * FROM "IntegrationsConfig" WHERE "tenantId" = $1 AND "applicationId" = $2`, tenantId, appIdBinding);

       if (appIdBinding !== 'admin-app') {
          // Attempt to load Ephemeral Cache from Active Blueprint
          const appRecord = await prisma.application.findUnique({ 
            where: { id: appIdBinding },
            include: { activeBlueprintVersion: { include: { sections: true } } }
          });
          if (appRecord?.activeBlueprintVersion) {
            const expSec = appRecord.activeBlueprintVersion.sections.find((s: any) => s.sectionKey === 'capabilities/experiences');
            if (expSec && Array.isArray(expSec.data)) {
               pagesList = expSec.data.map((exp: any, i: number) => ({
                 id: `ephemeral_${exp.id || i}`,
                 applicationId: appIdBinding,
                 title: exp.name,
                 slug: exp.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                 status: 'PUBLISHED',
                 component: 'StandardPage',
                 content: exp.page_data || { blocks: [] },
                 viewConfig: exp.view_config || null,
                 activeExperimentVariantId: null
               }));
               isSynthesized = true;
            }
          }
       }

       const dbPages = await prisma.page.findMany({ where: { applicationId: appIdBinding as string, status: { in: [PageStatus.LIVE] } } });
       
       if (isSynthesized) {
           const slugSet = new Set(dbPages.map((p: any) => p.slug));
           pagesList = [...dbPages, ...pagesList.filter((p: any) => !slugSet.has(p.slug))];
       } else {
           pagesList = dbPages;
       }
    } else {
       pagesList = await (prisma as any).$queryRawUnsafe(`SELECT * FROM "Page"`);
       integrationsConfigList = await (prisma as any).$queryRawUnsafe(`SELECT * FROM "IntegrationsConfig" WHERE "tenantId" = $1 AND "applicationId" IS NULL`, tenantId);
    }
    const integrationsConfig = integrationsConfigList?.length > 0 ? integrationsConfigList[0] : null;
    
    // Edge A/B Experiment Interception
    let experiments: any[] = [];
    if (!isSynthesized) {
      const pageIds = pagesList.map((p: any) => p.id);
      experiments = await (prisma as any).experiment.findMany({
        where: { pageId: { in: pageIds }, status: 'ACTIVE' },
        include: { variants: true }
      });
    }

    // Parse JSON columns manually since raw SQL returns them as strings in some DBs
    const pages = await Promise.all(pagesList.map(async (p: any) => {
      let content = p.content;
      let viewConfig = p.viewConfig;
      let activeExperimentVariantId = null;

      const activeExp = experiments.find((e: any) => e.pageId === p.id);
      if (activeExp && activeExp.variants.length > 0) {
        // Roll random distribution out of 100
        const roll = Math.random() * 100;
        let cumulative = 0;
        for (const variant of activeExp.variants) {
          cumulative += variant.weight;
          if (roll <= cumulative) {
            activeExperimentVariantId = variant.id;
            // Fetch Immutable AST
            const rev = await (prisma as any).pageRevision.findUnique({ where: { id: variant.pageRevisionId } });
            if (rev) content = rev.content;
            
            // Asynchronous telemetry fire-and-forget
            (prisma as any).experimentVariant.update({
              where: { id: variant.id },
              data: { exposureCount: { increment: 1 } }
            }).catch(console.error);
            break;
          }
        }
      }

      if (typeof content === 'string') {
        try { content = JSON.parse(content); } catch (e) {}
      }
      if (typeof viewConfig === 'string') {
        try { viewConfig = JSON.parse(viewConfig); } catch (e) {}
      }
      return { ...p, content, viewConfig, activeExperimentVariantId };
    }));

    // Fetch application name for portal branding
    let appName = 'Platform';
    let activeVersion = null;
    let activeBlueprintId = null;

    if (appIdBinding) {
      const appRecord = await prisma.application.findUnique({ 
        where: { id: appIdBinding },
         include: { activeBlueprintVersion: true }
      });
      if (appRecord) {
        appName = appRecord.name;
        if (appRecord.activeBlueprintVersion) {
           activeVersion = appRecord.activeBlueprintVersion.version;
           activeBlueprintId = appRecord.activeBlueprintVersion.blueprintId;
        }
      }
    }

    res.json({ sitemap, pages, integrationsConfig, appName, activeVersion, activeBlueprintId });
  } catch (error: any) {
    require('fs').writeFileSync('cms-error.log', error.stack || error.message || String(error));
    res.status(500).json({ error: 'Failed to fetch public CMS data' });
  }
});

// Phase 5: Secure Dynamic View Data Execution Endpoint (Tenant Enforced)
app.get('/public/cms/page/:id/data', async (req, res) => {
  try {
    const pageId = req.params.id;
    const urlParams = req.query; // Contains extracted variables, e.g. /products/:id -> { id: '123' }
    const tenantId = req.tenantId;

    // Phase 12 CMS Isolation: Boundary Enforced
    const appSource = req.headers['x-app-source'] as string;
    const appIdBinding = appSource ? appSource : null;

    let pages: any[] = [];
    let isSynthesized = false;

    if (appIdBinding) {
       if (appIdBinding !== 'admin-app') {
          // Attempt to load Ephemeral Cache from Active Blueprint for dynamic view
          const appRecord = await prisma.application.findUnique({ 
            where: { id: appIdBinding },
            include: { activeBlueprintVersion: { include: { sections: true } } }
          });
          if (appRecord?.activeBlueprintVersion) {
            const expSec = appRecord.activeBlueprintVersion.sections.find((s: any) => s.sectionKey === 'capabilities/experiences');
            if (expSec && Array.isArray(expSec.data)) {
               const ephemeralPage = expSec.data.find((exp: any, i: number) => `ephemeral_${exp.id || i}` === pageId);
               if (ephemeralPage) {
                 pages = [{
                   id: pageId,
                   applicationId: appIdBinding,
                   title: ephemeralPage.name,
                   slug: ephemeralPage.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                   status: 'PUBLISHED',
                   component: 'StandardPage',
                   content: ephemeralPage.page_data || { blocks: [] },
                   viewConfig: ephemeralPage.view_config || null,
                 }];
                 isSynthesized = true;
               }
            }
          }
       }

       let dbPages = await prisma.page.findMany({ where: { id: pageId as string, applicationId: appIdBinding as string } });
       
       if (dbPages.length > 0) {
           pages = dbPages;
       } else if (isSynthesized) {
           // use the ephemeral page
       }
    } else {
       pages = await (prisma as any).$queryRawUnsafe(`SELECT * FROM "Page" WHERE id = $1`, pageId);
    }

    const page = pages[0];

    let hasQueries = false;
    let pageDataQueries = [];
    
    // Check if the page has queries defined in the new Phase 6 format
    if (page?.content?.page_data?.queries && Array.isArray(page.content.page_data.queries) && page.content.page_data.queries.length > 0) {
      hasQueries = true;
      pageDataQueries = page.content.page_data.queries;
    }

    if (!page || (!page.viewConfig && !hasQueries)) {
      return res.json({}); // No dynamic view configured
    }

    let viewConfig = page.viewConfig || {};
    if (typeof viewConfig === 'string') {
      try { viewConfig = JSON.parse(viewConfig); } catch (e) {}
    }

    // Backwards Compatibility for Phase 5 format: { model: "Page", targetVar: "slug" }
    if (viewConfig.model && viewConfig.targetVar) {
       viewConfig = {
         [viewConfig.model]: {
           model: viewConfig.model,
           action: "findUnique",
           where: { [viewConfig.targetVar]: `{{url.${viewConfig.targetVar}}}` }
         }
       };
    }

    // Merge Phase 6 page_data.queries into viewConfig execution graph
    if (hasQueries) {
       for (const q of pageDataQueries) {
          if (!viewConfig[q.bindTo]) {
             viewConfig[q.bindTo] = {
                model: q.model,
                action: q.operation,
                where: q.parameters || {}
             };
          }
       }
    }

    // Phase 6 Graph Execution
    const aggregatedContext: Record<string, any> = { url: urlParams };
    const resultPayload: Record<string, any> = {};
    
    // Evaluate sequentially so subsequent nodes can depend on previous ones via {{nodeName.field}}
    for (const [key, config] of Object.entries(viewConfig as Record<string, any>)) {
       let model = config.model;
       const action = config.action || 'findMany';
       if (!model) continue;

       // Phase 12 Model Resolution: Use actual physical names (e.g. Employee vs spk_tenant_Employee)
       model = await resolvePhysicalModelName(appIdBinding, model);

       const modelDelegate = (prisma as any)[model.toLowerCase()];
       if (!modelDelegate || !modelDelegate[action]) {
         console.warn(`[ViewGraph] Target Model or Action invalid for node ${key}`);
         continue;
       }

       // Interpolate query arguments dynamically
       const interpolatedArgs = interpolateJSON({
         where: config.where,
         include: config.include,
         select: config.select,
         take: config.take,
         skip: config.skip,
         orderBy: config.orderBy
       }, aggregatedContext);

       const queryOptions: any = {};
       for (const prop in interpolatedArgs) {
         if (interpolatedArgs[prop] !== undefined) queryOptions[prop] = interpolatedArgs[prop];
       }

       let nodeData = null;
       try { 
         nodeData = await modelDelegate[action](queryOptions); 
       } catch (err) { 
         console.warn(`[ViewGraph] Query execution failed for node ${key}:`, err); 
       }
       
       resultPayload[key] = nodeData;
       aggregatedContext[key] = nodeData; 
    }

    return res.json(resultPayload);
  } catch (error) {
    console.error('[CMS View Error]', error);
    res.status(500).json({ error: 'Failed to execute view query' });
  }
});

// Phase 10: Live Data Execution Panel (Admin Setup)
app.post('/admin/cms/evaluate-view', express.json(), async (req, res) => {
  try {
    const { viewConfig, urlParams } = req.body;
    if (!viewConfig || typeof viewConfig !== 'object') {
      return res.json({});
    }

    const aggregatedContext: Record<string, any> = { url: urlParams || {} };
    const resultPayload: Record<string, any> = {};
    
    // Evaluate sequentially
    for (const [key, config] of Object.entries(viewConfig as Record<string, any>)) {
       let model = config.model;
       const action = config.action || 'findMany';
       if (!model) continue;

       if (!SYSTEM_MODELS.includes(model)) {
          // Assume context is admin testing if tenant enforcement isn't strict here, but we will default to generic parsing
          const tenantPrefix = `spk_spoke_template_`.replace(/-/g, '_'); // Fallback for evaluator
          model = `${tenantPrefix}${model.replace(/[^a-zA-Z0-9_]/g, '')}`;
       }

       const modelDelegate = (prisma as any)[model.toLowerCase()];
       if (!modelDelegate || !modelDelegate[action]) {
         continue;
       }

       const interpolatedArgs = interpolateJSON({
         where: config.where,
         include: config.include,
         select: config.select,
         take: config.take,
         skip: config.skip,
         orderBy: config.orderBy
       }, aggregatedContext);

       const queryOptions: any = {};
       for (const prop in interpolatedArgs) {
         if (interpolatedArgs[prop] !== undefined) queryOptions[prop] = interpolatedArgs[prop];
       }

       let nodeData = null;
       try { 
         nodeData = await modelDelegate[action](queryOptions); 
       } catch (err) {}
       
       resultPayload[key] = nodeData;
       aggregatedContext[key] = nodeData; 
    }

    return res.json(resultPayload);
  } catch (error) {
    res.status(500).json({ error: 'Failed to evaluate view config' });
  }
});

// Phase 5.2 Integrations Hub Proxy Simulator -> Live Proxy
app.post('/api/proxy-integration', authProxyMiddleware, async (req, res) => {
  try {
    const connectorId = req.headers['x-integration-connector-id'] as string;
    if (!connectorId) {
      return res.status(400).json({ error: "No Connector ID provided in headers" });
    }

    // 1. Fetch Connector and mapping
    const connector = await (prisma as any).integrationConnector.findUnique({
      where: { id: connectorId },
      include: { environments: true }
    });

    if (!connector || connector.environments.length === 0) {
      return res.status(404).json({ error: "Connector or environment mapping not found" });
    }

    const mapping = connector.environments[0];
    let secretValue = null;

    // 2. Fetch from Built-in Vault
    if (mapping.vaultSecretRef) {
      const secret = await (prisma as any).systemSetting.findUnique({
        where: { key: mapping.vaultSecretRef }
      });
      if (secret) {
        secretValue = secret.value;
      }
    }

    // 3. Prepare headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((mapping.staticHeaders as any) || {})
    };

    if (secretValue) {
      if (connector.authType === 'BEARER_TOKEN' || connector.authType === 'OAUTH') {
        headers['Authorization'] = `Bearer ${secretValue}`;
      } else if (connector.authType === 'API_KEY') {
        headers['x-api-key'] = secretValue;
      } else if (connector.authType === 'BASIC') {
        headers['Authorization'] = `Basic ${Buffer.from(secretValue).toString('base64')}`;
      }
    }

    // 4. Construct Destination URL
    const targetPath = req.body.path || '';
    const destinationUrl = `${mapping.baseUrl}${targetPath}`;

    // 5. Execute Live Request
    const response = await axios({
      method: req.body.method || 'POST',
      url: destinationUrl,
      headers,
      data: req.body.payload
    });

    res.json({
      success: true,
      proxyStatus: 'EXECUTED_LIVE',
      destination: destinationUrl,
      data: response.data
    });

  } catch (error: any) {
    res.status(502).json({
      success: false,
      proxyStatus: 'FAILED',
      error: error.response?.data || error.message
    });
  }
});

// Phase 5.2 Test Runner explicit binding bypassing TypeScript CLI errors
app.get('/api/test-proxy-injector', async (req, res) => {
   try {
     const connector = await (prisma as any).integrationConnector.create({
       data: { name: 'Stripe Global Sandbox', provider: 'stripe', authType: 'BEARER_TOKEN' }
     });

     const mapping = await (prisma as any).environmentMapping.create({
       data: { connectorId: connector.id, environment: 'DEVELOPMENT', baseUrl: 'https://api.stripe.com/v1', vaultSecretRef: 'arn:aws:secretsmanager:dev:stripe-sk' }
     });

     const response = await axios.post('http://localhost:11400/api/proxy-integration', { action: "process_refund" }, { headers: { 'x-integration-connector-id': connector.id } });

     await (prisma as any).environmentMapping.delete({ where: { id: mapping.id } });
     await (prisma as any).integrationConnector.delete({ where: { id: connector.id } });

     res.json(response.data);
   } catch(e: any) {
     res.status(500).json({ error: e.message });
   }
});

// Phase 10.3: Edge Asset Image Transcoder Proxy
app.get('/public/assets', async (req, res) => {
  const { url, width, quality } = req.query;
  if (!url || typeof url !== 'string') return res.status(400).send('Missing url param');
  
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch remote asset');
    
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    let transform = sharp(buffer);
    
    if (width) {
       transform = transform.resize(parseInt(width as string), null, { withoutEnlargement: true });
    }
    
    const webpBuffer = await transform
      .webp({ quality: parseInt((quality as string) || '80') })
      .toBuffer();
      
    res.set('Content-Type', 'image/webp');
    res.set('Cache-Control', 'public, max-age=31536000');
    res.send(webpBuffer);
  } catch (err) {
    console.error('Edge Asset Proxy Error:', err);
    res.status(500).send('Failed to optimize asset at edge.');
  }
});

// Deprecated root health format (Phase 6 upgrade in place)
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', service: 'appsimple-api-gateway' });
});

// Global Error Handler MUST be the last middleware
app.use(errorHandler);

// --- Background Workers ---
SyncWorkerService.start();
CronDaemonService.initialize();
import { BackgroundWorkerService } from './services/background-worker.service';
BackgroundWorkerService.initialize();

// --- Create shared HTTP server and attach Socket.io ---
const server = http.createServer(app);
initializeWebSockets(server);

// --- Start Server ---
server.listen(PORT, () => {
  console.log(`🚀 API Gateway running securely on http://localhost:${PORT}`);
});
// restart
