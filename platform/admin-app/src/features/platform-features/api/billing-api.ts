import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const authHeaders = () => ({
  'Content-Type': 'application/json',
  'x-tenant-source': 'admin-app',
  Authorization: `Bearer ${localStorage.getItem('admin-token') || localStorage.getItem('auth_token')}`
});

// ─── Types ─────────────────────────────────────────────────────

export interface BillingSummary {
  subscriptions: {
    total: number;
    active: number;
    pastDue: number;
    canceled: number;
    trialing: number;
  };
  plans: {
    id: string;
    name: string;
    tier: number;
    subscribers: number;
    monthlyPrice: string;
  }[];
  revenue: {
    estimatedMrr: number;
    currency: string;
  };
  providers: string[];
}

// ─── Hooks ─────────────────────────────────────────────────────

export function useBillingSummary() {
  return useQuery<BillingSummary>({
    queryKey: ['billing-summary'],
    queryFn: async () => {
      const res = await fetch('/api/platform/billing/summary', { headers: authHeaders() });
      if (!res.ok) throw new Error('Failed to fetch billing summary');
      const data = await res.json();
      return data.data;
    },
    refetchInterval: 30000,
  });
}

export function useCreateCheckout() {
  return useMutation({
    mutationFn: async (payload: {
      tenantId: string;
      planId: string;
      provider?: string;
      customerEmail?: string;
      trialDays?: number;
    }) => {
      const res = await fetch('/api/platform/billing/checkout', {
        method: 'POST', headers: authHeaders(), body: JSON.stringify(payload)
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Failed'); }
      return res.json();
    }
  });
}

export function useCreatePortal() {
  return useMutation({
    mutationFn: async (payload: { tenantId: string }) => {
      const res = await fetch('/api/platform/billing/portal', {
        method: 'POST', headers: authHeaders(), body: JSON.stringify(payload)
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Failed'); }
      return res.json();
    }
  });
}

export function useCancelSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { tenantId: string; immediately?: boolean }) => {
      const res = await fetch('/api/platform/billing/cancel', {
        method: 'POST', headers: authHeaders(), body: JSON.stringify(payload)
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Failed'); }
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['billing-summary'] });
      qc.invalidateQueries({ queryKey: ['platform-subscriptions'] });
    }
  });
}

export function useResumeSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { tenantId: string }) => {
      const res = await fetch('/api/platform/billing/resume', {
        method: 'POST', headers: authHeaders(), body: JSON.stringify(payload)
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Failed'); }
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['billing-summary'] });
      qc.invalidateQueries({ queryKey: ['platform-subscriptions'] });
    }
  });
}
