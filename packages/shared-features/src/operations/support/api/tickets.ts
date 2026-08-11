import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface SupportTicket {
  id: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  type: string;
  severity: string;
  category: string;
  fixTrack: string;
  source: string;
  affectedRoute?: string;
  metadata: any;
  appId: string;
  createdAt: string;
  app: { name: string; id: string; baseDomain?: string };
  reporter: { id: string; email: string; firstName: string; lastName: string };
  tenant: { id: string; name: string };
  triageResult?: any;
  screenshots?: any[];
  reproSteps?: any[];
  fixAttempts?: any[];
  comments?: {
    id: string;
    content: string;
    authorName?: string;
    isAiAgent: boolean;
    commentType: 'HUMAN' | 'AI_TRIAGE' | 'AI_EXECUTION' | 'SYSTEM_ERROR' | 'SYSTEM_EVENT' | 'IDE_HANDOFF';
    createdAt: string;
  }[];
  assignedUserId?: string;
  assignedAgentId?: string;
  assignedUser?: { id: string; firstName: string; lastName: string; email: string };
  assignedAgent?: any;
}

const getHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('admin-token') || localStorage.getItem('auth_token')}`,
  'Content-Type': 'application/json'
});

export const useTickets = (status?: string, appId?: string, tenantId?: string) => {
  return useQuery({
    queryKey: ["support_tickets", status, appId, tenantId],
    queryFn: async () => {
      let url = "/api/admin/support/tickets?";
      if (status && status !== 'ALL') url += `status=${status}&`;
      if (appId && appId !== 'ALL') url += `appId=${appId}&`;
      if (tenantId && tenantId !== 'ALL') url += `tenantId=${tenantId}`;
      const res = await fetch(url, { headers: { ...getHeaders() } });
      const data = await res.json();
      return data.data;
    },
  });
};

export const useTicket = (id: string | undefined) => {
  return useQuery({
    queryKey: ["support_ticket", id],
    enabled: !!id,
    queryFn: async () => {
      const res = await fetch(`/api/admin/support/tickets/${id}`, { headers: { ...getHeaders() } });
      if (!res.ok) throw new Error("Failed to load ticket");
      const data = await res.json();
      return data.data as SupportTicket;
    },
  });
};

export const useUpdateTicketStatus = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, status, priority }: { id: string, status?: string, priority?: string }) => {
      const res = await fetch(`/api/admin/support/tickets/${id}/status`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify({ status, priority }),
      });
      const data = await res.json();
      return data.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["support_tickets"] });
      queryClient.invalidateQueries({ queryKey: ["support_ticket", variables.id] });
    },
  });
};

export const useReviewFixAttempt = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ attemptId, action, note }: { attemptId: string, action: 'approve' | 'reject', ticketId: string, note?: string }) => {
      const res = await fetch(`/api/admin/support/fix-attempts/${attemptId}/${action}`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify({ note }),
      });
      if (!res.ok) throw new Error(`Failed to ${action} fix`);
      const data = await res.json();
      return data.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["support_ticket", variables.ticketId] });
      queryClient.invalidateQueries({ queryKey: ["support_tickets"] });
    },
  });
};

export const useAddComment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ ticketId, content, isAiAgent }: { ticketId: string; content: string; isAiAgent?: boolean }) => {
      const res = await fetch(`/api/admin/support/tickets/${ticketId}/comments`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ content, isAiAgent }),
      });
      const data = await res.json();
      return data.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["support_ticket", variables.ticketId] });
    },
  });
};

export const useAssignTicket = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ ticketId, assignedUserId, assignedAgentId }: { ticketId: string; assignedUserId?: string; assignedAgentId?: string }) => {
      const res = await fetch(`/api/admin/support/tickets/${ticketId}/assign`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify({ assignedUserId, assignedAgentId }),
      });
      const data = await res.json();
      return data.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["support_ticket", variables.ticketId] });
      queryClient.invalidateQueries({ queryKey: ["support_tickets"] });
    },
  });
};

export const useDeleteTicket = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/support/tickets/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      if (!res.ok) throw new Error("Failed to delete ticket");
      const data = await res.json();
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["support_tickets"] });
      queryClient.invalidateQueries({ queryKey: ["support_metrics"] });
    },
  });
};

export const useTicketMetrics = () => {
  return useQuery({
    queryKey: ["support_metrics"],
    queryFn: async () => {
      const res = await fetch(`/api/admin/support/metrics`, { headers: getHeaders() });
      const data = await res.json();
      return data.data;
    },
    refetchInterval: 15000
  });
};
