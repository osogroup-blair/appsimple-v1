import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const authHeaders = () => ({
  'Content-Type': 'application/json',
  'x-tenant-source': 'admin-app',
  Authorization: `Bearer ${localStorage.getItem('admin-token') || localStorage.getItem('auth_token')}`
});

// ─── Types ─────────────────────────────────────────────────────

export interface PageAccessRule {
  id: string;
  roleId: string;
  moduleId: string;
  pageId: string;
  access: 'ALLOW' | 'DENY' | 'HIDDEN';
  appId: string | null;
  role: { id: string; name: string };
  createdAt: string;
}

export interface RoleInfo {
  id: string;
  name: string;
  description: string | null;
}

// ─── Hooks ─────────────────────────────────────────────────────

export function usePageAccessRulesList(roleId?: string) {
  return useQuery<PageAccessRule[]>({
    queryKey: ['page-access-rules', roleId],
    queryFn: async () => {
      const url = roleId
        ? `/api/platform/access/rules?roleId=${roleId}`
        : '/api/platform/access/rules';
      const res = await fetch(url, { headers: authHeaders() });
      if (!res.ok) throw new Error('Failed to fetch page access rules');
      const data = await res.json();
      return data.data;
    }
  });
}

export function useAdminRolesList() {
  return useQuery<RoleInfo[]>({
    queryKey: ['admin-roles-list'],
    queryFn: async () => {
      const res = await fetch('/api/rbac/roles', { headers: authHeaders() });
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : data.data || [];
    }
  });
}

export function useSetPageAccessRules() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ roleId, rules }: { roleId: string; rules: any[] }) => {
      const res = await fetch(`/api/platform/access/roles/${roleId}/rules`, {
        method: 'PUT', headers: authHeaders(), body: JSON.stringify({ rules })
      });
      if (!res.ok) throw new Error('Failed');
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['page-access-rules'] })
  });
}

export function useAddPageAccessRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      const res = await fetch('/api/platform/access/rules', {
        method: 'POST', headers: authHeaders(), body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed');
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['page-access-rules'] })
  });
}

export function useDeletePageAccessRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/platform/access/rules/${id}`, {
        method: 'DELETE', headers: authHeaders()
      });
      if (!res.ok) throw new Error('Failed');
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['page-access-rules'] })
  });
}
