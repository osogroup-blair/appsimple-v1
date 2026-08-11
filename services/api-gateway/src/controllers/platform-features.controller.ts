import { Request, Response, NextFunction } from 'express';
import prisma from '../db/client';
import crypto from 'crypto';

// ─── Flag Evaluation Engine ────────────────────────────────────

interface FlagEvaluationContext {
  appId?: string;
  tenantId?: string;
  userId?: string;
}

interface FlagEvaluationResult {
  enabled: boolean;
  reason: string;
}

export function evaluateFlag(
  flag: any,
  context: FlagEvaluationContext
): FlagEvaluationResult {
  // 1. Master toggle
  if (!flag.enabled) {
    return { enabled: false, reason: 'master_disabled' };
  }

  // 2. Schedule: not started yet
  if (flag.startsAt && new Date() < new Date(flag.startsAt)) {
    return { enabled: false, reason: 'not_started' };
  }

  // 3. Schedule: expired
  if (flag.expiresAt && new Date() > new Date(flag.expiresAt)) {
    return { enabled: false, reason: 'expired' };
  }

  // 4. Scope: APP targeting
  if (flag.scope === 'APP' && flag.targetAppIds.length > 0 && context.appId) {
    if (!flag.targetAppIds.includes(context.appId)) {
      return { enabled: false, reason: 'app_not_targeted' };
    }
  }

  // 5. Scope: TENANT targeting
  if (flag.scope === 'TENANT' && flag.targetTenantIds.length > 0 && context.tenantId) {
    if (!flag.targetTenantIds.includes(context.tenantId)) {
      return { enabled: false, reason: 'tenant_not_targeted' };
    }
  }

  // 6. Scope: USER targeting
  if (flag.scope === 'USER' && flag.targetUserIds.length > 0 && context.userId) {
    if (!flag.targetUserIds.includes(context.userId)) {
      return { enabled: false, reason: 'user_not_targeted' };
    }
  }

  // 7. Rollout percentage
  if (flag.rolloutPercent < 100) {
    const seed = context.userId || context.tenantId || context.appId || 'default';
    const hash = crypto.createHash('md5').update(`${flag.key}:${seed}`).digest('hex');
    const bucket = parseInt(hash.substring(0, 8), 16) % 100;
    if (bucket >= flag.rolloutPercent) {
      return { enabled: false, reason: 'rollout_excluded' };
    }
  }

  return { enabled: true, reason: 'enabled' };
}

/**
 * Evaluate all flags for a given context and return a flat key→boolean map
 */
export async function evaluateAllFlags(context: FlagEvaluationContext): Promise<Record<string, boolean>> {
  const flags = await prisma.featureFlag.findMany();
  const result: Record<string, boolean> = {};
  for (const flag of flags) {
    const evaluation = evaluateFlag(flag, context);
    result[flag.key] = evaluation.enabled;
  }
  return result;
}

// ─── CRUD Endpoints ────────────────────────────────────────────

export const listFlags = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { scope, tag } = req.query;

    const where: any = {};
    if (scope) where.scope = scope;
    if (tag) where.tags = { has: tag as string };

    const flags = await prisma.featureFlag.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });

    return res.json({ success: true, data: flags });
  } catch (error) {
    next(error);
  }
};

export const getFlag = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const flag = await prisma.featureFlag.findUnique({ where: { id } });
    if (!flag) {
      return res.status(404).json({ success: false, error: 'Feature flag not found' });
    }

    return res.json({ success: true, data: flag });
  } catch (error) {
    next(error);
  }
};

export const createFlag = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      key, name, description, scope, enabled,
      rolloutPercent, targetAppIds, targetTenantIds, targetUserIds,
      startsAt, expiresAt, tags, moduleId, pageId
    } = req.body;

    if (!key || !name) {
      return res.status(400).json({ success: false, error: 'key and name are required' });
    }

    // Validate unique key
    const existing = await prisma.featureFlag.findUnique({ where: { key } });
    if (existing) {
      return res.status(409).json({ success: false, error: `Flag with key "${key}" already exists` });
    }

    const flag = await prisma.featureFlag.create({
      data: {
        key,
        name,
        description: description || null,
        scope: scope || 'GLOBAL',
        enabled: enabled ?? false,
        rolloutPercent: rolloutPercent ?? 100,
        targetAppIds: targetAppIds || [],
        targetTenantIds: targetTenantIds || [],
        targetUserIds: targetUserIds || [],
        startsAt: startsAt ? new Date(startsAt) : null,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        tags: tags || [],
        moduleId: moduleId || null,
        pageId: pageId || null,
      }
    });

    return res.status(201).json({ success: true, data: flag });
  } catch (error) {
    next(error);
  }
};

