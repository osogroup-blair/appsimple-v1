/**
 * Stub RBAC API — re-exports from admin-app features
 * These are admin-only APIs that shared pages reference.
 * Provides safe fallbacks so shared pages can load in any app context.
 */
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../providers/auth-provider';

export function useRoles() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['rbac', 'roles'],
    queryFn: async () => {
      const res = await fetch('/api/rbac/roles', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!token,
  });
}
