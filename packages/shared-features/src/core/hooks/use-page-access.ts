import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../providers/auth-provider';

export type PageAccessLevel = 'ALLOW' | 'DENY' | 'HIDDEN';

export interface PageAccessMap {
  [moduleId: string]: {
    [pageId: string]: PageAccessLevel;
  };
}

/**
 * Hook to fetch the current user's resolved page access rules.
 * Returns a map: { moduleId: { pageId: "ALLOW" | "DENY" | "HIDDEN" } }
 */
export function usePageAccessRules() {
  const { token } = useAuth();

  return useQuery<PageAccessMap>({
    queryKey: ['page-access-resolve'],
    queryFn: async () => {
      const res = await fetch('/api/platform/access/resolve', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) return {};
      const data = await res.json();
      return data.data || {};
    },
    enabled: !!token,
    staleTime: 60_000, // Cache for 1 minute
  });
}

/**
 * Check if the current user has access to a specific page.
 * 
 * Default behavior (no rule = ALLOW):
 * - If no PageAccessRule exists for this module/page, the user can access it.
 * - If a DENY or HIDDEN rule exists, access is blocked.
 * 
 * Usage:
 * ```tsx
 * const { hasAccess, isHidden, isLoading } = useHasPageAccess('intelligence', 'agents');
 * ```
 */
export function useHasPageAccess(moduleId: string, pageId: string) {
  const { data: accessMap, isLoading } = usePageAccessRules();

  if (isLoading || !accessMap) {
    return { hasAccess: true, isHidden: false, isLoading };
  }

  const moduleRules = accessMap[moduleId];
  if (!moduleRules) {
    return { hasAccess: true, isHidden: false, isLoading: false };
  }

  const access = moduleRules[pageId];
  if (!access || access === 'ALLOW') {
    return { hasAccess: true, isHidden: false, isLoading: false };
  }

  return {
    hasAccess: false,
    isHidden: access === 'HIDDEN',
    isLoading: false,
  };
}

/**
 * Batch check — returns a filtered list of pages the user can access.
 * 
 * Usage:
 * ```tsx
 * const visiblePages = useFilteredPages('intelligence', ['agents', 'workflows', 'actions']);
 * // Returns: [{ pageId: 'agents', access: 'ALLOW' }, { pageId: 'actions', access: 'ALLOW' }]
 * ```
 */
export function useFilteredPages(moduleId: string, pageIds: string[]) {
  const { data: accessMap, isLoading } = usePageAccessRules();

  if (isLoading || !accessMap) {
    return { pages: pageIds.map(p => ({ pageId: p, access: 'ALLOW' as PageAccessLevel })), isLoading };
  }

  const moduleRules = accessMap[moduleId] || {};

  const pages = pageIds
    .map(pageId => ({
      pageId,
      access: (moduleRules[pageId] || 'ALLOW') as PageAccessLevel,
    }))
    .filter(p => p.access !== 'HIDDEN'); // HIDDEN pages are removed entirely

  return { pages, isLoading: false };
}
