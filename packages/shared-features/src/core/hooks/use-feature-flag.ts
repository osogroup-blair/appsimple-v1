import { useSpokeModules } from '../contexts/spoke-provider';

/**
 * Hook to check if a feature flag is enabled.
 * 
 * Usage:
 * ```tsx
 * const isBetaChatEnabled = useFeatureFlag('beta-ai-chat');
 * if (isBetaChatEnabled) { ... }
 * ```
 */
export function useFeatureFlag(key: string): boolean {
  const { isFeatureFlagEnabled } = useSpokeModules();
  return isFeatureFlagEnabled(key);
}

/**
 * Hook to get all feature flags as a flat key→boolean map.
 * 
 * Usage:
 * ```tsx
 * const flags = useFeatureFlags();
 * if (flags['beta-ai-chat']) { ... }
 * ```
 */
export function useFeatureFlags(): Record<string, boolean> {
  const { flags } = useSpokeModules();
  return flags;
}
