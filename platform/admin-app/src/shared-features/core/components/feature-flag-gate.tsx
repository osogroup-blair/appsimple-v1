import React from 'react';
import { useSpokeModules } from '../contexts/spoke-provider';

export interface FeatureFlagGateProps {
  /** The feature flag key to check, e.g. "beta-ai-chat" */
  flag: string;
  /** Content to render when the flag is enabled */
  children: React.ReactNode;
  /** Optional fallback to render when the flag is disabled (defaults to nothing) */
  fallback?: React.ReactNode;
}

/**
 * Conditionally renders children based on whether a feature flag is enabled.
 * 
 * Usage:
 * ```tsx
 * <FeatureFlagGate flag="beta-ai-chat" fallback={<ComingSoonBanner />}>
 *   <AiChatWidget />
 * </FeatureFlagGate>
 * ```
 */
export const FeatureFlagGate: React.FC<FeatureFlagGateProps> = ({ 
  flag, 
  children, 
  fallback 
}) => {
  const { isFeatureFlagEnabled, isLoading } = useSpokeModules();

  if (isLoading) {
    return null;
  }

  if (!isFeatureFlagEnabled(flag)) {
    if (fallback !== undefined) return <>{fallback}</>;
    return null;
  }

  return <>{children}</>;
};
