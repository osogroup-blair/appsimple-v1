import { Activity, Play, RefreshCw, Server, FileJson, CheckCircle2, XCircle, Code2, Layers } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import ReactMarkdown from 'react-markdown';
import { Card, CardHeader, CardTitle, CardContent, Button, Input, Badge } from "@appsimple/ui";

export function AiValidationDashboardPage() {
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>('');
  const [params, setParams] = useState<Record<string, string>>({});
  
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState<any>(null);
  const [networkTrace, setNetworkTrace] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'response' | 'trace'>('response');

  useEffect(() => {
    fetch('/api/ai/workflows')
      .then(res => res.json())
      .then(data => {
          const webhooks = data.filter((w: any) => w.triggerType === 'WEBHOOK' && w.status === 'ACTIVE');
          setWorkflows(webhooks);
          if (webhooks.length > 0) {
              setSelectedWorkflowId(webhooks[0].id);
          }
      })
      .catch(console.error)
      .finally(() => setLoadingInitial(false));
  }, []);

  const selectedWorkflow = useMemo(() => workflows.find(w => w.id === selectedWorkflowId), [workflows, selectedWorkflowId]);

  // Dynamically extract required parameters from the AST schema mapped in the canvas
  const requiredParams = useMemo(() => {
      if (!selectedWorkflow) return [];
      const version = selectedWorkflow.versions?.[0];
      if (!version || !version.definitionJson) return [];
      
      const schemaString = JSON.stringify(version.definitionJson);
      // Regex looks for {{trigger.body.xyz}} bindings recursively
      const regex = /\{\{trigger\.body\.([a-zA-Z0-9_]+)\}\}/g;
      const matches = Array.from(schemaString.matchAll(regex));
      
      // Extract unique parameter keys
      const keys = new Set<string>();
      matches.forEach(m => keys.add(m[1]));
      
      return Array.from(keys);
  }, [selectedWorkflow]);

  // Reset param state when switching workflows
  useEffect(() => {
      const initialParams: Record<string, string> = {};
      requiredParams.forEach(k => initialParams[k] = '');
      setParams(initialParams);
      setExecutionResult(null);
      setNetworkTrace(null);
  }, [selectedWorkflowId, requiredParams]);

  const runWorkflow = async () => {
      if (!selectedWorkflowId) return;
      setIsExecuting(true);
      setExecutionResult(null);
      setNetworkTrace(null);
      
      const startTime = Date.now();
      
      try {
          const res = await fetch(`/api/ai/workflows/webhook/${selectedWorkflowId}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(params)
          });
          
          const latency = Date.now() - startTime;
          const isJson = res.headers.get('content-type')?.includes('application/json');
          const data = isJson ? await res.json() : await res.text();
          
          setNetworkTrace({
              request: {
                  url: `/api/ai/workflows/webhook/${selectedWorkflowId}`,
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: params
              },
              response: {
                  status: res.status,
                  latencyMs: latency,
                  body: data
              }
          });
          
          if (!res.ok) throw new Error(data.error || data.message || `HTTP ${res.status}`);
          setExecutionResult(data);
          
      } catch (e: any) {
          const latency = Date.now() - startTime;
          setNetworkTrace((prev: any) => prev || {
             request: { body: params },
             response: { status: 'Failed Fetch', latencyMs: latency, error: e.message }
          });
          setExecutionResult({ error: e.message });
      } finally {
          setIsExecuting(false);
      }
  };

  if (loadingInitial) {
      return (
        <div className="p-12 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">AI Unified Validation Hub</h1>
        <p className="text-muted-foreground mt-1">Dynamically select, parameterize, and trace active workflow pipelines within the environment.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-4 space-y-4">
              <Card className="border-border shadow-sm">
                  <CardHeader className="bg-muted/30 border-b border-border py-4">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Layers className="w-4 h-4 text-primary" /> Target Pipeline
                      </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 space-y-4">
                      <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Select Workflow</label>
                          <select 
                            className="w-full bg-background border border-input rounded-md px-3 py-2 text-sm shadow-sm focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                            value={selectedWorkflowId}
                            onChange={e => setSelectedWorkflowId(e.target.value)}
                          >
                              {workflows.map(w => (
                                  <option key={w.id} value={w.id}>{w.name}</option>
                              ))}
                          </select>
                      </div>

                      {selectedWorkflow && (
                          <div className="pt-2">
                              <p className="text-sm text-muted-foreground mb-4">
                                  {selectedWorkflow.description || 'No description provided.'}
                              </p>
                              
                              <div className="space-y-3 p-4 bg-muted/40 rounded-lg border border-border">
                                  <h4 className="text-xs font-bold uppercase tracking-widest flex items-center gap-2 text-foreground mb-2">
                                      <Code2 className="w-4 h-4 text-cyan-500" />
                                      Dynamic Parameters
                                  </h4>
                                  
                                  {requiredParams.length === 0 ? (
                                      <p className="text-xs text-muted-foreground italic bg-background p-2 rounded border">No external payload parameters required by this AST map.</p>
                                  ) : (
                                      requiredParams.map(param => (
                                          <div key={param} className="space-y-1">
                                              <label className="text-xs font-semibold font-mono text-cyan-600 dark:text-cyan-400">{param}</label>
                                              <Input 
                                                  placeholder={`Enter ${param}...`}
                                                  value={params[param] || ''}
                                                  onChange={e => setParams({...params, [param]: e.target.value})}
                                                  className="h-8 text-sm"
                                              />
                                          </div>
                                      ))
                                  )}
                              </div>
                          </div>
                      )}

                      <Button 
                          onClick={runWorkflow}
                          disabled={!selectedWorkflow || isExecuting}
                          className="w-full gap-2 mt-2 font-bold tracking-wide"
                      >
                          {isExecuting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                          {isExecuting ? 'Awaiting Callback...' : 'Execute Pipeline'}
                      </Button>
                  </CardContent>
              </Card>
          </div>

          <div className="md:col-span-8">
              <Card className="h-full border-border shadow-md overflow-hidden flex flex-col">
                  <div className="flex border-b border-border bg-muted/20">
                      <button 
                          onClick={() => setActiveTab('response')}
                          className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-semibold transition-all border-b-2 ${activeTab === 'response' ? 'border-primary text-primary bg-background' : 'border-transparent text-muted-foreground hover:bg-muted/40 hover:text-foreground'}`}
                      >
                          <Activity className="w-4 h-4" /> Human Response
                      </button>
                      <button 
                          onClick={() => setActiveTab('trace')}
                          className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-semibold transition-all border-b-2 ${activeTab === 'trace' ? 'border-primary text-primary bg-background' : 'border-transparent text-muted-foreground hover:bg-muted/40 hover:text-foreground'}`}
                      >
                          <Server className="w-4 h-4" /> Network Trace
                      </button>
                  </div>
                  
                  <div className="flex-1 bg-zinc-950 p-0 relative min-h-[400px]">
                      {(!executionResult && !networkTrace && !isExecuting) && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-500">
                              <FileJson className="w-12 h-12 mb-4 opacity-50" />
                              <p className="text-sm">Awaiting execution trace.</p>
                          </div>
                      )}
                      
                      {isExecuting && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center text-emerald-500/70">
                              <RefreshCw className="w-10 h-10 animate-spin mb-4" />
                              <p className="text-sm font-mono tracking-widest uppercase">Piping Data...</p>
                          </div>
                      )}

                      {!isExecuting && networkTrace && activeTab === 'trace' && (
                          <div className="absolute inset-0 overflow-y-auto p-4 custom-scrollbar space-y-6">
                              <div className="absolute top-4 right-4 flex gap-2">
                                  <Badge variant="outline" className={networkTrace.response.status >= 400 ? 'text-rose-400 border-rose-500/30' : 'text-emerald-400 border-emerald-500/30'}>
                                      HTTP {networkTrace.response.status}
                                  </Badge>
                                  <Badge variant="outline" className="text-cyan-400 border-cyan-500/30">
                                      {networkTrace.response.latencyMs}ms
                                  </Badge>
                              </div>

                              <div>
                                  <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2 border-b border-zinc-800 pb-1">Request Trace</h4>
                                  <pre className="text-[11px] font-mono text-zinc-300 whitespace-pre-wrap">
{JSON.stringify(networkTrace.request, null, 2)}
                                  </pre>
                              </div>
                              
                              <div>
                                  <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2 border-b border-zinc-800 pb-1 mt-6">Response Output Trace</h4>
                                  <pre className="text-[11px] font-mono whitespace-pre-wrap text-emerald-300">
{JSON.stringify(networkTrace.response.body, null, 2)}
                                  </pre>
                              </div>
                          </div>
                      )}

                      {!isExecuting && executionResult && activeTab === 'response' && (
                          <div className="absolute inset-0 overflow-y-auto p-6 custom-scrollbar text-zinc-200">
                              {executionResult.error ? (
                                  <div className="flex items-start gap-3 text-rose-400 bg-rose-500/10 p-4 rounded-md border border-rose-500/20">
                                      <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
                                      <div>
                                          <h4 className="font-bold text-sm mb-1">Pipeline Exception</h4>
                                          <p className="text-xs font-mono whitespace-pre-wrap">{executionResult.error}</p>
                                      </div>
                                  </div>
                              ) : (
                                  <div className="flex items-start gap-3">
                                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                                      <div className="w-full">
                                          <div className="prose prose-sm prose-invert max-w-none text-sm font-sans whitespace-pre-wrap leading-relaxed">
                                              {executionResult.rawText || executionResult.response ? (
                                                  <ReactMarkdown>{executionResult.rawText || executionResult.response}</ReactMarkdown>
                                              ) : (
                                                  <pre className="bg-black/50 p-3 rounded text-[11px] border border-zinc-800 font-mono text-zinc-300">
                                                      {JSON.stringify(executionResult, null, 2)}
                                                  </pre>
                                              )}
                                          </div>
                                      </div>
                                  </div>
                              )}
                          </div>
                      )}
                  </div>
              </Card>
          </div>
      </div>
    </div>
  );
}