export const updateFlag = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const existing = await prisma.featureFlag.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Feature flag not found' });
    }

    const {
      key, name, description, scope, enabled,
      rolloutPercent, targetAppIds, targetTenantIds, targetUserIds,
      startsAt, expiresAt, tags, moduleId, pageId
    } = req.body;

    const data: any = {};
    if (key !== undefined) data.key = key;
    if (name !== undefined) data.name = name;
    if (description !== undefined) data.description = description;
    if (scope !== undefined) data.scope = scope;
    if (enabled !== undefined) data.enabled = enabled;
    if (rolloutPercent !== undefined) data.rolloutPercent = rolloutPercent;
    if (targetAppIds !== undefined) data.targetAppIds = targetAppIds;
    if (targetTenantIds !== undefined) data.targetTenantIds = targetTenantIds;
    if (targetUserIds !== undefined) data.targetUserIds = targetUserIds;
    if (startsAt !== undefined) data.startsAt = startsAt ? new Date(startsAt) : null;
    if (expiresAt !== undefined) data.expiresAt = expiresAt ? new Date(expiresAt) : null;
    if (tags !== undefined) data.tags = tags;
    if (moduleId !== undefined) data.moduleId = moduleId;
    if (pageId !== undefined) data.pageId = pageId;

    const flag = await prisma.featureFlag.update({
      where: { id },
      data
    });

    return res.json({ success: true, data: flag });
  } catch (error) {
    next(error);
  }
};

export const deleteFlag = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const existing = await prisma.featureFlag.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Feature flag not found' });
    }

    await prisma.featureFlag.delete({ where: { id } });

    return res.json({ success: true, data: { id } });
  } catch (error) {
    next(error);
  }
};

export const evaluateFlagEndpoint = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { appId, tenantId, userId, key } = req.body;

    if (!key) {
      return res.status(400).json({ success: false, error: 'key is required' });
    }

    const flag = await prisma.featureFlag.findUnique({ where: { key } });
    if (!flag) {
      return res.status(404).json({ success: false, error: `Flag "${key}" not found` });
    }

    const result = evaluateFlag(flag, { appId, tenantId, userId });

    return res.json({ success: true, data: { key, ...result } });
  } catch (error) {
    next(error);
  }
};

// ─── Plan CRUD ─────────────────────────────────────────────────

export const listPlans = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const plans = await (prisma as any).plan.findMany({
      include: { entitlements: true, _count: { select: { subscriptions: true } } },
      orderBy: { tier: 'asc' }
    });
    return res.json({ success: true, data: plans });
  } catch (error) {
    next(error);
  }
};

export const getPlan = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const plan = await (prisma as any).plan.findUnique({
      where: { id: req.params.id },
      include: { entitlements: true, _count: { select: { subscriptions: true } } }
    });
    if (!plan) return res.status(404).json({ success: false, error: 'Plan not found' });
    return res.json({ success: true, data: plan });
  } catch (error) {
    next(error);
  }
};

export const createPlan = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, tier, description, monthlyPrice, yearlyPrice, isPublic, providerPriceIds, entitlements } = req.body;
    if (!name || tier === undefined) {
      return res.status(400).json({ success: false, error: 'name and tier are required' });
    }

    const plan = await (prisma as any).plan.create({
      data: {
        name,
        tier,
        description: description || null,
        monthlyPrice: monthlyPrice || 0,
        yearlyPrice: yearlyPrice || 0,
        isPublic: isPublic ?? true,
        providerPriceIds: providerPriceIds || {},
        entitlements: entitlements ? {
          create: entitlements.map((e: any) => ({
            moduleId: e.moduleId,
            pages: e.pages || [],
            maxRecords: e.maxRecords || null,
            maxPages: e.maxPages || null,
            maxAgents: e.maxAgents || null,
            maxApiCalls: e.maxApiCalls || null,
          }))
        } : undefined
      },
      include: { entitlements: true }
    });

    return res.status(201).json({ success: true, data: plan });
  } catch (error) {
    next(error);
  }
};

