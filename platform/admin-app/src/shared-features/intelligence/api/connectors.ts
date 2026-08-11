import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const API_BASE = 'http://localhost:11400'; // Assuming default API Gateway

export function useConnectors(domain?: string) {
  return useQuery({
    queryKey: ['connectors', domain],
    queryFn: async () => {
      const url = domain ? `${API_BASE}/integrations?domain=${domain}` : `${API_BASE}/integrations`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch connectors');
      return res.json();
    }
  });
}

export function useCreateConnector() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch(`${API_BASE}/integrations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('Failed to create connector');
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['connectors'] });
    }
  });
}

export function useUpdateConnector() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: any) => {
      const res = await fetch(`${API_BASE}/integrations/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('Failed to update connector');
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['connectors'] });
    }
  });
}

export function useDeleteConnector() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${API_BASE}/integrations/${id}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed to delete connector');
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['connectors'] });
    }
  });
}
