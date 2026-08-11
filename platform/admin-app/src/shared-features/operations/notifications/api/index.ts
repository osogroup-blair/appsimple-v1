import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../core/providers/auth-provider';

export function useTemplates() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['notifications', 'templates'],
    queryFn: async () => {
      const res = await fetch('/api/admin/notifications/templates', {
        headers: { 'x-app-source': 'admin-app',  Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch templates');
      const data = await res.json();
      return data.data;
    }
  });
}

export function useTelemetryLogs() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['notifications', 'logs'],
    queryFn: async () => {
      const res = await fetch('/api/admin/notifications/logs', {
        headers: { 'x-app-source': 'admin-app',  Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch logs');
      const data = await res.json();
      return data.data;
    }
  });
}

export function useSaveTemplate() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id?: string, payload: any }) => {
      const url = id ? `/api/admin/notifications/templates/${id}` : '/api/admin/notifications/templates';
      const method = id ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'x-app-source': 'admin-app', 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to save template');
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', 'templates'] });
    }
  });
}

export function useSendTest() {
  const { token } = useAuth();
  return useMutation({
    mutationFn: async (payload: { templateName: string, recipient: string, variables: any }) => {
      const res = await fetch('/api/admin/notifications/test', {
        method: 'POST',
        headers: { 'x-app-source': 'admin-app', 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Test failed to send');
      return data;
    }
  });
}
