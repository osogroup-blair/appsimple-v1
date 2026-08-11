import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export function useApplications() {
  return useQuery({
    queryKey: ['applications'],
    queryFn: async () => {
      const res = await fetch('/api/admin/applications', {
        headers: { 'x-tenant-source': 'admin-app', Authorization: `Bearer ${localStorage.getItem('admin-token') || localStorage.getItem('auth_token')}` }
      });
      const data = await res.json();
      return data.applications;
    }
  });
}

export function useToggleApplicationModule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, moduleId, enabled }: { id: string; moduleId: string; enabled: boolean }) => {
      const res = await fetch(`/api/admin/applications/${id}/modules/${moduleId}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'x-tenant-source': 'admin-app', 
          Authorization: `Bearer ${localStorage.getItem('admin-token') || localStorage.getItem('auth_token')}` 
        },
        body: JSON.stringify({ enabled })
      });
      if (!res.ok) throw new Error('Failed to toggle module');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    }
  });
}

export function useUpdateApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, enabledModules }: { id: string; enabledModules: Record<string, any> }) => {
      const res = await fetch(`/api/admin/applications/${id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'x-tenant-source': 'admin-app', 
          Authorization: `Bearer ${localStorage.getItem('admin-token') || localStorage.getItem('auth_token')}` 
        },
        body: JSON.stringify({ enabledModules })
      });
      if (!res.ok) throw new Error('Failed to update application');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    }
  });
}

export function useToggleApplicationPage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, moduleId, pageId, enabled }: { id: string; moduleId: string; pageId: string; enabled: boolean }) => {
      const res = await fetch(`/api/admin/applications/${id}/modules/${moduleId}/pages/${pageId}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'x-tenant-source': 'admin-app', 
          Authorization: `Bearer ${localStorage.getItem('admin-token') || localStorage.getItem('auth_token')}` 
        },
        body: JSON.stringify({ enabled })
      });
      if (!res.ok) throw new Error('Failed to toggle application page');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    }
  });
}
