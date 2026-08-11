import React from 'react';
import { useSpokeModules } from '../contexts/spoke-provider';

export interface PlanGateProps {
  /** Minimum plan tier required (0=Free, 1=Starter, 2=Pro, 3=Enterprise) */
  minTier: number;
  /** Content to render when the plan requirement is met */
  children: React.ReactNode;
  /** Optional fallback — shown when the plan is insufficient */
  fallback?: React.ReactNode;
}

/**
 * Conditionally renders children based on the tenant's plan tier.
 * 
 * Usage:
 * ```tsx
 * <PlanGate minTier={2} fallback={<UpgradePrompt plan="Pro" />}>
 *   <AdvancedAnalytics />
 * </PlanGate>
 * ```
 */
export const PlanGate: React.FC<PlanGateProps> = ({ minTier, children, fallback }) => {
  const { plan, isLoading } = useSpokeModules();

  if (isLoading) return null;

  // No plan set → treat as free (tier 0)
  const currentTier = plan?.tier ?? 0;

  if (currentTier < minTier) {
    if (fallback !== undefined) return <>{fallback}</>;
    return null;
  }

  return <>{children}</>;
};
