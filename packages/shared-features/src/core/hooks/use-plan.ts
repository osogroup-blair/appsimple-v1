import { useSpokeModules } from '../contexts/spoke-provider';
import type { PlanInfo } from '../../spoke-config';

/**
 * Hook to get the current tenant's plan info.
 * 
 * Usage:
 * ```tsx
 * const plan = usePlan();
 * if (plan?.tier >= 2) { // Pro or higher }
 * ```
 */
export function usePlan(): PlanInfo | null {
  const { plan } = useSpokeModules();
  return plan;
}

/**
 * Hook to get usage limits for a specific module.
 * 
 * Usage:
 * ```tsx
 * const limits = useModuleLimits('intelligence');
 * if (limits?.maxAgents) { showAgentCounter(limits.maxAgents); }
 * ```
 */
export function useModuleLimits(moduleId: string): Record<string, any> | null {
  const { getModuleLimits } = useSpokeModules();
  return getModuleLimits(moduleId);
}

/**
 * Helper: get the display label for a plan tier.
 */
export function getPlanLabel(tier: number): string {
  const labels: Record<number, string> = {
    0: 'Free',
    1: 'Starter',
    2: 'Pro',
    3: 'Enterprise',
  };
  return labels[tier] || `Tier ${tier}`;
}
