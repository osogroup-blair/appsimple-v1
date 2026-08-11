import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export function useTenants() {
  return useQuery({
    queryKey: ['tenants'],
    queryFn: async () => {
      const res = await fetch('/api/admin/tenants', {
        headers: { 'x-tenant-source': 'admin-app',  Authorization: `Bearer ${localStorage.getItem('admin-token') || localStorage.getItem('auth_token')}` }
      });
      const data = await res.json();
      return data.tenants;
    }
  });
}

export function useUpdateTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, defaultRoleId, description, name, stripeCustomerId }: { id: string, defaultRoleId?: string, description?: string, name?: string, stripeCustomerId?: string }) => {
      const res = await fetch(`/api/admin/tenants/${id}`, {
        method: 'PATCH',
        headers: { 'x-tenant-source': 'admin-app', 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('admin-token') || localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({ defaultRoleId, description, name, stripeCustomerId })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update tenant payload');
      return json.tenant;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
    }
  });
}

export function useCreateTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ name, description }: { name: string, description?: string }) => {
      const res = await fetch('/api/admin/tenants', {
        method: 'POST',
        headers: { 'x-tenant-source': 'admin-app', 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('admin-token') || localStorage.getItem('auth_token')}` },
        body: JSON.stringify({ name, description })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to provision tenant');
      return json.tenant;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tenants'] })
  });
}

export function useDeleteTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/tenants/${id}`, {
        method: 'DELETE',
        headers: { 'x-tenant-source': 'admin-app', Authorization: `Bearer ${localStorage.getItem('admin-token') || localStorage.getItem('auth_token')}` }
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to delete tenant');
      return json.success;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tenants'] })
  });
}

export function useToggleTenantSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, applicationId, action }: { id: string, applicationId: string, action: 'CONNECT' | 'DISCONNECT' }) => {
      const res = await fetch(`/api/admin/tenants/${id}/subscriptions`, {
        method: 'POST',
        headers: { 'x-tenant-source': 'admin-app', 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('admin-token') || localStorage.getItem('auth_token')}` },
        body: JSON.stringify({ applicationId, action })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to toggle subscription');
      return json.success;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
    }
  });
}

// Bulk Map Users to Applications via Tenant boundary
export function useBulkAssignTenantAppAccess() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, userIds, applicationId, roleId }: { id: string; userIds: string[]; applicationId: string; roleId: string }) => {
      const response = await fetch(`/api/admin/tenants/${id}/bulk-app-access`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('admin-token') || localStorage.getItem('auth_token')}` },
        body: JSON.stringify({ userIds, applicationId, roleId }),
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to bulk-assign application access');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["iam-users"] });
    },
  });
}
