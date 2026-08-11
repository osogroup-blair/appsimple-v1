import React from 'react';
import { useHasPageAccess } from '../hooks/use-page-access';

export interface PageAccessGateProps {
  /** Module ID (e.g., "intelligence", "operations") */
  moduleId: string;
  /** Page ID (e.g., "agents", "health") */
  pageId: string;
  /** Content rendered when access is granted */
  children: React.ReactNode;
  /** Optional fallback — rendered when access is denied (not hidden) */
  fallback?: React.ReactNode;
}

/**
 * Controls rendering based on the current user's page-level RBAC rules.
 * 
 * - ALLOW: renders children
 * - DENY: renders fallback (or null)
 * - HIDDEN: renders null (no content or fallback)
 * 
 * Usage:
 * ```tsx
 * <PageAccessGate moduleId="intelligence" pageId="agents" fallback={<AccessDenied />}>
 *   <AgentsPage />
 * </PageAccessGate>
 * ```
 */
export const PageAccessGate: React.FC<PageAccessGateProps> = ({
  moduleId,
  pageId,
  children,
  fallback
}) => {
  const { hasAccess, isHidden, isLoading } = useHasPageAccess(moduleId, pageId);

  // While loading, render nothing to prevent flash
  if (isLoading) return null;

  // HIDDEN: complete suppression — no fallback either
  if (isHidden) return null;

  // DENY: show fallback or nothing
  if (!hasAccess) {
    if (fallback !== undefined) return <>{fallback}</>;
    return null;
  }

  return <>{children}</>;
};
