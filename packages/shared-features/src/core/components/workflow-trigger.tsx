import React, { useState } from 'react';
import { useWorkflows, useExecuteWorkflow, useExecutionStatus } from '../hooks/use-workflow';
import { Loader2, Play, CheckCircle, XCircle } from 'lucide-react';

export interface WorkflowTriggerProps {
  workflowId?: string;
  defaultPayload?: any;
  buttonText?: string;
  className?: string;
  onSuccess?: (executionResult: any) => void;
  onError?: (error: any) => void;
}

export function WorkflowTrigger({ 
  workflowId, 
  defaultPayload = {}, 
  buttonText = 'Run Workflow',
  className = '',
  onSuccess,
  onError
}: WorkflowTriggerProps) {
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string | undefined>(workflowId);
  const [executionLogId, setExecutionLogId] = useState<string | undefined>();
  const [payload, setPayload] = useState<string>(JSON.stringify(defaultPayload, null, 2));

  const { data: workflows, isLoading: isLoadingWorkflows } = useWorkflows();
  const executeMutation = useExecuteWorkflow();
  const { data: statusData } = useExecutionStatus(executionLogId, 2000);

  const handleExecute = async () => {
    if (!selectedWorkflowId) return;
    
    try {
      const parsedPayload = JSON.parse(payload);
      const result = await executeMutation.mutateAsync({ 
        workflowId: selectedWorkflowId, 
        payload: parsedPayload 
      });
      setExecutionLogId(result.executionLogId);
    } catch (err: any) {
      if (onError) onError(err);
      else alert(`Error: ${err.message}`);
    }
  };

  const isExecuting = executeMutation.isPending || (statusData && !['COMPLETED', 'FAILED', 'PAUSED'].includes(statusData.status));

  React.useEffect(() => {
    if (statusData?.status === 'COMPLETED' && onSuccess) {
      onSuccess(statusData);
    } else if (statusData?.status === 'FAILED' && onError) {
      onError(new Error('Workflow execution failed'));
    }
  }, [statusData?.status, onSuccess, onError]);

  return (
    <div className={`p-4 border rounded-lg shadow-sm bg-white dark:bg-gray-800 ${className}`}>
      <h3 className="text-lg font-semibold mb-4">Execute AI Workflow</h3>
      
      {!workflowId && (
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Select Workflow</label>
          <select 
            className="w-full p-2 border rounded-md"
            value={selectedWorkflowId || ''}
            onChange={(e) => setSelectedWorkflowId(e.target.value)}
            disabled={isLoadingWorkflows || isExecuting}
          >
            <option value="">-- Choose a workflow --</option>
            {workflows?.map(wf => (
              <option key={wf.id} value={wf.id}>{wf.name} {wf.isSystemDefault ? '(System)' : ''}</option>
            ))}
          </select>
        </div>
      )}

      <div className="mb-4">
        <label className="block text-sm font-medium mb-1">Input Payload (JSON)</label>
        <textarea 
          className="w-full p-2 border rounded-md font-mono text-sm"
          rows={4}
          value={payload}
          onChange={(e) => setPayload(e.target.value)}
          disabled={isExecuting}
        />
      </div>

      <button
        onClick={handleExecute}
        disabled={!selectedWorkflowId || isExecuting}
        className="flex items-center justify-center w-full px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"
      >
        {isExecuting ? (
          <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Executing...</>
        ) : (
          <><Play className="w-4 h-4 mr-2" /> {buttonText}</>
        )}
      </button>

      {statusData && (
        <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-900 rounded-md text-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold">Status:</span>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              statusData.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
              statusData.status === 'FAILED' ? 'bg-red-100 text-red-800' :
              statusData.status === 'PAUSED' ? 'bg-yellow-100 text-yellow-800' :
              'bg-blue-100 text-blue-800'
            }`}>
              {statusData.status}
            </span>
          </div>
          {statusData.status === 'COMPLETED' && (
            <div className="flex items-start text-green-600 mt-2">
              <CheckCircle className="w-4 h-4 mr-1 mt-0.5" />
              <span className="flex-1 break-words">Success</span>
            </div>
          )}
          {statusData.status === 'FAILED' && (
            <div className="flex items-start text-red-600 mt-2">
              <XCircle className="w-4 h-4 mr-1 mt-0.5" />
              <span className="flex-1 break-words">{statusData.errorTrace || 'Execution failed natively'}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
