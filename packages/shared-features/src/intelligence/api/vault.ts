import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const API_BASE = 'http://localhost:11400/vault'; // Gateway route

export interface VaultSecret {
  key: string;
  description?: string;
  updatedAt: string;
  isSet: boolean;
}

export function useVaultSecrets() {
  return useQuery<VaultSecret[]>({
    queryKey: ['vault-secrets'],
    queryFn: async () => {
      const res = await fetch(API_BASE);
      if (!res.ok) throw new Error('Failed to fetch vault secrets');
      return res.json();
    }
  });
}

export function useSetVaultSecret() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { key: string; value: string; description?: string }) => {
      const res = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || 'Failed to save secret');
      }
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vault-secrets'] });
    }
  });
}

export function useDeleteVaultSecret() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (key: string) => {
      const res = await fetch(`${API_BASE}?key=${encodeURIComponent(key)}`, {
        method: 'DELETE'
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to delete secret');
      }
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vault-secrets'] });
    }
  });
}
