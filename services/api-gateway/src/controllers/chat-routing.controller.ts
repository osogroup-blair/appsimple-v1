import { Request, Response } from 'express';
import prisma from '../db/client';

/**
 * GET /api/chat/resolve-agent?route=...&pageId=...
 * 
 * Hybrid resolution logic:
 *  1. If pageId provided → check Page.chatAgentId (CMS path)
 *  2. Fall back to PageAgentRoute table → match routePattern (longest/highest-priority wins)
 *  3. Returns agent info or null
 */
export async function resolveAgent(req: Request, res: Response) {
  try {
    const { route, pageId } = req.query as { route?: string; pageId?: string };

    // Path 1: CMS Page has a directly assigned chat agent
    if (pageId) {
      const page = await prisma.page.findUnique({
        where: { id: pageId },
        include: { chatAgent: true }
      });

      if (page?.chatAgent && page.chatAgent.isActive) {
        return res.json({
          agentId: page.chatAgent.id,
          agentName: page.chatAgent.name,
          provider: page.chatAgent.provider,
          model: page.chatAgent.model,
          source: 'page'
        });
      }
    }

    // Path 2: Route-pattern matching from PageAgentRoute table
    if (route) {
      const allRoutes = await prisma.pageAgentRoute.findMany({
        where: { isActive: true },
        include: { agent: true },
        orderBy: { priority: 'desc' }
      });

      for (const r of allRoutes) {
        if (matchRoutePattern(r.routePattern, route)) {
          if (r.agent.isActive) {
            return res.json({
              agentId: r.agent.id,
              agentName: r.agent.name,
              provider: r.agent.provider,
              model: r.agent.model,
              source: 'route'
            });
          }
        }
      }
    }

    // Path 3: Fall back to System Default Agent
    const defaultAgent = await prisma.aiAgent.findFirst({
      where: { isSystemDefault: true, isActive: true },
    });

    if (defaultAgent) {
      return res.json({
        agentId: defaultAgent.id,
        agentName: defaultAgent.name,
        provider: defaultAgent.provider,
        model: defaultAgent.model,
        source: 'system'
      });
    }

    // No agent found anywhere
    return res.json(null);
  } catch (error: any) {
    console.error('[Chat Routing] Resolve agent error:', error.message);
    res.status(500).json({ error: 'Failed to resolve chat agent' });
  }
}

/**
 * Simple glob-style route pattern matching.
 * Supports trailing `*` wildcards:
 *   "/admin/dashboards/*" matches "/admin/dashboards/health"
 *   "/admin/site-structure/pages/*" matches "/admin/site-structure/pages/abc-123"
 *   "/admin/dashboards" matches exactly "/admin/dashboards"
 */
function matchRoutePattern(pattern: string, route: string): boolean {
  if (pattern === route) return true;
  
  if (pattern.endsWith('/*')) {
    const prefix = pattern.slice(0, -2);
    if (route === prefix || route.startsWith(prefix + '/')) return true;
  } else if (pattern.endsWith('*')) {
    const prefix = pattern.slice(0, -1);
    if (route.startsWith(prefix)) return true;
  }

  // Support for dynamic segments like :id
  if (pattern.includes(':')) {
    const regexPattern = pattern.replace(/:[a-zA-Z0-9_]+/g, '[^/]+');
    const regex = new RegExp('^' + regexPattern + '$');
    if (regex.test(route)) return true;
  }

  return false;
}

// ─── CRUD for PageAgentRoute (Admin Management) ────────────────────────────

export async function listPageAgentRoutes(req: Request, res: Response) {
  try {
    const routes = await prisma.pageAgentRoute.findMany({
      include: { agent: { select: { id: true, name: true, provider: true, model: true } } },
      orderBy: { priority: 'desc' }
    });
    res.json(routes);
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to list page agent routes' });
  }
}

export async function createPageAgentRoute(req: Request, res: Response) {
  try {
    const { routePattern, agentId, priority, isActive, metadata } = req.body;
    if (!routePattern || !agentId) {
      return res.status(400).json({ error: 'routePattern and agentId are required' });
    }

    const route = await prisma.pageAgentRoute.create({
      data: {
        routePattern,
        agentId,
        priority: priority ?? 0,
        isActive: isActive ?? true,
        metadata: metadata ?? null
      },
      include: { agent: { select: { id: true, name: true, provider: true, model: true } } }
    });
    res.status(201).json(route);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'A route with this pattern already exists' });
    }
    res.status(500).json({ error: 'Failed to create page agent route' });
  }
}

export async function updatePageAgentRoute(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { routePattern, agentId, priority, isActive, metadata } = req.body;

    const route = await prisma.pageAgentRoute.update({
      where: { id },
      data: {
        ...(routePattern !== undefined && { routePattern }),
        ...(agentId !== undefined && { agentId }),
        ...(priority !== undefined && { priority }),
        ...(isActive !== undefined && { isActive }),
        ...(metadata !== undefined && { metadata })
      },
      include: { agent: { select: { id: true, name: true, provider: true, model: true } } }
    });
    res.json(route);
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to update page agent route' });
  }
}

export async function deletePageAgentRoute(req: Request, res: Response) {
  try {
    const { id } = req.params;
    await prisma.pageAgentRoute.delete({ where: { id } });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to delete page agent route' });
  }
}