export const updatePlan = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { name, description, monthlyPrice, yearlyPrice, isPublic, providerPriceIds } = req.body;

    const data: any = {};
    if (name !== undefined) data.name = name;
    if (description !== undefined) data.description = description;
    if (monthlyPrice !== undefined) data.monthlyPrice = monthlyPrice;
    if (yearlyPrice !== undefined) data.yearlyPrice = yearlyPrice;
    if (isPublic !== undefined) data.isPublic = isPublic;
    if (providerPriceIds !== undefined) data.providerPriceIds = providerPriceIds;

    const plan = await (prisma as any).plan.update({
      where: { id },
      data,
      include: { entitlements: true }
    });

    return res.json({ success: true, data: plan });
  } catch (error) {
    next(error);
  }
};

export const deletePlan = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    // Check for active subscriptions
    const subCount = await (prisma as any).subscription.count({ where: { planId: id } });
    if (subCount > 0) {
      return res.status(409).json({ success: false, error: `Cannot delete plan with ${subCount} active subscription(s)` });
    }
    await (prisma as any).plan.delete({ where: { id } });
    return res.json({ success: true, data: { id } });
  } catch (error) {
    next(error);
  }
};

// ─── Entitlement Management ────────────────────────────────────

export const setEntitlements = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id: planId } = req.params;
    const { entitlements } = req.body; // Array of { moduleId, pages?, maxRecords?, maxPages?, maxAgents?, maxApiCalls? }

    if (!Array.isArray(entitlements)) {
      return res.status(400).json({ success: false, error: 'entitlements must be an array' });
    }

    // Delete existing entitlements and recreate (upsert pattern)
    await (prisma as any).featureEntitlement.deleteMany({ where: { planId } });

    const created = await Promise.all(
      entitlements.map((e: any) =>
        (prisma as any).featureEntitlement.create({
          data: {
            planId,
            moduleId: e.moduleId,
            pages: e.pages || [],
            maxRecords: e.maxRecords || null,
            maxPages: e.maxPages || null,
            maxAgents: e.maxAgents || null,
            maxApiCalls: e.maxApiCalls || null,
          }
        })
      )
    );

    return res.json({ success: true, data: created });
  } catch (error) {
    next(error);
  }
};

// ─── Subscription CRUD ─────────────────────────────────────────

export const listSubscriptions = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const subscriptions = await (prisma as any).subscription.findMany({
      include: {
        plan: { select: { id: true, name: true, tier: true } },
        tenant: { select: { id: true, name: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    return res.json({ success: true, data: subscriptions });
  } catch (error) {
    next(error);
  }
};

export const createSubscription = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tenantId, planId, providerType, providerSubId, providerCustomerId, status } = req.body;

    if (!tenantId || !planId) {
      return res.status(400).json({ success: false, error: 'tenantId and planId are required' });
    }

    // Check for existing subscription
    const existing = await (prisma as any).subscription.findUnique({ where: { tenantId } });
    if (existing) {
      // Update existing subscription
      const updated = await (prisma as any).subscription.update({
        where: { tenantId },
        data: {
          planId,
          providerType: providerType || 'manual',
          providerSubId: providerSubId || null,
          providerCustomerId: providerCustomerId || null,
          status: status || 'ACTIVE',
        },
        include: { plan: true, tenant: { select: { id: true, name: true } } }
      });
      return res.json({ success: true, data: updated });
    }

    const subscription = await (prisma as any).subscription.create({
      data: {
        tenantId,
        planId,
        providerType: providerType || 'manual',
        providerSubId: providerSubId || null,
        providerCustomerId: providerCustomerId || null,
        status: status || 'ACTIVE',
      },
      include: { plan: true, tenant: { select: { id: true, name: true } } }
    });

    return res.status(201).json({ success: true, data: subscription });
  } catch (error) {
    next(error);
  }
};

export const updateSubscription = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tenantId } = req.params;
    const { planId, status, cancelAtPeriodEnd, providerType, providerSubId, currentPeriodEnd } = req.body;

    const data: any = {};
    if (planId !== undefined) data.planId = planId;
    if (status !== undefined) data.status = status;
    if (cancelAtPeriodEnd !== undefined) data.cancelAtPeriodEnd = cancelAtPeriodEnd;
    if (providerType !== undefined) data.providerType = providerType;
    if (providerSubId !== undefined) data.providerSubId = providerSubId;
    if (currentPeriodEnd !== undefined) data.currentPeriodEnd = currentPeriodEnd ? new Date(currentPeriodEnd) : null;

    const subscription = await (prisma as any).subscription.update({
      where: { tenantId },
      data,
      include: { plan: true, tenant: { select: { id: true, name: true } } }
    });

    return res.json({ success: true, data: subscription });
  } catch (error) {
    next(error);
  }
};

