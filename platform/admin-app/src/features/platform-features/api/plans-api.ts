import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const authHeaders = () => ({
  'Content-Type': 'application/json',
  'x-tenant-source': 'admin-app',
  Authorization: `Bearer ${localStorage.getItem('admin-token') || localStorage.getItem('auth_token')}`
});

// ─── Plan Types ────────────────────────────────────────────────

export interface Entitlement {
  id: string;
  planId: string;
  moduleId: string;
  pages: string[];
  maxRecords: number | null;
  maxPages: number | null;
  maxAgents: number | null;
  maxApiCalls: number | null;
}

export interface Plan {
  id: string;
  name: string;
  tier: number;
  description: string | null;
  monthlyPrice: string;
  yearlyPrice: string;
  isPublic: boolean;
  providerPriceIds: Record<string, string>;
  entitlements: Entitlement[];
  _count?: { subscriptions: number };
  createdAt: string;
  updatedAt: string;
}

export interface Subscription {
  id: string;
  tenantId: string;
  planId: string;
  status: 'ACTIVE' | 'PAST_DUE' | 'CANCELED' | 'TRIALING' | 'PAUSED';
  providerType: string | null;
  providerSubId: string | null;
  providerCustomerId: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  plan: { id: string; name: string; tier: number };
  tenant: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
}

// ─── Plans API ─────────────────────────────────────────────────

export function usePlansList() {
  return useQuery<Plan[]>({
    queryKey: ['platform-plans'],
    queryFn: async () => {
      const res = await fetch('/api/platform/plans', { headers: authHeaders() });
      if (!res.ok) throw new Error('Failed to fetch plans');
      const data = await res.json();
      return data.data;
    }
  });
}

export function useCreatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      const res = await fetch('/api/platform/plans', {
        method: 'POST', headers: authHeaders(), body: JSON.stringify(payload)
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Failed'); }
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['platform-plans'] })
  });
}

export function useUpdatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: any) => {
      const res = await fetch(`/api/platform/plans/${id}`, {
        method: 'PATCH', headers: authHeaders(), body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to update plan');
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['platform-plans'] })
  });
}

export function useDeletePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/platform/plans/${id}`, {
        method: 'DELETE', headers: authHeaders()
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Failed'); }
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['platform-plans'] })
  });
}

export function useSetEntitlements() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ planId, entitlements }: { planId: string; entitlements: any[] }) => {
      const res = await fetch(`/api/platform/plans/${planId}/entitlements`, {
        method: 'PUT', headers: authHeaders(), body: JSON.stringify({ entitlements })
      });
      if (!res.ok) throw new Error('Failed to set entitlements');
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['platform-plans'] })
  });
}

// ─── Subscriptions API ─────────────────────────────────────────

export function useSubscriptionsList() {
  return useQuery<Subscription[]>({
    queryKey: ['platform-subscriptions'],
    queryFn: async () => {
      const res = await fetch('/api/platform/subscriptions', { headers: authHeaders() });
      if (!res.ok) throw new Error('Failed to fetch subscriptions');
      const data = await res.json();
      return data.data;
    }
  });
}

export function useCreateSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      const res = await fetch('/api/platform/subscriptions', {
        method: 'POST', headers: authHeaders(), body: JSON.stringify(payload)
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Failed'); }
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['platform-subscriptions'] })
  });
}

export function useUpdateSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ tenantId, ...payload }: any) => {
      const res = await fetch(`/api/platform/subscriptions/${tenantId}`, {
        method: 'PATCH', headers: authHeaders(), body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to update subscription');
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['platform-subscriptions'] })
  });
}
