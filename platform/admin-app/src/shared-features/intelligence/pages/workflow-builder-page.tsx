import * as React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AiWorkflowCanvas } from '../components/ai-workflow-canvas';
import { WorkflowNodeCatalog } from '../components/workflow-node-catalog';
import { Button, Input } from '@appsimple/ui';
import { ChevronLeft, Loader2, PanelLeft, FileText } from 'lucide-react';
import { ExecutionLogsTable } from '../components/execution-logs-table';

export function WorkflowBuilderPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [workflow, setWorkflow] = React.useState<any>(null);
  const [saving, setSaving] = React.useState(false);
  const [showCatalog, setShowCatalog] = React.useState(true);
  const [showLogs, setShowLogs] = React.useState(false);
  const [allWorkflows, setAllWorkflows] = React.useState<any[]>([]);
  const [rehydrationContext, setRehydrationContext] = React.useState<any>(null);
  const [canvasKey, setCanvasKey] = React.useState(1);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    fetch('/api/ai/workflows')
      .then(res => res.json())
      .then(data => setAllWorkflows(data))
      .catch(console.error);
  }, []);

  React.useEffect(() => {
    fetch(`/api/ai/workflows/${id}`)
      .then(res => res.json())
      .then(data => setWorkflow(data))
      .catch(console.error);
  }, [id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      // In production, sync exact nodes + edges from Canvas ref
      const activeVersion = workflow.versions?.[0];
      await fetch(`/api/ai/workflows/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name: workflow.name, 
          status: workflow.status,
          globalErrorWorkflowId: workflow.globalErrorWorkflowId,
          definitionJson: activeVersion ? activeVersion.definitionJson : { nodes: [], edges: [] }
        })
      });
      // Refresh to pickup the newly generated version
      fetch(`/api/ai/workflows/${id}`)
        .then(res => res.json())
        .then(data => setWorkflow(data));
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
      const activeVersion = workflow.versions?.[0];
      const dataStr = JSON.stringify(activeVersion?.definitionJson || { nodes: [], edges: [] }, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `workflow_${workflow.name.replace(/\s+/g, '_').toLowerCase()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
          try {
              const json = JSON.parse(event.target?.result as string);
              if (!json.nodes || !json.edges) throw new Error("Invalid Workflow JSON structure");
              
              setWorkflow((prev: any) => {
                  const safePrev = { ...prev };
                  if (!safePrev.versions || safePrev.versions.length === 0) {
                      safePrev.versions = [{ definitionJson: { nodes: [], edges: [] } }];
                  }
                  safePrev.versions[0].definitionJson = json;
                  return safePrev;
              });
              setCanvasKey(k => k + 1);
          } catch (error) {
              alert("Failed to parse JSON schema. Ensure it matches the requested node map format.");
          }
      };
      reader.readAsText(file);
      e.target.value = '';
  };

  if (!workflow) return <div className="p-8 flex items-center justify-center h-full"><Loader2 className="animate-spin w-8 h-8 text-amber-500" /></div>;

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-background overflow-hidden relative">
      <div className="flex items-center justify-between border-b px-6 py-3 bg-card/80 backdrop-blur-sm z-20">
         <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/admin/intelligence/workflows')}>
               <ChevronLeft className="w-5 h-5" />
            </Button>
            <Button variant="outline" size="icon" onClick={() => setShowCatalog(!showCatalog)} className="bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100">
               <PanelLeft className="w-4 h-4" />
            </Button>
            <div>
               <div className="flex items-center gap-2">
                  <Input 
                    value={workflow.name} 
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setWorkflow({ ...workflow, name: e.target.value })}
                    className="text-lg font-bold tracking-tight bg-transparent border-transparent hover:border-zinc-800 focus:border-emerald-500/50 focus:ring-emerald-500/20 h-8 px-2 py-0 rounded-md w-auto min-w-[200px] shadow-none"
                  />
                  <span className="text-xs font-mono bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">
                     v{workflow.versions?.[0]?.versionNumber || 1}.0
                  </span>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-sm ${workflow.status === 'ACTIVE' ? 'bg-amber-500/20 text-amber-600' : 'bg-zinc-500/20 text-zinc-500'}`}>
                    {workflow.status}
                  </span>
               </div>
               <div className="flex items-center gap-3">
                 <p className="text-xs text-muted-foreground">{workflow.triggerType} Initiator</p>
                 <div className="flex items-center gap-2 border-l border-zinc-800 pl-3">
                   <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Fallback:</span>
                   <select 
                      value={workflow.globalErrorWorkflowId?.toString() || ''}
                      onChange={(e) => setWorkflow({ ...workflow, globalErrorWorkflowId: e.target.value || null })}
                      className="text-xs bg-zinc-900 border border-zinc-800 text-zinc-300 focus:ring-amber-500 rounded px-1.5 py-0.5 max-w-[150px]"
                    >
                      <option value="">None (Crash)</option>
                      {allWorkflows.filter(w => w.id !== workflow.id).map(w => (
                        <option key={w.id} value={w.id}>{w.name}</option>
                      ))}
                    </select>
                 </div>
               </div>
            </div>
         </div>
         <div className="flex gap-2">
            <input 
               type="file" 
               accept=".json" 
               className="hidden" 
               ref={fileInputRef} 
               onChange={handleImport} 
            />
            <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} className="border-indigo-500/50 text-indigo-400 hover:bg-indigo-500/10">
               <span className="font-semibold text-xs tracking-wider uppercase">Import</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handleExport} className="border-indigo-500/50 text-indigo-400 hover:bg-indigo-500/10">
               <span className="font-semibold text-xs tracking-wider uppercase">Export</span>
            </Button>

            <Button variant="outline" size="sm" onClick={async () => {
                const logId = prompt("Enter the Failed Execution Log ID to Rehydrate:");
                if (!logId) return;
                try {
                    const res = await fetch(`/api/ai/workflows/executions/${logId}/rehydrate`);
                    const data = await res.json();
                    if (data.success && data.contextHistory) {
                        setRehydrationContext(data.contextHistory);
                        setShowLogs(false);
                    } else {
                        alert(`Rehydration failed: ${data.error || 'Unknown error'}`);
                    }
                } catch (e) {
                    alert('Error fetching rehydration context.');
                }
            }} className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10">
               <span className="font-semibold text-xs tracking-wider uppercase">Hydrate Debug</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowLogs(!showLogs)} className={`border-amber-500/50 text-amber-500 hover:bg-amber-500/10 ${showLogs ? 'bg-amber-500/10' : ''}`}>
               <FileText className="w-4 h-4 mr-2" />
               <span className="font-semibold text-xs tracking-wider uppercase">{showLogs ? 'Hide Logs' : 'View Logs'}</span>
            </Button>
            <Button variant="outline" size="sm" onClick={async () => {
               try {
                   await fetch(`/api/ai/workflows/${id}/execute`, { method: 'POST', body: JSON.stringify({ payloadIn: {} }), headers: { 'Content-Type': 'application/json' } });
                   // In production, we would poll execution records to trace status overlays
               } catch (e) {
                   console.error('Failed to trigger Execution:', e);
               }
            }} className="border-amber-500/50 text-amber-500 hover:bg-amber-500/10">
               <span className="font-semibold text-xs tracking-wider uppercase">Execute & Trace</span>
            </Button>
            <Button variant="default" size="sm" onClick={handleSave} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 text-white min-w-[100px]">
               {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <span className="font-semibold text-xs tracking-wider uppercase">Save Draft</span>}
            </Button>
         </div>
      </div>
      
      {/* Visual Canvas Area */}
      <div className="flex-1 flex w-full bg-zinc-950/20 relative min-w-0 overflow-hidden">
         {showCatalog && !showLogs && <WorkflowNodeCatalog />}
         <div className="flex-1 flex flex-col w-full h-full relative z-10 bg-zinc-950/20 min-w-0 overflow-hidden">
            {showLogs ? (
               <div className="flex-1 overflow-auto p-6 bg-background">
                  <div className="max-w-7xl mx-auto w-full">
                     <div className="mb-6">
                        <h3 className="text-xl font-bold flex items-center gap-2"><FileText className="text-amber-500 w-5 h-5"/> Workflow Trace History</h3>
                        <p className="text-sm text-muted-foreground">Historical node-by-node telemetry and payload traces for this logic pipeline.</p>
                     </div>
                     <ExecutionLogsTable workflowId={workflow.id} />
                  </div>
               </div>
            ) : (
               <AiWorkflowCanvas 
                  key={`canvas-${canvasKey}`}
                  initialNodes={workflow.versions?.[0]?.definitionJson?.nodes || []}
                  initialEdges={workflow.versions?.[0]?.definitionJson?.edges || []}
                  rehydrationContext={rehydrationContext}
                  onChange={({ nodes, edges }) => {
                     if (!workflow.versions || workflow.versions.length === 0) {
                         workflow.versions = [{ definitionJson: { nodes: [], edges: [] } }];
                     }
                     workflow.versions[0].definitionJson = { nodes, edges };
                  }}
               />
            )}
         </div>
      </div>
    </div>
  );
}
