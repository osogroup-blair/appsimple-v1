import * as React from 'react';

import { Clock, Activity, AlertTriangle, FileText, ChevronDown, ChevronRight, CheckCircle2 } from 'lucide-react';

interface ExecutionLog {
  id: string;
  workflowId: string;
  workflowVersionId: string;
  status: string;
  durationMs: number | null;
  payloadIn: any;
  payloadOut: any;
  errorTrace: string | null;
  createdAt: string;
  workflow?: { name: string };
  nodeStates?: any[];
}

interface ExecutionLogsTableProps {
  workflowId?: string; // If undefined, fetches global logs
}

export function ExecutionLogsTable({ workflowId }: ExecutionLogsTableProps) {
  const [logs, setLogs] = React.useState<ExecutionLog[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [expandedRow, setExpandedRow] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetchLogs();
  }, [workflowId]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const url = workflowId 
        ? `/api/ai/workflows/${workflowId}/executions` 
        : `/api/ai/executions`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.logs) {
        setLogs(data.logs);
      }
    } catch (error) {
      console.error('Failed to fetch execution logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleRow = (id: string) => {
    setExpandedRow(prev => prev === id ? null : id);
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'SUCCESS': return 'text-green-500 bg-green-500/10 border-green-500/20';
      case 'FAILED': return 'text-red-500 bg-red-500/10 border-red-500/20';
      case 'RUNNING': return 'text-blue-500 bg-blue-500/10 border-blue-500/20';
      case 'PAUSED': return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
      default: return 'text-zinc-500 bg-zinc-500/10 border-zinc-500/20';
    }
  };

  const getStatusIcon = (status: string) => {
    switch(status) {
      case 'SUCCESS': return <CheckCircle2 className="w-4 h-4" />;
      case 'FAILED': return <AlertTriangle className="w-4 h-4" />;
      case 'RUNNING': return <Activity className="w-4 h-4 animate-pulse" />;
      case 'PAUSED': return <Clock className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      {loading ? (
        <div className="flex justify-center items-center py-12 text-zinc-500">
          <Activity className="w-6 h-6 animate-spin mr-2" /> Loading Telemetry...
        </div>
      ) : logs.length === 0 ? (
        <div className="flex-1 flex items-center justify-center border-2 border-dashed rounded-xl border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 py-12">
          <div className="text-center">
            <FileText className="w-12 h-12 text-zinc-300 dark:text-zinc-700 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground">No Executions Found</h3>
            <p className="text-muted-foreground text-sm max-w-sm mt-1 mx-auto mb-6">
              There are no execution traces logged yet for this context.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-card shadow-sm text-sm">
          <div className="grid grid-cols-12 gap-4 p-4 border-b border-zinc-200 dark:border-zinc-800 font-semibold text-muted-foreground bg-zinc-50/50 dark:bg-zinc-900/50">
            <div className="col-span-3">Trace ID</div>
            <div className="col-span-3">Workflow Context</div>
            <div className="col-span-2">Status</div>
            <div className="col-span-2">Duration</div>
            <div className="col-span-2 text-right">Timestamp</div>
          </div>
          
          <div className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
            {logs.map((log) => (
              <div key={log.id} className="flex flex-col hover:bg-zinc-50/50 dark:hover:bg-zinc-900/20 transition-colors">
                <div 
                  className="grid grid-cols-12 gap-4 p-4 cursor-pointer items-center" 
                  onClick={() => toggleRow(log.id)}
                >
                  <div className="col-span-3 font-mono text-xs flex items-center gap-2 text-foreground">
                    {expandedRow === log.id ? <ChevronDown className="w-4 h-4 text-zinc-400" /> : <ChevronRight className="w-4 h-4 text-zinc-400" />}
                    {log.id.split('-')[0]}...
                  </div>
                  <div className="col-span-3 truncate font-medium text-foreground">
                    {log.workflow?.name || 'Scoped Target'} 
                    <span className="text-xs font-mono ml-2 text-muted-foreground">v{(log.workflowVersionId || '').substring(0,4)}</span>
                  </div>
                  <div className="col-span-2">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-semibold border uppercase tracking-wider ${getStatusColor(log.status)}`}>
                      {getStatusIcon(log.status)}
                      {log.status}
                    </span>
                  </div>
                  <div className="col-span-2 text-muted-foreground font-mono text-xs">
                    {log.durationMs ? `${log.durationMs} ms` : '-'}
                  </div>
                  <div className="col-span-2 text-right text-muted-foreground text-xs">
                    {new Date(log.createdAt).toLocaleString()}
                  </div>
                </div>

                {/* Expanded Details */}
                {expandedRow === log.id && (
                  <div className="p-4 bg-zinc-50 dark:bg-black/20 border-t border-zinc-100 dark:border-zinc-800 grid grid-cols-2 gap-6 relative">
                    {log.errorTrace && (
                      <div className="col-span-2 mb-2 p-4 bg-red-500/10 border border-red-500/20 rounded-md text-red-600 font-mono text-xs overflow-auto">
                        <div className="font-bold mb-1 flex items-center gap-2"><AlertTriangle className="w-4 h-4"/> Execution Panic</div>
                        {log.errorTrace}
                      </div>
                    )}
                    
                    <div className="flex flex-col gap-2">
                      <div className="font-semibold text-xs text-zinc-500 uppercase tracking-wider">Payload In Context (Trigger)</div>
                      <pre className="bg-zinc-100 dark:bg-zinc-950 p-3 rounded-md text-[11px] font-mono text-zinc-800 dark:text-zinc-300 overflow-auto max-h-64 border border-zinc-200 dark:border-zinc-800">
                        {JSON.stringify(log.payloadIn, null, 2)}
                      </pre>
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="font-semibold text-xs text-zinc-500 uppercase tracking-wider">Payload Out Context (Result)</div>
                      <pre className="bg-zinc-100 dark:bg-zinc-950 p-3 rounded-md text-[11px] font-mono text-zinc-800 dark:text-zinc-300 overflow-auto max-h-64 border border-zinc-200 dark:border-zinc-800">
                        {log.payloadOut ? JSON.stringify(log.payloadOut, null, 2) : 'No final output generated.'}
                      </pre>
                    </div>
                    
                    {log.nodeStates && log.nodeStates.length > 0 && (
                      <div className="col-span-2 mt-4 flex flex-col gap-2">
                         <div className="font-semibold text-xs text-zinc-500 uppercase tracking-wider">Node Trace History</div>
                         <div className="flex flex-wrap gap-2 mt-1">
                            {log.nodeStates.map(ns => (
                               <div key={ns.id} className="flex flex-col gap-1 border border-zinc-200 dark:border-zinc-800 p-2 rounded bg-background flex-1 min-w-[200px]">
                                  <div className="text-xs font-semibold">{ns.nodeId}</div>
                                  <div className={`text-[10px] font-mono p-1 rounded inline-block w-max ${getStatusColor(ns.status)}`}>{ns.status}</div>
                               </div>
                            ))}
                         </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
