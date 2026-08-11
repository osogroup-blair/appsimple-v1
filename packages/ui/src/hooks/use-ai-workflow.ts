import { useState, useCallback, useRef, useEffect } from 'react';

export interface WorkflowResult {
  status: 'IDLE' | 'INITIATING' | 'RUNNING' | 'PAUSED' | 'SUCCESS' | 'FAILED';
  isExecuting: boolean;
  result: any | null;
  error: string | null;
  executionLogId: string | null;
}

export function useAiWorkflowTrigger(workflowId: string) {
  const [state, setState] = useState<WorkflowResult>({
    status: 'IDLE',
    isExecuting: false,
    result: null,
    error: null,
    executionLogId: null,
  });

  const pollingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cleanupPolling = useCallback(() => {
    if (pollingTimerRef.current) {
      clearInterval(pollingTimerRef.current);
      pollingTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return cleanupPolling;
  }, [cleanupPolling]);

  const pollStatus = useCallback(async (logId: string) => {
    try {
      const response = await fetch(`/api/ai/workflows/executions/${logId}/status`);
      if (!response.ok) throw new Error('Failed to fetch workflow status');
      
      const data = await response.json();
      
      if (data.status === 'SUCCESS' || data.status === 'FAILED') {
        cleanupPolling();
        setState(prev => ({
          ...prev,
          status: data.status,
          isExecuting: false,
          result: data.payloadOut || data,
          error: data.status === 'FAILED' ? data.errorTrace || 'Workflow execution failed' : null
        }));
      } else {
        setState(prev => ({
          ...prev,
          status: data.status,
          result: data.payloadOut || null // Update partial results if any
        }));
      }
    } catch (err: any) {
      console.error('Workflow Polling Error:', err);
      // We don't necessarily stop polling on a single network blip, but we could.
    }
  }, [cleanupPolling]);

  const execute = useCallback(async (payloadIn: any = {}) => {
    try {
      cleanupPolling();
      setState({
        status: 'INITIATING',
        isExecuting: true,
        result: null,
        error: null,
        executionLogId: null,
      });

      const response = await fetch(`/api/ai/workflows/${workflowId}/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Assuming authorization tokens are automatically attached by the app's fetch client or cookies
        },
        body: JSON.stringify({ payloadIn }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to trigger workflow');
      }

      const data = await response.json();
      
      if (!data.executionLogId) {
         throw new Error('Gateway responded without an executionLogId');
      }

      setState(prev => ({
        ...prev,
        status: 'RUNNING',
        executionLogId: data.executionLogId
      }));

      // Initiate polling loop
      pollingTimerRef.current = setInterval(() => {
        pollStatus(data.executionLogId);
      }, 2000);

    } catch (err: any) {
      setState({
        status: 'FAILED',
        isExecuting: false,
        result: null,
        error: err.message || 'Unknown error occurred while triggering workflow',
        executionLogId: null,
      });
      cleanupPolling();
    }
  }, [workflowId, pollStatus, cleanupPolling]);

  return {
    ...state,
    execute,
    cancel: cleanupPolling
  };
}
