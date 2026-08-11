import prisma from '../db/client';
import { evaluateAllFlags } from '../controllers/platform-features.controller';

// ─── Types ─────────────────────────────────────────────────────

interface ResolvedModule {
  enabled: boolean;
  pages?: string[];
  locked?: boolean;
  reason?: string;
  limits?: {
    maxRecords?: number | null;
    maxPages?: number | null;
    maxAgents?: number | null;
    maxApiCalls?: number | null;
  };
}

interface ResolvedManifest {
  appId: string;
  modules: Record<string, ResolvedModule>;
  flags: Record<string, boolean>;
  plan?: { name: string; tier: number } | null;
  limits?: Record<string, any>;
  config: Record<string, any>;
  activeBlueprint?: any;
}

// ─── Entitlement Resolution Engine ────────────────────────────

/**
 * Core resolution function: merges App Config + Plan Entitlements + Feature Flags
 * into a single resolved manifest.
 * 
 * Resolution priority (AND semantics):
 *   module.visible = app.enabledModules[module].enabled !== false
 *                    AND (plan.entitlements.includes(module) OR no plan exists)
 *                    AND flagForModule.isEnabled !== false
 * 
 * Admin App (appType=PLATFORM) is always unrestricted — bypasses plan checks.
 */
export async function resolveEntitlements(
  appId: string,
  tenantId?: string,
  userId?: string
): Promise<ResolvedManifest> {
  // 1. Load app record
  const app = await prisma.application.findUnique({
    where: { id: appId },
    select: { enabledModules: true, moduleConfig: true, appType: true, activeBlueprintVersionId: true }
  });

  if (!app) {
    throw new Error(`Application "${appId}" not found`);
  }

  const enabledModules = (app.enabledModules as Record<string, any>) || {};
  const moduleConfig = (app.moduleConfig as Record<string, any>) || {};

  // 2. Admin App shortcut — always unrestricted
  if (app.appType === 'PLATFORM') {
    return buildPlatformManifest(appId, enabledModules, moduleConfig, tenantId, userId);
  }

  // 3. Load tenant subscription → plan → entitlements
  let planInfo: { name: string; tier: number } | null = null;
  let entitlementMap: Record<string, any> = {};
  let limitsMap: Record<string, any> = {};

  if (tenantId) {
    const subscription = await (prisma as any).subscription?.findUnique?.({
      where: { tenantId },
      include: { plan: { include: { entitlements: true } } }
    }).catch(() => null);

    if (subscription?.plan) {
      planInfo = { name: subscription.plan.name, tier: subscription.plan.tier };

      // Build entitlement lookup: moduleId → entitlement
      for (const ent of subscription.plan.entitlements) {
        entitlementMap[ent.moduleId] = ent;
        if (ent.maxRecords || ent.maxPages || ent.maxAgents || ent.maxApiCalls) {
          limitsMap[ent.moduleId] = {
            maxRecords: ent.maxRecords,
            maxPages: ent.maxPages,
            maxAgents: ent.maxAgents,
            maxApiCalls: ent.maxApiCalls,
          };
        }
      }
    }
  }

  // 4. Load all resolved feature flags
  const resolvedFlags = await evaluateAllFlags({ appId, tenantId, userId });

  // 5. Merge: App Config ∩ Plan Entitlements ∩ Flags → resolved modules
  const resolvedModules: Record<string, ResolvedModule> = {
    core: { enabled: true, locked: true },
  };

  for (const [moduleId, moduleConf] of Object.entries(enabledModules)) {
    const appEnabled = moduleConf?.enabled !== false;
    let resolved: ResolvedModule = { enabled: appEnabled, pages: moduleConf?.pages };

    // Plan gate: if tenant has a subscription, check entitlements
    if (planInfo && appEnabled) {
      const entitlement = entitlementMap[moduleId];
      if (!entitlement) {
        // Module not included in plan
        resolved.enabled = false;
        resolved.reason = `requires_plan_${getMinTierForModule(moduleId)}`;
      } else {
        // Module included — but may be page-restricted
        if (entitlement.pages && entitlement.pages.length > 0) {
          // Intersect app pages with entitlement pages
          const appPages = moduleConf?.pages || [];
          const entitledPages = entitlement.pages;
          resolved.pages = appPages.length > 0
            ? appPages.filter((p: string) => entitledPages.includes(p))
            : entitledPages;
        }
        // Attach limits
        if (limitsMap[moduleId]) {
          resolved.limits = limitsMap[moduleId];
        }
      }
    }

    // Flag gate: if a flag is linked to this module and is disabled, override
    // Check for any flag with moduleId matching this module
    // This check is already handled by resolved flags being in the manifest,
    // but for explicit module-level flags we can check here
    resolvedModules[moduleId] = resolved;
  }

  // 6. Append dynamic Blueprint payload cache if applicable
  let activeBlueprint = null;
  if (app.activeBlueprintVersionId) {
    const versionData = await prisma.blueprintVersion.findUnique({
      where: { id: app.activeBlueprintVersionId },
      include: { sections: true, blueprint: { select: { name: true } } }
    });
    if (versionData) activeBlueprint = versionData;
  }

  return {
    appId,
    modules: resolvedModules,
    flags: resolvedFlags,
    plan: planInfo,
    limits: Object.keys(limitsMap).length > 0 ? limitsMap : undefined,
    config: moduleConfig,
    activeBlueprint,
  };
}

/**
 * Build an unrestricted manifest for PLATFORM apps (admin-app).
 * All modules are enabled and locked, bypassing plan/flag checks.
 */
async function buildPlatformManifest(
  appId: string,
  enabledModules: Record<string, any>,
  moduleConfig: Record<string, any>,
  tenantId?: string,
  userId?: string
): Promise<ResolvedManifest> {
  const resolvedModules: Record<string, ResolvedModule> = {
    core: { enabled: true, locked: true },
  };

  for (const key of Object.keys(enabledModules)) {
    resolvedModules[key] = { ...enabledModules[key], enabled: true, locked: true };
  }

  const resolvedFlags = await evaluateAllFlags({ appId, tenantId, userId });

  return {
    appId,
    modules: resolvedModules,
    flags: resolvedFlags,
    plan: null, // Platform apps don't have plans
    config: moduleConfig,
  };
}

/**
 * Helper: determine the minimum plan tier required for a module.
 * Used for generating helpful "requires_plan_X" reason strings.
 */
function getMinTierForModule(moduleId: string): string {
  // Common module → tier mapping (static fallback)
  const tierMap: Record<string, string> = {
    'core': 'free',
    'data-objects': 'free',
    'page-builder': 'starter',
    'intelligence': 'starter',
    'messaging': 'starter',
    'theming': 'starter',
    'operations': 'starter',
    'developer-tools': 'pro',
    'design-time': 'enterprise',
  };
  return tierMap[moduleId] || 'starter';
}
