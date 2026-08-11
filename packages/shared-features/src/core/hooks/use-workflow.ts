import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../providers/auth-provider';

export interface AiWorkflow {
  id: string;
  name: string;
  description?: string;
  status: string;
  triggerType: string;
  isSystemDefault: boolean;
  tenantIds: string[];
  applicationIds: string[];
  versions?: any[];
  updatedAt: string;
}

/**
 * Fetch all workflows available to the current user's tenant/app context.
 */
export function useWorkflows() {
  const { token } = useAuth();

  return useQuery<AiWorkflow[]>({
    queryKey: ['ai-workflows'],
    queryFn: async () => {
      const res = await fetch('/api/ai/workflows', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch workflows');
      return res.json();
    },
    enabled: !!token,
  });
}

/**
 * Fetch a single workflow by ID.
 */
export function useWorkflow(id?: string) {
  const { token } = useAuth();

  return useQuery<AiWorkflow>({
    queryKey: ['ai-workflow', id],
    queryFn: async () => {
      const res = await fetch(`/api/ai/workflows/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch workflow');
      return res.json();
    },
    enabled: !!token && !!id,
  });
}

/**
 * Execute an AI Workflow dynamically. Returns the executionLogId.
 */
export function useExecuteWorkflow() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ workflowId, payload }: { workflowId: string; payload: any }) => {
      const res = await fetch(`/api/ai/workflows/${workflowId}/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ payloadIn: payload }),
      });
      
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Execution failed');
      }
      
      return res.json(); // { success, executionLogId }
    },
    onSuccess: (_, variables) => {
      // Invalidate executions list if needed
      queryClient.invalidateQueries({ queryKey: ['ai-workflow-executions', variables.workflowId] });
    }
  });
}

/**
 * Poll execution status by executionLogId.
 */
export function useExecutionStatus(executionLogId?: string, pollIntervalMs: number = 3000) {
  const { token } = useAuth();

  return useQuery({
    queryKey: ['ai-execution-status', executionLogId],
    queryFn: async () => {
      const res = await fetch(`/api/ai/workflows/executions/${executionLogId}/status`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch execution status');
      return res.json();
    },
    enabled: !!token && !!executionLogId,
    refetchInterval: (data: any) => {
      // Stop polling if status is terminal
      if (data && (data.status === 'COMPLETED' || data.status === 'FAILED' || data.status === 'PAUSED')) {
        return false;
      }
      return pollIntervalMs;
    },
  });
}
