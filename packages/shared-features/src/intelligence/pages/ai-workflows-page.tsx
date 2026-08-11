import * as React from 'react';
import { Card, CardContent } from '@appsimple/ui';
import { Combine, Plus, Play, Clock, Pencil, Trash, FileText } from 'lucide-react';
import { Button } from '@appsimple/ui';
import { useNavigate } from 'react-router-dom';
import { ExecutionLogsTable } from '../components/execution-logs-table';

export function AiWorkflowsPage() {
  const [workflows, setWorkflows] = React.useState<any[]>([]);
  const [pendingApprovals, setPendingApprovals] = React.useState<any[]>([]);
  const [activeTab, setActiveTab] = React.useState<'workflows'|'approvals'|'executions'>('workflows');
  const navigate = useNavigate();

  React.useEffect(() => {
    fetch('/api/ai/workflows')
      .then(res => res.json())
      .then(data => {
        if(Array.isArray(data)) setWorkflows(data);
      })
      .catch(console.error);
      
    fetch('/api/ai/workflows/executions/paused')
      .then(res => res.json())
      .then(res => {
         if (Array.isArray(res.data)) setPendingApprovals(res.data);
      })
      .catch(console.error);
  }, []);

  const handleCreate = async () => {
    try {
      const res = await fetch('/api/ai/workflows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Untitled Workflow', description: 'New AI orchestration flow', triggerType: 'MANUAL' })
      });
      const data = await res.json();
      if (data.id) navigate(`/admin/intelligence/workflows/builder/${data.id}`);
    } catch(e) {
      console.error(e);
    }
  };

  const deleteWorkflow = async (id: string) => {
    await fetch(`/api/ai/workflows/${id}`, { method: 'DELETE' });
    setWorkflows(workflows.filter(w => w.id !== id));
  };

  const handleResume = async (logId: string, nodeId: string, approved: boolean) => {
     try {
        await fetch(`/api/ai/workflows/executions/${logId}/resume`, {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ nodeId, payload: { approved, operatorNotes: 'Reviewed via UI' } })
        });
        setPendingApprovals(prev => prev.filter(p => p.id !== logId));
     } catch (e) {
        console.error('Failed to trigger resume hook natively', e);
     }
  };

  return (
    <div className="flex h-full bg-background/50 overflow-hidden flex-col">
      <div className="flex flex-1 overflow-hidden p-6 relative">
        <div className="w-full flex flex-col z-10 max-w-6xl mx-auto">
           
           <div className="flex justify-between items-center mb-6">
              <div>
                 <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                     <Combine className="w-8 h-8 text-amber-500" />
                     Enterprise AI Workflows
                 </h2>
                 <p className="text-muted-foreground mt-2 max-w-2xl">
                   Visually orchestrate Foundation Models dynamically. Bound requests to strictly governed schema outputs, looping through native data hooks conditionally.
                 </p>
              </div>
              <div className="flex items-center gap-3">
                 <Button onClick={handleCreate} className="bg-amber-600 hover:bg-amber-700 text-white shadow-lg shadow-amber-500/20">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Workflow
                 </Button>
              </div>
           </div>

           <div className="flex gap-6 border-b border-zinc-200 dark:border-zinc-800 mb-6">
               <button 
                  onClick={() => setActiveTab('workflows')}
                  className={`pb-3 text-sm font-semibold transition-colors ${activeTab === 'workflows' ? 'border-b-2 border-amber-500 text-amber-500' : 'text-zinc-500 hover:text-zinc-300'}`}
               >
                  Active Pipelines
               </button>
               <button 
                  onClick={() => setActiveTab('approvals')}
                  className={`pb-3 text-sm font-semibold transition-colors flex items-center gap-2 ${activeTab === 'approvals' ? 'border-b-2 border-amber-500 text-amber-500' : 'text-zinc-500 hover:text-zinc-300'}`}
               >
                  Pending Approvals
                  {pendingApprovals.length > 0 && (
                     <span className="bg-amber-500 text-white text-[10px] px-2 py-0.5 rounded-full">{pendingApprovals.length}</span>
                  )}
               </button>
               <button 
                  onClick={() => setActiveTab('executions')}
                  className={`pb-3 text-sm font-semibold transition-colors flex items-center gap-2 ${activeTab === 'executions' ? 'border-b-2 border-amber-500 text-amber-500' : 'text-zinc-500 hover:text-zinc-300'}`}
               >
                  <FileText className="w-4 h-4" />
                  Execution Logs
               </button>
           </div>
           
           {activeTab === 'workflows' ? (
             <div className="flex flex-col gap-6">
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 {workflows.map(wf => (
                   <Card key={wf.id} className="bg-card shadow-sm border-zinc-200 dark:border-zinc-800 hover:border-amber-500/50 transition-colors">
                     <CardContent className="p-5 flex flex-col h-full gap-4">
                        <div className="flex justify-between items-start">
                           <div className="font-semibold text-lg text-foreground truncate pr-4">{wf.name}</div>
                           <div className="flex items-center gap-2">
                              <span className="text-xs font-mono bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">
                                 v{wf.versions?.[0]?.versionNumber || 1}.0
                              </span>
                              <div className={`text-[10px] font-bold uppercase px-2 py-1 rounded-sm tracking-wider ${wf.status === 'ACTIVE' ? 'bg-amber-500/20 text-amber-600' : 'bg-zinc-500/20 text-zinc-500'}`}>
                                 {wf.status}
                              </div>
                           </div>
                        </div>
                        <div className="text-sm text-muted-foreground flex-1 break-words">
                          {wf.description || 'No description provided.'}
                        </div>
                        
                        <div className="flex gap-4 text-xs font-semibold text-zinc-400 mt-2">
                           <div className="flex items-center gap-1"><Play className="w-3 h-3" /> {wf.triggerType}</div>
                           <div className="flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(wf.updatedAt).toLocaleDateString()}</div>
                        </div>

                        <div className="flex border-t pt-4 gap-2 mt-2">
                           <Button variant="outline" size="sm" className="flex-1" onClick={() => navigate(`/admin/intelligence/workflows/builder/${wf.id}`)}>
                             <Pencil className="w-4 h-4 mr-2" />
                             Designer
                           </Button>
                           <Button variant="outline" size="sm" className="px-3" onClick={() => deleteWorkflow(wf.id)}>
                             <Trash className="w-4 h-4 text-destructive" />
                           </Button>
                        </div>
                     </CardContent>
                   </Card>
                 ))}
                 </div>

                 {workflows.length === 0 && (
                    <div className="flex-1 flex items-center justify-center border-2 border-dashed rounded-xl border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 py-12">
                       <div className="text-center">
                          <Combine className="w-12 h-12 text-zinc-300 dark:text-zinc-700 mx-auto mb-4" />
                          <h3 className="text-lg font-semibold text-foreground">No Orchestrations Deployed</h3>
                          <p className="text-muted-foreground text-sm max-w-sm mt-1 mx-auto mb-6">Create your first execution pipeline to dynamically bind Google Gemini to internal webhooks and native events.</p>
                       </div>
                    </div>
                 )}
             </div>
           ) : activeTab === 'executions' ? (
              <div className="flex flex-col gap-4">
                 <ExecutionLogsTable />
              </div>
           ) : (
              <div className="flex flex-col gap-4">
                 {pendingApprovals.length === 0 ? (
                   <div className="p-12 text-center text-zinc-500 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl">
                      No executions are currently stalled waiting for human approval.
                   </div>
                ) : pendingApprovals.map(log => {
                   const node = log.nodeStates?.[0]; // Assuming one paused node per orchestrator thread block
                   return (
                      <Card key={log.id} className="border-amber-500/20 bg-amber-500/5 shadow-sm">
                         <CardContent className="p-5 flex justify-between items-center">
                            <div>
                               <div className="font-semibold text-base mb-1">{log.workflow?.name} <span className="text-xs font-mono text-zinc-500">v{log.workflowVersionId.substring(0,6)}</span></div>
                               <div className="text-xs text-muted-foreground font-mono">Trace ID: {log.id}</div>
                               <div className="text-sm mt-2"><span className="font-semibold text-amber-600">Waiting on Node:</span> {node?.nodeId || 'Unknown'}</div>
                            </div>
                            <div className="flex gap-3">
                               <Button variant="outline" className="border-red-200 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10" onClick={() => handleResume(log.id, node?.nodeId, false)}>
                                  Reject & Fail
                               </Button>
                               <Button className="bg-amber-600 hover:bg-amber-700 text-white" onClick={() => handleResume(log.id, node?.nodeId, true)}>
                                  Approve & Resume
                               </Button>
                            </div>
                         </CardContent>
                      </Card>
                   );
                })}
             </div>
           )}

        </div>
      </div>
    </div>
  );
}
