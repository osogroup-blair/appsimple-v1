import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const authHeaders = () => ({
  'Content-Type': 'application/json',
  'x-tenant-source': 'admin-app',
  Authorization: `Bearer ${localStorage.getItem('admin-token') || localStorage.getItem('auth_token')}`
});

export interface FeatureFlag {
  id: string;
  key: string;
  name: string;
  description: string | null;
  scope: 'GLOBAL' | 'APP' | 'TENANT' | 'USER';
  enabled: boolean;
  rolloutPercent: number;
  targetAppIds: string[];
  targetTenantIds: string[];
  targetUserIds: string[];
  startsAt: string | null;
  expiresAt: string | null;
  tags: string[];
  moduleId: string | null;
  pageId: string | null;
  createdAt: string;
  updatedAt: string;
}

export function useFeatureFlagsList() {
  return useQuery<FeatureFlag[]>({
    queryKey: ['platform-flags'],
    queryFn: async () => {
      const res = await fetch('/api/platform/flags', { headers: authHeaders() });
      if (!res.ok) throw new Error('Failed to fetch feature flags');
      const data = await res.json();
      return data.data;
    }
  });
}

export function useCreateFlag() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<FeatureFlag>) => {
      const res = await fetch('/api/platform/flags', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create flag');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-flags'] });
    }
  });
}

export function useUpdateFlag() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: Partial<FeatureFlag> & { id: string }) => {
      const res = await fetch(`/api/platform/flags/${id}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to update flag');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-flags'] });
    }
  });
}

export function useDeleteFlag() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/platform/flags/${id}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      if (!res.ok) throw new Error('Failed to delete flag');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-flags'] });
    }
  });
}
