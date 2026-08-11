import React from 'react';
import { Input, Button, Label, Textarea, Tabs, TabsContent, TabsList, TabsTrigger } from '@appsimple/ui';
import { Settings2, X, ShieldCheck, Webhook, Play, Activity } from 'lucide-react';
import type { Node } from 'reactflow';
import { JsonTree } from './ai-workflow-canvas';
import { useDataModels, useModelData } from '../../data-objects/api/data';
import { SearchableSelect } from './searchable-select';

interface NodeConfigProps {
  activeNode: Node | null;
  onUpdate: (nodeId: string, newData: any) => void;
  onClose: () => void;
}

export function WorkflowNodeConfig({ activeNode, onUpdate, onClose }: NodeConfigProps) {
  const [localData, setLocalData] = React.useState<any>(null);
  const [aiProviders, setAiProviders] = React.useState<any[]>([]);
  const [mockContext, setMockContext] = React.useState<string>('{\n  \n}');
  const [testResult, setTestResult] = React.useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = React.useState<boolean>(false);
  const { data: models } = useDataModels();
  const [dataQueryMode, setDataQueryMode] = React.useState<'form' | 'json'>('form');

  const [transformerTestResult, setTransformerTestResult] = React.useState<any>(null);
  const [transformerError, setTransformerError] = React.useState<string | null>(null);

  React.useEffect(() => {
    // Phase 10.2: Dynamically query the internal API Gateway for active DB configs
    fetch('/api/ai/config/providers')
      .then(res => res.json())
      .then(data => setAiProviders(Array.isArray(data) ? data : []))
      .catch(console.error);
  }, []);

  React.useEffect(() => {
    if (activeNode) {
      setLocalData(activeNode.data);
      if (activeNode.data?.testInput) {
        setMockContext(activeNode.data.testInput);
      } else {
        setMockContext('{\n  \n}');
      }
      if (activeNode.data?.testOutput) {
        setTestResult(activeNode.data.testOutput);
      } else {
        setTestResult(null);
      }
    } else {
      setLocalData(null);
      setMockContext('{\n  \n}');
      setTestResult(null);
    }
  }, [activeNode]);

  // Sync logic for node-specific schema structures into the Transform mock sandbox
  React.useEffect(() => {
    if (!activeNode || !localData) return;
    
    let expectedFormat = localData.mockRawOutput;

    if (activeNode.type === 'llm_brain' && localData.outputSchema) {
        expectedFormat = localData.outputSchema;
    } else if (activeNode.type === 'ifElse') {
        expectedFormat = localData.trueReturnPayload || '{\n  "status": "approved"\n}';
    } else if (activeNode.type === 'api_tool' && localData.proxyBody) {
        expectedFormat = localData.proxyBody; 
    } else if (activeNode.type === 'data_query') {
        expectedFormat = localData.operation === 'findMany' ? '[\n  {\n    "id": "1"\n  }\n]' : '{\n  "id": "1"\n}';
    } else if (activeNode.type === 'trigger') {
        if (localData.mechanism === 'webhook' && localData.webhookSchema) {
            expectedFormat = localData.webhookSchema;
        } else {
            expectedFormat = '{\n  "payload": {}\n}';
        }
    } else if (activeNode.type === 'webhook_response' && localData.responseBody) {
        expectedFormat = localData.responseBody;
    }

    if (expectedFormat && expectedFormat !== localData.mockRawOutput) {
        const updated = { ...localData, mockRawOutput: expectedFormat };
        setLocalData(updated);
        onUpdate(activeNode.id, updated);
    }
  }, [
    activeNode?.id,
    activeNode?.type, 
    localData?.outputSchema, 
    localData?.trueReturnPayload, 
    localData?.proxyBody, 
    localData?.operation,
    localData?.mechanism,
    localData?.webhookSchema,
    localData?.responseBody
  ]);

  if (!activeNode || !localData) return null;

  const selectedNode = activeNode;
  const nodeData = localData;

  const handleDataUpdate = (key: string, value: any) => {
    const updated = { ...localData, [key]: value };
    setLocalData(updated);
    onUpdate(activeNode.id, updated);
  };

  const handleMultiDataUpdate = (updates: Record<string, any>) => {
    const updated = { ...localData, ...updates };
    setLocalData(updated);
    onUpdate(activeNode.id, updated);
  };

  const handleTestTransformer = () => {
    setTransformerError(null);
    setTransformerTestResult(null);
    try {
      const rawOutputStr = localData.mockRawOutput || '{\n  "id": "USR_123",\n  "email": "test@acme.com"\n}';
      const rawOutputObj = JSON.parse(rawOutputStr);
      const script = localData.transformScript || 'return rawOutput;';
      const transformFn = new Function('rawOutput', script);
      const result = transformFn(rawOutputObj);
      setTransformerTestResult(result);
    } catch (err: any) {
      setTransformerError(err.message || String(err));
    }
  };

  const handleTestRun = async () => {
    if (!selectedNode) return;
    setIsEvaluating(true);
    setTestResult(null);
    const snapData = localData;

    try {
      const response = await fetch('/api/ai/workflows/evaluate/node', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nodeType: selectedNode.type,
          nodeData: snapData,
          mockContext: mockContext
        })
      });

      const body = await response.json();
      if (body.success) {
        const outStr = JSON.stringify(body.output, null, 2);
        const rawStr = JSON.stringify(body.rawOutput, null, 2);
        setTestResult(outStr);
        const updated = { ...snapData, testOutput: outStr, mockRawOutput: rawStr };
        setLocalData(updated);
        onUpdate(activeNode.id, updated);
      } else {
        const errStr = `[EXECUTION FAILED]\n${body.error}`;
        setTestResult(errStr);
        const updated = { ...snapData, testOutput: errStr };
        setLocalData(updated);
        onUpdate(activeNode.id, updated);
      }
    } catch (e: any) {
      const errStr = `[NETWORK PANIC]\n${e.message || 'Gateway offline.'}`;
      setTestResult(errStr);
      const updated = { ...snapData, testOutput: errStr };
      setLocalData(updated);
      onUpdate(activeNode.id, updated);
    } finally {
      setIsEvaluating(false);
    }
  };



  const getNodeTheme = (type: string) => {
     switch (type) {
        case 'trigger': return { bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-500' };
        case 'llm_brain': return { bg: 'bg-purple-500/10', border: 'border-purple-500/20', text: 'text-purple-400' };
        case 'api_tool': return { bg: 'bg-blue-500/10', border: 'border-blue-500/20', text: 'text-blue-400' };
        case 'transform': return { bg: 'bg-pink-500/10', border: 'border-pink-500/20', text: 'text-pink-400' };
        case 'ifElse': return { bg: 'bg-slate-500/10', border: 'border-slate-500/20', text: 'text-slate-400' };
        case 'parallelFork': return { bg: 'bg-cyan-500/10', border: 'border-cyan-500/20', text: 'text-cyan-400' };
        case 'approval': return { bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-500' };
        case 'system_log': return { bg: 'bg-zinc-500/10', border: 'border-zinc-500/20', text: 'text-zinc-400' };
        case 'send_notification': return { bg: 'bg-rose-500/10', border: 'border-rose-500/20', text: 'text-rose-400' };
        case 'data_query': return { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-400' };
        case 'webhook_response': return { bg: 'bg-fuchsia-500/10', border: 'border-fuchsia-500/20', text: 'text-fuchsia-400' };
        default: return { bg: 'bg-muted/30', border: 'border-border', text: 'text-purple-500' };
     }
  };

  const theme = getNodeTheme(selectedNode.type || 'unknown');

  return (
    <div className="w-full h-full bg-background/95 backdrop-blur-md flex flex-col transform transition-transform duration-300">
      <div className={`p-4 border-b flex items-center justify-between shrink-0 ${theme.bg} ${theme.border}`}>
        <h3 className={`font-semibold flex items-center gap-2 ${theme.text}`}>
          <Settings2 className="w-4 h-4" />
          {nodeData.label || 'Node Studio'}
        </h3>
        <Button variant="ghost" size="sm" onClick={onClose} className={`h-8 w-8 p-0 hover:bg-black/20 ${theme.text}`}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      <Tabs defaultValue="metadata" className="flex flex-col h-full overflow-hidden">
        <TabsList className="w-full justify-start rounded-none border-b border-border bg-black/20 h-10 px-0">
          <TabsTrigger value="metadata" className="rounded-none data-[state=active]:bg-zinc-500/10 data-[state=active]:text-zinc-400 data-[state=active]:border-b-2 data-[state=active]:border-zinc-500 border-b-2 border-transparent h-full px-4 text-xs font-semibold">Metadata</TabsTrigger>
          <TabsTrigger value="inputs" className="rounded-none data-[state=active]:bg-violet-500/10 data-[state=active]:text-violet-400 data-[state=active]:border-b-2 data-[state=active]:border-violet-500 border-b-2 border-transparent h-full px-4 text-xs font-semibold">Inputs</TabsTrigger>
          <TabsTrigger value="output" className="rounded-none data-[state=active]:bg-purple-500/10 data-[state=active]:text-purple-400 data-[state=active]:border-b-2 data-[state=active]:border-purple-500 border-b-2 border-transparent h-full px-4 text-xs font-semibold">Output</TabsTrigger>
          <TabsTrigger value="transform" className="rounded-none data-[state=active]:bg-cyan-500/10 data-[state=active]:text-cyan-400 data-[state=active]:border-b-2 data-[state=active]:border-cyan-500 border-b-2 border-transparent h-full px-4 text-xs font-semibold">Transform</TabsTrigger>
          <TabsTrigger value="test" className="rounded-none data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 data-[state=active]:border-b-2 data-[state=active]:border-emerald-500 border-b-2 border-transparent h-full px-4 text-xs font-semibold">Testing</TabsTrigger>
        </TabsList>

        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          <TabsContent value="metadata" className="m-0 space-y-6 animate-in fade-in slide-in-from-right-4">
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Node Type</Label>
                <div className="font-mono text-sm mt-1 bg-zinc-900/50 p-2 rounded border">{selectedNode.type}</div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1 block">Display Label</Label>
                <Input 
                  value={nodeData.label || ''} 
                  onChange={(e) => handleDataUpdate('label', e.target.value)}
                  placeholder="Ex: Execute Stripe Refund"
                  className="font-mono text-sm"
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="inputs" className="m-0 space-y-6 animate-in fade-in slide-in-from-right-4">
            <div className="p-4 bg-violet-500/10 border border-violet-500/20 rounded-xl shadow-inner mb-2">
              <h4 className="font-semibold text-violet-400 text-sm mb-2">Input Payload Mapping</h4>
              <p className="text-[10px] text-zinc-400 leading-snug">
                Define the localized context trace bridging physical execution directly into this node's isolated scope natively.
              </p>
            </div>
            <div>
              <Label className="text-xs uppercase text-zinc-300 font-bold mb-2 block tracking-wider">Mock Context Object</Label>
              <Textarea 
                 value={mockContext} 
                 onChange={e => {
                   setMockContext(e.target.value);
                   handleDataUpdate('testInput', e.target.value);
                 }}
                 className="h-64 font-mono text-xs bg-black/60 border-zinc-800 text-violet-400 resize-none focus-visible:ring-violet-500 placeholder:text-zinc-700"
                 spellCheck={false}
              />
              <p className="text-[10px] text-zinc-500 mt-2 leading-relaxed">
                 Available globally within the node as `{"{{trigger.payload}}"}` or directly bound through prior edges natively matching exact data schemas.
              </p>
            </div>
          </TabsContent>

          <TabsContent value="output" className="m-0 space-y-6 animate-in fade-in slide-in-from-right-4">
            
          {/* Type-Specific Dynamic Configurations */}

          {/* A. TRIGGER NODES */}
          {selectedNode.type === 'trigger' && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4">
               <div>
                  <Label>Trigger Mechanism</Label>
                  <SearchableSelect 
                      value={nodeData.mechanism || 'cron'} 
                      onValueChange={(val) => handleDataUpdate('mechanism', val)}
                      placeholder="Select Trigger"
                      options={[
                        { label: "CRON Schedule", value: "cron" },
                        { label: "External Webhook", value: "webhook" },
                        { label: "Autonomous Agent Sub-Tool", value: "agent_tool" }
                      ]}
                  />
               </div>
               
               {(!nodeData.mechanism || nodeData.mechanism === 'cron') && (
                  <div>
                    <Label className="flex justify-between items-center mb-1">
                       <span>Schedule Frequency</span>
                    </Label>
                    <SearchableSelect 
                      value={nodeData.cronFrequency || 'custom'}
                      onValueChange={(val) => {
                         if (val === 'minute') handleMultiDataUpdate({ cronFrequency: val, cronExpression: '* * * * *' });
                         else if (val === 'hour') handleMultiDataUpdate({ cronFrequency: val, cronExpression: '0 * * * *' });
                         else if (val === 'day') handleMultiDataUpdate({ cronFrequency: val, cronExpression: '0 0 * * *' });
                         else if (val === 'week') handleMultiDataUpdate({ cronFrequency: val, cronExpression: '0 0 * * 0' });
                         else handleDataUpdate('cronFrequency', val);
                      }}
                      placeholder="Custom"
                      className="text-amber-500 focus-visible:ring-amber-500 font-mono text-xs"
                      options={[
                         { label: "Every Minute", value: "minute" },
                         { label: "Hourly Execution", value: "hour" },
                         { label: "Daily (Midnight)", value: "day" },
                         { label: "Weekly (Sunday)", value: "week" },
                         { label: "Custom Expression", value: "custom" }
                      ]}
                    />
                    
                    {(!nodeData.cronFrequency || nodeData.cronFrequency === 'custom') && (
                       <Input 
                          value={nodeData.cronExpression || ''} 
                          onChange={(e) => handleDataUpdate('cronExpression', e.target.value)}
                          placeholder="0 * * * *" 
                          className="font-mono mt-2 text-amber-500 font-bold focus-visible:ring-amber-500 bg-black/40 border-zinc-700"
                       />
                    )}
                    {(nodeData.cronFrequency && nodeData.cronFrequency !== 'custom') && (
                       <div className="mt-2 py-2 px-3 bg-black/40 border border-zinc-800 rounded-md font-mono font-bold text-xs text-amber-500/70 text-center tracking-widest shadow-inner">
                          {nodeData.cronExpression || '* * * * *'}
                       </div>
                    )}
                    <p className="text-[10px] text-zinc-500 mt-2 pl-1 leading-relaxed">Schedules utilize UTC timezone strictly ensuring absolute consistency across temporal executions natively.</p>
                  </div>
               )}

               {nodeData.mechanism === 'webhook' && (
                  <div className="space-y-4">
                     <div className="bg-purple-500/10 border border-purple-500/20 p-3 rounded-md">
                        <div className="flex items-center gap-2 mb-2">
                           <Webhook className="w-4 h-4 text-purple-400" />
                           <span className="text-[11px] font-bold uppercase tracking-widest text-purple-400">Webhook Connection Data</span>
                        </div>
                        <div className="space-y-2 mt-3 block">
                          <div className="flex items-stretch bg-black/40 border border-purple-900/40 rounded overflow-hidden">
                             <div className="bg-purple-900/40 text-purple-300 text-[9px] font-bold px-2 py-1 flex items-center justify-center border-r border-purple-900/40 min-w-[45px]">POST</div>
                             <code className="text-[10px] break-all p-1.5 text-cyan-300 w-full font-mono flex items-center">
                                {window.location.origin}/api/ai/workflows/webhook/{activeNode.id}
                             </code>
                          </div>
                          <div className="flex items-stretch bg-black/40 border border-purple-900/40 rounded overflow-hidden">
                             <div className="bg-emerald-900/40 text-emerald-300 text-[9px] font-bold px-2 py-1 flex items-center justify-center border-r border-emerald-900/40 min-w-[45px]">GET</div>
                             <code className="text-[10px] break-all p-1.5 text-emerald-300 w-full font-mono flex items-center">
                                {window.location.origin}/api/ai/workflows/webhook/{activeNode.id}?payload=%7B%22id%22:%221%22%7D
                             </code>
                          </div>
                        </div>
                     </div>

                     <div className="bg-zinc-900/50 p-3 rounded-md border border-zinc-800">
                        <Label>Expected Parameters Schema (JSON)</Label>
                        <Textarea 
                           value={nodeData.webhookSchema || '{\n  "event": "charge.succeeded",\n  "data": {\n    "amount": 500\n  }\n}'}
                           onChange={(e) => handleDataUpdate('webhookSchema', e.target.value)}
                           className="h-32 mt-2 font-mono text-[10px] focus-visible:ring-purple-500 bg-black/40 border-zinc-800 text-purple-300 resize-none shadow-inner"
                           spellCheck={false}
                        />
                        <p className="text-[10px] text-zinc-500 mt-2 leading-relaxed">
                           Defining parameters here explicitly formats precisely what this endpoint implicitly receives payloads as. The exact object graph maps directly recursively into the Mock Sandbox downstream seamlessly natively.
                        </p>
                     </div>
                  </div>
               )}

               {nodeData.mechanism === 'agent_tool' && (
                  <div>
                     <Label>Agent Tool Method Identifier</Label>
                     <Input 
                        value={nodeData.agentToolName || ''} 
                        onChange={(e) => handleDataUpdate('agentToolName', e.target.value)}
                        placeholder="e.g. fetch_invoice_details" 
                        className="font-mono mt-1 text-cyan-400 focus-visible:ring-cyan-500 bg-black/40 border-zinc-800"
                     />
                     <p className="text-[10px] text-zinc-500 mt-1 pl-1 tracking-wide">Exposes this entire workflow graph as a deterministic capability mapping explicitly towards specialized autonomous LLMs natively.</p>
                  </div>
               )}
            </div>
          )}

          {/* B. LLM BRAIN NODES */}
          {selectedNode.type === 'llm_brain' && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4">
              <div>
                 <Label>Cognitive Interoperability Provider</Label>
                 <SearchableSelect 
                     value={nodeData.providerId || aiProviders.find(p => p.provider?.toLowerCase() === nodeData.provider?.toLowerCase())?.id || ''} 
                     onValueChange={(val) => {
                         const selectedProvider = aiProviders.find(p => p.id === val);
                         if (selectedProvider) {
                             handleMultiDataUpdate({ providerId: val, provider: selectedProvider.provider, model: '' });
                         } else {
                             handleDataUpdate('providerId', val);
                         }
                     }}
                     placeholder="Select Authorized Brain"
                     options={
                       aiProviders.length === 0 
                         ? [{ label: "No Active Connectors Extracted", value: "none" }]
                         : aiProviders.map(provider => ({ label: provider.provider.toUpperCase(), value: provider.id }))
                     }
                 />
              </div>

              <div>
                 <Label>Model Execution Priority</Label>
                 <SearchableSelect 
                     value={nodeData.model || ''} 
                     onValueChange={(val) => handleDataUpdate('model', val)}
                     placeholder="Select Model Engine"
                     className="text-xs"
                     options={
                       (() => {
                         const provider = aiProviders.find(p => p.id === nodeData.providerId || p.provider?.toLowerCase() === nodeData.provider?.toLowerCase());
                         if (!nodeData.providerId && !nodeData.provider) return [{ label: "Select Provider First...", value: "none" }];
                         if (!provider?.allowedModels?.length) return [{ label: "No Models Authorized", value: "none" }];
                         return provider.allowedModels.map((modelOption: string) => ({ label: modelOption, value: modelOption }));
                       })()
                     }
                 />
              </div>

              <div>
                  <div className="flex items-center justify-between mb-1">
                     <Label>System Reasoning Context</Label>
                     <span className="text-[10px] text-purple-400 font-mono">Use {'{{node.output}}'} mapping</span>
                  </div>
                  <Textarea 
                     value={nodeData.systemPrompt || ''}
                     onChange={(e) => handleDataUpdate('systemPrompt', e.target.value)}
                     className="h-24 font-mono text-xs resize-none"
                     placeholder="You are an autonomous JSON processor..."
                  />
              </div>

              <div className="bg-zinc-950/50 p-3 rounded-md border border-zinc-800">
                  <div className="flex items-center justify-between mb-1">
                     <Label className="text-zinc-300">User Prompt Template</Label>
                     <span className="text-[10px] text-cyan-400 font-mono">Use {'{{trigger.payload}}'}</span>
                  </div>
                  <Textarea 
                     value={nodeData.promptTemplate || ''}
                     onChange={(e) => handleDataUpdate('promptTemplate', e.target.value)}
                     className="h-24 font-mono text-xs bg-black/50 text-cyan-300 border-zinc-800 resize-none focus-visible:ring-cyan-500"
                     placeholder="Evaluate the following payload: \n{{trigger.payload.message}}"
                  />
                  <p className="text-[10px] text-zinc-500 mt-2">Replaces the generic context dump. Write targeted prompts explicitly hydrating downstream intents.</p>
              </div>

              <div className="grid grid-cols-2 gap-4 bg-zinc-900/40 p-3 rounded-lg border border-zinc-800/50">
                 <div>
                    <Label className="text-[10px] uppercase text-zinc-500 tracking-widest font-bold">Temperature</Label>
                    <Input 
                       type="number" step="0.1" min="0" max="2"
                       value={nodeData.temperature !== undefined ? nodeData.temperature : 0.7}
                       onChange={(e) => handleDataUpdate('temperature', e.target.value)}
                       className="h-8 font-mono text-xs mt-1 bg-black/40 border-zinc-700 focus-visible:ring-purple-500 text-purple-400"
                    />
                 </div>
                 <div>
                    <Label className="text-[10px] uppercase text-zinc-500 tracking-widest font-bold">Max Tokens</Label>
                    <Input 
                       type="number" step="1"
                       value={nodeData.maxTokens !== undefined ? nodeData.maxTokens : 2048}
                       onChange={(e) => handleDataUpdate('maxTokens', e.target.value)}
                       className="h-8 font-mono text-xs mt-1 bg-black/40 border-zinc-700 focus-visible:ring-purple-500 text-purple-400"
                    />
                 </div>
                 <div>
                    <Label className="text-[10px] uppercase text-zinc-500 tracking-widest font-bold">Top P</Label>
                    <Input 
                       type="number" step="0.05" min="0" max="1"
                       value={nodeData.topP !== undefined ? nodeData.topP : 1.0}
                       onChange={(e) => handleDataUpdate('topP', e.target.value)}
                       className="h-8 font-mono text-xs mt-1 bg-black/40 border-zinc-700 focus-visible:ring-purple-500 text-purple-400"
                    />
                 </div>
                 <div>
                    <Label className="text-[10px] uppercase text-zinc-500 tracking-widest font-bold">Top K</Label>
                    <Input 
                       type="number" step="1"
                       value={nodeData.topK !== undefined ? nodeData.topK : 40}
                       onChange={(e) => handleDataUpdate('topK', e.target.value)}
                       className="h-8 font-mono text-xs mt-1 bg-black/40 border-zinc-700 focus-visible:ring-purple-500 text-purple-400"
                    />
                 </div>
              </div>

              <div className="bg-zinc-950 p-3 rounded-md border shadow-inner">
                  <div className="flex items-center justify-between mb-2">
                     <Label className="text-zinc-300">Strict JSON Output Cast</Label>
                     <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  </div>
                  <Textarea 
                     value={nodeData.outputSchema || '{\n  "summary": "string"\n}'}
                     onChange={(e) => handleDataUpdate('outputSchema', e.target.value)}
                     className="h-24 font-mono text-xs bg-black/50 text-emerald-400 border-zinc-800 resize-none focus-visible:ring-emerald-500"
                     spellCheck={false}
                  />
                  <p className="text-[10px] text-muted-foreground mt-2">Explicit structured JSON masking guaranteeing 100% deterministic downstream tool chains.</p>
              </div>
            </div>
          )}

          {/* C. API TOOL NODES */}
          {selectedNode.type === 'api_tool' && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4">
              <div className="flex gap-2">
                 <div className="w-1/3">
                    <Label className="text-xs uppercase font-semibold text-zinc-400 block mb-1">Method</Label>
                    <SearchableSelect 
                        value={nodeData.method || 'GET'} 
                        onValueChange={(val) => handleDataUpdate('method', val)}
                        placeholder="Method"
                        className="text-emerald-400"
                        options={[
                           { label: "GET", value: "GET" },
                           { label: "POST", value: "POST" },
                           { label: "PUT", value: "PUT" },
                           { label: "PATCH", value: "PATCH" },
                           { label: "DELETE", value: "DELETE" }
                        ]}
                    />
                 </div>
                 <div className="w-2/3">
                    <Label className="text-xs uppercase font-semibold text-zinc-400 block mb-1">Target URL</Label>
                    <Input 
                       value={nodeData.route || ''}
                       onChange={(e) => handleDataUpdate('route', e.target.value)}
                       placeholder="https://api.example.com/v1/users/{{trigger.payload.id}}"
                       className="font-mono text-xs placeholder:text-zinc-600"
                    />
                 </div>
              </div>

              <div>
                  <div className="flex items-center justify-between mb-1">
                     <Label>JSON Payload Body</Label>
                     <span className="text-[10px] text-emerald-400 font-mono">Use {'{{node.output}}'}</span>
                  </div>
                  <Textarea 
                     value={nodeData.proxyBody || '{\n  "status": "active"\n}'}
                     onChange={(e) => handleDataUpdate('proxyBody', e.target.value)}
                     className="h-32 font-mono text-xs mt-1 bg-black/40 border-zinc-700 focus-visible:ring-emerald-500 text-emerald-100"
                     spellCheck={false}
                  />
                  <p className="text-[10px] text-zinc-500 mt-2">
                     Headers structurally inject `Content-Type: application/json` implicitly. Hardcode manual integrations above natively mapping specific `Authorization` tokens.
                  </p>
              </div>

              <div>
                  <Label>Integration Hub Bond</Label>
                  <SearchableSelect 
                      value={nodeData.integrationId || 'none'} 
                      onValueChange={(val) => handleDataUpdate('integrationId', val)}
                      placeholder="Map Authenticated Provider"
                      className="text-xs"
                      options={[
                        { label: "No Persistent Authorization Required", value: "none" },
                        ...aiProviders.filter(p => !!p.apiKey).map(p => ({ label: `${p.name} Token (${p.provider.toUpperCase()})`, value: p.provider }))
                      ]}
                  />
              </div>
            </div>
          )}

          {/* D. IF / ELSE CONDITIONAL NODES */}
          {selectedNode.type === 'ifElse' && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 bg-slate-500/5 p-4 rounded-xl border border-slate-500/20">
               <div>
                  <Label className="mb-2 block">Conditional Evaluation Mask</Label>
                  <div className="flex gap-2">
                     <Input 
                        value={nodeData.evalProperty || ''}
                        onChange={(e) => {
                             handleMultiDataUpdate({
                                 evalProperty: e.target.value,
                                 condition: `${e.target.value} ${nodeData.evalOperator || '==='} ${nodeData.evalTarget || ''}`
                             });
                        }}
                        placeholder="{{trigger.score}}"
                        className="font-mono text-xs bg-black/40 border-zinc-700 w-1/3 text-amber-500 focus-visible:ring-slate-500"
                     />
                     <SearchableSelect 
                         value={nodeData.evalOperator || '==='} 
                         onValueChange={(val) => {
                             handleMultiDataUpdate({
                                 evalOperator: val,
                                 condition: `${nodeData.evalProperty || ''} ${val} ${nodeData.evalTarget || ''}`
                             });
                         }}
                         placeholder="Operator"
                         className="w-1/3 text-purple-400 focus-visible:ring-slate-500 font-mono text-xs"
                         options={[
                           { label: "Equals (===)", value: "===" },
                           { label: "Not Equals (!==)", value: "!==" },
                           { label: "Greater Than (>)", value: ">" },
                           { label: "Less Than (<)", value: "<" },
                           { label: "Greater Eq (>=)", value: ">=" },
                           { label: "Less Eq (<=)", value: "<=" },
                         ]}
                     />
                     <Input 
                        value={nodeData.evalTarget || ''}
                        onChange={(e) => {
                             handleMultiDataUpdate({
                                 evalTarget: e.target.value,
                                 condition: `${nodeData.evalProperty || ''} ${nodeData.evalOperator || '==='} ${e.target.value}`
                             });
                        }}
                        placeholder="0.85 or 'Success'"
                        className="font-mono text-xs bg-black/40 border-zinc-700 w-1/3 text-cyan-400 focus-visible:ring-slate-500"
                     />
                  </div>
               </div>

               <div>
                  <div className="flex items-center justify-between mb-2 mt-4">
                     <Label className="text-zinc-500">Raw JS Sandbox (Auto-Compiled)</Label>
                  </div>
                  <Textarea 
                     value={nodeData.condition || ''}
                     onChange={(e) => handleDataUpdate('condition', e.target.value)}
                     className="h-16 font-mono text-xs focus-visible:ring-slate-500 bg-black/60 border-zinc-800 text-zinc-400 resize-none selection:bg-slate-500/30"
                     placeholder="Ex: {{node_2.output.confidence}} > 0.85"
                  />
                  <p className="text-[10px] text-zinc-600 mt-2 leading-relaxed">
                     Condition will be strictly evaluated in a sandboxed V8 context resolving directly to deterministic boolean topological constraints inherently.
                  </p>
               </div>

               <div className="flex gap-4 mt-4 bg-black/20 p-3 rounded-lg border border-zinc-800/50">
                  <div className="w-1/2">
                     <Label className="text-emerald-500 mb-2 flex items-center gap-1 uppercase tracking-widest text-[9px] font-bold">True Payload</Label>
                     <Textarea 
                        value={nodeData.trueReturnPayload || '{\n  "status": "approved"\n}'}
                        onChange={(e) => handleDataUpdate('trueReturnPayload', e.target.value)}
                        className="h-24 font-mono text-[10px] focus-visible:ring-emerald-500 bg-black/60 border-emerald-900/30 text-emerald-400 resize-none selection:bg-emerald-500/30"
                        spellCheck={false}
                     />
                  </div>
                  <div className="w-1/2">
                     <Label className="text-rose-500 mb-2 flex items-center gap-1 uppercase tracking-widest text-[9px] font-bold">False Payload</Label>
                     <Textarea 
                        value={nodeData.falseReturnPayload || '{\n  "status": "rejected"\n}'}
                        onChange={(e) => handleDataUpdate('falseReturnPayload', e.target.value)}
                        className="h-24 font-mono text-[10px] focus-visible:ring-rose-500 bg-black/60 border-rose-900/30 text-rose-400 resize-none selection:bg-rose-500/30"
                        spellCheck={false}
                     />
                  </div>
               </div>
            </div>
          )}

          {/* E. PARALLEL FORK NODES */}
          {selectedNode.type === 'parallelFork' && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 bg-cyan-500/5 p-4 rounded-xl border border-cyan-500/20">
               <div>
                  <Label>Fork Execution Mode</Label>
                  <SearchableSelect 
                      value={nodeData.forkMode || 'all'} 
                      onValueChange={(val) => handleDataUpdate('forkMode', val)}
                      placeholder="Promise Resolution Type"
                      className="border-cyan-500/30"
                      options={[
                        { label: "Wait for All (Promise.all)", value: "all" },
                        { label: "First to Complete (Promise.race)", value: "race" },
                        { label: "First Constructive (Promise.any)", value: "any" }
                      ]}
                  />
                  <p className="text-[10px] text-muted-foreground mt-3 leading-relaxed text-center px-2">
                     The Execution Orchestrator dynamically detects out-bound edges linked to this junction, traversing all targets concurrently based on this resolution schema.
                  </p>
               </div>
            </div>
          )}

          {/* F. ARRAY ITERATOR NODES */}
          {selectedNode.type === 'iterator' && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 bg-indigo-500/5 p-4 rounded-xl border border-indigo-500/20">
               <div>
                  <Label className="mb-2 block text-indigo-400">Target Array JSON Path</Label>
                  <Input 
                     value={nodeData.arrayPath || ''}
                     onChange={(e) => handleDataUpdate('arrayPath', e.target.value)}
                     placeholder="{{data_query.output.data}}"
                     className="font-mono text-xs bg-black/40 border-zinc-700 text-indigo-300 focus-visible:ring-indigo-500"
                  />
                  <p className="text-[10px] text-zinc-500 mt-2 leading-relaxed">
                     The explicit path to the array object within the upstream context. The orchestrator will iteratively evaluate all downstream nodes connected to the 'Repeat Loop' edge for each array element natively.
                  </p>
               </div>
            </div>
          )}

        {/* F. DATA TRANSFORM NODES */}
          {selectedNode.type === 'transform' && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4">
               <div>
                  <div className="flex items-center justify-between mb-2">
                     <Label>Transformation Script (Javascript)</Label>
                     <span className="text-[10px] text-pink-400 font-mono">Use {'{{node.output}}'}</span>
                  </div>
                  <Textarea 
                     value={nodeData.logicScript || 'return {};'}
                     onChange={(e) => handleDataUpdate('logicScript', e.target.value)}
                     className="h-32 font-mono text-xs focus-visible:ring-pink-500 bg-zinc-950/90 text-pink-300"
                     placeholder="return { mapped_id: {{trigger.id}} };"
                     spellCheck={false}
                  />
                  <p className="text-[10px] text-muted-foreground mt-2 leading-relaxed">
                     Logic resolves inside a pure V8 Isolate bypassing window access. Map outputs functionally explicitly avoiding side-effect bounds.
                  </p>
               </div>
            </div>
          )}

        {/* G. SYSTEM LOG NODES */}
          {selectedNode.type === 'system_log' && (
             <div className="space-y-4 animate-in fade-in slide-in-from-right-4 bg-zinc-900/50 p-4 rounded-xl border border-zinc-800">
               <div>
                  <Label>Log Severity Threshold</Label>
                  <SearchableSelect 
                      value={nodeData.severity || 'INFO'} 
                      onValueChange={(val) => handleDataUpdate('severity', val)}
                      placeholder="INFO"
                      options={[
                        { label: "INFO (Trace)", value: "INFO" },
                        { label: "WARNING (Alert)", value: "WARN" },
                        { label: "ERROR (Critical)", value: "ERROR" }
                      ]}
                  />
               </div>
               <div>
                  <div className="flex items-center justify-between mb-2">
                     <Label>Diagnostic Message</Label>
                     <span className="text-[10px] text-zinc-500 font-mono">Use {'{{node.output}}'}</span>
                  </div>
                  <Textarea 
                     value={nodeData.message || ''}
                     onChange={(e) => handleDataUpdate('message', e.target.value)}
                     className="h-24 font-mono text-xs focus-visible:ring-zinc-500 bg-black/40 border-zinc-700"
                     placeholder="Exception triggered: {{n2.output.error}}"
                     spellCheck={false}
                  />
               </div>
             </div>
          )}

          {/* H. NOTIFICATION NODES */}
          {selectedNode.type === 'send_notification' && (
             <div className="space-y-4 animate-in fade-in slide-in-from-right-4 bg-rose-500/5 p-4 rounded-xl border border-rose-500/20">
               <div>
                  <Label>Recipient Address</Label>
                  <Input 
                     value={nodeData.recipient || ''}
                     onChange={(e) => handleDataUpdate('recipient', e.target.value)}
                     className="font-mono text-xs mt-1 bg-black/40 border-zinc-700 focus-visible:ring-rose-500"
                     placeholder="alerts@acme.com or {{trigger.email}}"
                  />
               </div>
               <div>
                  <Label>Subject Header</Label>
                  <Input 
                     value={nodeData.subject || ''}
                     onChange={(e) => handleDataUpdate('subject', e.target.value)}
                     className="font-mono text-xs mt-1 bg-black/40 border-zinc-700 focus-visible:ring-rose-500"
                     placeholder="New Sign Up: {{trigger.name}}"
                  />
               </div>
               <div>
                  <div className="flex items-center justify-between mb-2">
                     <Label>Email Body Payload</Label>
                  </div>
                  <Textarea 
                     value={nodeData.body || ''}
                     onChange={(e) => handleDataUpdate('body', e.target.value)}
                     className="h-32 font-mono text-xs focus-visible:ring-rose-500 bg-black/40 border-zinc-700"
                     placeholder="Hello {{trigger.name}}, we received your request..."
                     spellCheck={false}
                  />
               </div>
             </div>
          )}

          {/* I. DATA QUERY NODES */}
          {selectedNode.type === 'data_query' && (
             <div className="space-y-4 animate-in fade-in slide-in-from-right-4 bg-emerald-500/5 p-4 rounded-xl border border-emerald-500/20">
               <div>
                  <Label>Native Database Table</Label>
                  <SearchableSelect 
                      value={nodeData.modelTarget || ''} 
                      onValueChange={(val) => handleDataUpdate('modelTarget', val)}
                      placeholder="Select Postgres Model"
                      className="focus-visible:ring-emerald-500"
                      options={(models || []).map((m: any) => ({
                         label: m.name,
                         value: m.name.charAt(0).toLowerCase() + m.name.slice(1)
                      }))}
                  />
               </div>
               <div>
                  <Label>Query Operation</Label>
                  <SearchableSelect 
                      value={nodeData.operation || 'findMany'} 
                      onValueChange={(val) => handleDataUpdate('operation', val)}
                      placeholder="Read (findMany)"
                      className="focus-visible:ring-emerald-500"
                      options={[
                        { label: "Query Multiple (findMany)", value: "findMany" },
                        { label: "Query Unique (findFirst)", value: "findFirst" },
                        { label: "Insert Record (create)", value: "create" }
                      ]}
                  />
               </div>
               <div>
                  <div className="flex items-center justify-between mb-2">
                     <Label>Data Payload Mapping</Label>
                     <div className="flex bg-zinc-900 border border-zinc-800 rounded-md p-0.5">
                       <button onClick={() => setDataQueryMode('form')} className={`text-[10px] px-2 py-1 rounded-sm transition-colors ${dataQueryMode === 'form' ? 'bg-emerald-500/20 text-emerald-400 font-bold' : 'text-zinc-500 hover:text-zinc-300'}`}>Form Builder</button>
                       <button onClick={() => setDataQueryMode('json')} className={`text-[10px] px-2 py-1 rounded-sm transition-colors ${dataQueryMode === 'json' ? 'bg-emerald-500/20 text-emerald-400 font-bold' : 'text-zinc-500 hover:text-zinc-300'}`}>Raw JSON</button>
                     </div>
                  </div>
                  {dataQueryMode === 'json' ? (
                     <Textarea 
                        value={nodeData.queryFilter || '{\n\n}'}
                        onChange={(e) => handleDataUpdate('queryFilter', e.target.value)}
                        className="h-48 font-mono text-xs text-emerald-400 focus-visible:ring-emerald-500 bg-black/40 border-zinc-700"
                        placeholder='{\n  "email": "{{trigger.userEmail}}"\n}'
                        spellCheck={false}
                     />
                  ) : (
                     <DataQueryFormBuilder 
                        models={models}
                        nodeData={nodeData}
                        handleDataUpdate={handleDataUpdate}
                     />
                  )}
               </div>
             </div>
          )}

          {/* J. WEBHOOK RESPONSE NODES */}
          {selectedNode.type === 'webhook_response' && (
             <div className="space-y-4 animate-in fade-in slide-in-from-right-4 bg-fuchsia-500/5 p-4 rounded-xl border border-fuchsia-500/20">
               <div>
                  <Label>HTTP Response Status Code</Label>
                  <SearchableSelect 
                      value={nodeData.statusCode?.toString() || '200'} 
                      onValueChange={(val) => handleDataUpdate('statusCode', parseInt(val, 10))}
                      placeholder="200 OK"
                      className="focus-visible:ring-fuchsia-500 text-fuchsia-400"
                      options={[
                        { label: "200 Success (OK)", value: "200" },
                        { label: "201 Created", value: "201" },
                        { label: "202 Accepted", value: "202" },
                        { label: "400 Bad Request", value: "400" },
                        { label: "401 Unauthorized", value: "401" },
                        { label: "404 Not Found", value: "404" },
                        { label: "500 Server Error", value: "500" }
                      ]}
                  />
               </div>
               <div>
                  <div className="flex items-center justify-between mb-2">
                     <Label>Response Body Export (JSON)</Label>
                     <span className="text-[10px] text-fuchsia-400 font-mono tracking-widest hidden sm:block">Resolves to Context Payload</span>
                  </div>
                  <Textarea 
                     value={nodeData.responseBody || '{\n  "success": true,\n  "data": {"status": "resolved"}\n}'}
                     onChange={(e) => handleDataUpdate('responseBody', e.target.value)}
                     className="h-32 font-mono text-xs focus-visible:ring-fuchsia-500 bg-black/40 border-fuchsia-900/40 text-fuchsia-300 resize-none shadow-inner"
                     spellCheck={false}
                  />
                  <p className="text-[10px] text-zinc-500 mt-2 leading-relaxed">
                     This exact templated JSON payload constitutes strictly the final outbound transmission concluding the original inbound synchronous trace reliably.
                  </p>
               </div>
             </div>
          )}

           {/* GLOBAL NODE EXPECTED OUTPUT FORMAT (For nodes without dedicated schema fields) */}
           {['llm_brain', 'ifElse', 'webhook_response'].includes(selectedNode.type || '') === false && (
             <div className="mt-8 pt-6 border-t border-zinc-800/50 animate-in fade-in">
                <div className="flex items-center justify-between mb-3">
                   <Label className="text-zinc-300">Expected Output Format</Label>
                   <span className="text-[10px] text-cyan-500 font-mono tracking-widest uppercase font-bold bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">Seeds Transform Sandbox</span>
                </div>
                <Textarea 
                   value={nodeData.mockRawOutput || '{\n  "id": "USR_123"\n}'}
                   onChange={(e) => handleDataUpdate('mockRawOutput', e.target.value)}
                   className="h-32 font-mono text-xs focus-visible:ring-cyan-500 bg-black/60 border-zinc-800 text-cyan-400 resize-none shadow-inner"
                   spellCheck={false}
                />
                <p className="text-[10px] text-zinc-500 mt-2 leading-relaxed">
                   Define the structural JSON blueprint this node identically resolves to. This format signature automatically maps directly into the Mock Sandbox downstream for Transformation testing logic natively.
                </p>
             </div>
           )}
          </TabsContent>

          {/* --- TRANSFORM TAB --- */}
          <TabsContent value="transform" className="m-0 space-y-6 animate-in fade-in slide-in-from-right-4">
             {/* Tier 1: Raw Output Mock Sandbox */}
             <div className="space-y-3 bg-zinc-950/60 p-4 rounded-xl border border-zinc-800/80">
                <Label className="text-[11px] text-zinc-300 uppercase tracking-widest font-bold flex items-center gap-2">
                   Raw Output Export (Mock Sandbox)
                </Label>
                <Textarea 
                   value={nodeData.mockRawOutput || '{\n  "id": "USR_123",\n  "email": "test@acme.com"\n}'}
                   onChange={(e) => handleDataUpdate('mockRawOutput', e.target.value)}
                   className="h-32 font-mono text-xs focus-visible:ring-zinc-500 bg-black/80 border-zinc-800 text-amber-400 resize-none selection:bg-amber-500/30"
                   spellCheck={false}
                   placeholder='{\n  "id": "var_123"\n}'
                />
             </div>

             {/* Tier 2: Post-Execution Transformer */}
             <div className="space-y-3 bg-zinc-950/40 p-4 rounded-xl border border-cyan-900/30 overflow-hidden relative group">
                <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/5 to-transparent pointer-events-none" />
                <div className="relative z-10 space-y-3">
                  <Label className="text-[11px] text-cyan-400 uppercase tracking-widest font-bold flex items-center justify-between">
                    <span>Post-Execution Transformer (JS)</span>
                  </Label>
                  <Textarea 
                     value={nodeData.transformScript || 'return rawOutput;'}
                     onChange={(e) => {
                         handleDataUpdate('transformScript', e.target.value);
                         setTransformerTestResult(null);
                         setTransformerError(null);
                     }}
                     className="h-32 font-mono text-[11px] focus-visible:ring-cyan-500 bg-black/60 border-cyan-900/50 text-cyan-300 resize-none selection:bg-cyan-500/30 shadow-inner"
                     spellCheck={false}
                     placeholder="return { mapped_id: rawOutput.id };"
                  />
                  <p className="text-[10px] text-zinc-500 mt-2 ml-1 leading-snug">
                     Executes immediately after the node resolves. The node's structural payload is available as the `rawOutput` binding.
                  </p>
                </div>
             </div>

             {/* Tier 3: Interactive Sandbox Executor */}
             <div className="space-y-4 bg-black/40 p-4 rounded-xl border border-zinc-800/80 shadow-inner">
                <Button 
                   onClick={handleTestTransformer}
                   className="w-full bg-cyan-600 hover:bg-cyan-500 hover:shadow-[0_0_15px_rgba(6,182,212,0.4)] text-white font-bold tracking-wide transition-all uppercase text-xs h-9"
                >
                   <Activity className="w-4 h-4 mr-2" /> Test Transformer Pipeline
                </Button>

                {(transformerTestResult !== null || transformerError !== null) && (
                   <div className="mt-4 pt-4 border-t border-zinc-900 animate-in fade-in slide-in-from-top-2">
                       <Label className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold mb-3 block">Transformed Output</Label>
                       <div className="p-4 bg-zinc-950 border border-zinc-900 rounded-lg overflow-x-auto min-h-[100px]">
                           {transformerError ? (
                               <div className="text-rose-500 font-mono text-xs whitespace-pre-wrap leading-relaxed">{transformerError}</div>
                           ) : (
                               <JsonTree data={transformerTestResult} />
                           )}
                       </div>
                   </div>
                )}
             </div>
          </TabsContent>

        {/* --- NODE SANDBOX TAB --- */}
        <TabsContent value="test" className="m-0 space-y-4 animate-in fade-in slide-in-from-right-4">
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl shadow-inner mb-4">
                 <h4 className="font-semibold text-emerald-400 text-sm mb-2">Execution Sandbox</h4>
                 <p className="text-[10px] text-zinc-400 leading-snug">
                   Execute this localized node isolating dependencies. Inputs, Outputs, and Transformations are computed in real-time deterministically.
                 </p>
              </div>

              <div className="pt-2">
                 <Button 
                    onClick={handleTestRun}
                    disabled={isEvaluating}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 hover:shadow-[0_0_15px_rgba(16,185,129,0.4)] text-zinc-100 font-bold tracking-wide transition-all data-[disabled=true]:opacity-50"
                 >
                    <Play className="w-4 h-4 mr-2" /> {isEvaluating ? 'Evaluating...' : 'Execute Mock Trace'}
                 </Button>
              </div>

              {testResult && (
                 <div className="mt-4 pt-4 border-t border-zinc-800 animate-in fade-in">
                    <Label className="text-xs uppercase text-zinc-300 font-bold mb-2 block tracking-wider">Evaluation Output Result</Label>
                    <Textarea 
                       readOnly
                       value={testResult}
                       className="h-48 font-mono text-xs bg-zinc-950/90 border-zinc-800 text-zinc-300 resize-none focus-visible:ring-zinc-500"
                       spellCheck={false}
                    />
                 </div>
              )}
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
// CACHE BUST 1

function RelationFieldDropdown({ relationToModel, value, onChange }: { relationToModel: string, value: string, onChange: (v: string) => void }) {
  const { data: records, isLoading } = useModelData(relationToModel.charAt(0).toLowerCase() + relationToModel.slice(1));
  
  const options = React.useMemo(() => {
     return (records || []).map((r: any) => ({
       label: r.name || r.title || r.email || r.id,
       value: r.id
     }));
  }, [records]);

  return (
    <SearchableSelect 
       value={value} 
       onValueChange={onChange} 
       options={options} 
       placeholder={isLoading ? `Loading ${relationToModel}...` : `Select ${relationToModel}`} 
    />
  );
}

function DataQueryFormBuilder({ models, nodeData, handleDataUpdate }: { models: any[], nodeData: any, handleDataUpdate: (k: string, v: any) => void }) {
  const activeDbModel = React.useMemo(() => {
    if (!models || !nodeData.modelTarget) return null;
    return models.find((m: any) => (m.name.charAt(0).toLowerCase() + m.name.slice(1)) === nodeData.modelTarget);
  }, [models, nodeData.modelTarget]);

  const parsedFilter = React.useMemo(() => {
    try {
      const parsed = JSON.parse(nodeData.queryFilter || '{}');
      return typeof parsed === 'object' && parsed !== null ? parsed : {};
    } catch(e) { return {}; }
  }, [nodeData.queryFilter]);

  const handleFieldUpdate = (fieldName: string, value: string) => {
    const updated = { ...parsedFilter };
    if (!value) delete updated[fieldName];
    else updated[fieldName] = value;
    handleDataUpdate('queryFilter', JSON.stringify(updated, null, 2));
  };

  if (!activeDbModel) {
    return <div className="text-xs text-zinc-500 italic mt-2 p-3 border border-zinc-800 rounded-md bg-zinc-950/50">Select a Database Table above to load the schema builder.</div>;
  }

  const fields = activeDbModel.fields || [];
  
  // Phase 14: Relational bindings
  const relationFields = fields.filter((f: any) => f.kind === 'object' && !f.isList && f.relationFromFields && f.relationFromFields.length > 0);
  const relationScalarNames = new Set(relationFields.flatMap((f: any) => f.relationFromFields || []));

  const requiredFields = fields.filter((f: any) => f.isRequired && !f.hasDefaultValue && !f.isUpdatedAt && f.kind === 'scalar' && !relationScalarNames.has(f.name));
  const optionalFields = fields.filter((f: any) => !f.isRequired && !f.hasDefaultValue && !f.isUpdatedAt && f.kind === 'scalar' && !relationScalarNames.has(f.name));
  const autoGenFields = fields.filter((f: any) => (f.hasDefaultValue || f.isUpdatedAt) && f.kind === 'scalar' && !relationScalarNames.has(f.name));

  const renderFieldInput = (f: any) => {
     if (f.type === 'Json') {
        return (
          <Textarea 
             value={parsedFilter[f.name] || ''}
             onChange={e => handleFieldUpdate(f.name, e.target.value)}
             placeholder={`Nested ${f.type} Object`}
             className="h-20 text-xs font-mono focus-visible:ring-emerald-500/50 border-zinc-800 bg-zinc-950 resize-none placeholder:text-zinc-700"
             spellCheck={false}
          />
        );
     }
     return (
        <Input 
           value={parsedFilter[f.name] || ''}
           onChange={e => handleFieldUpdate(f.name, e.target.value)}
           placeholder={f.isRequired ? `Context map for ${f.name} (${f.type})` : `Optional ${f.type}`}
           className={`h-8 text-xs font-mono focus-visible:ring-emerald-500/50 border-zinc-800 ${f.isRequired ? 'bg-zinc-950' : 'bg-zinc-950/50 text-zinc-300 placeholder:text-zinc-700'}`}
        />
     );
  };

  return (
    <div className="space-y-4 mt-3 bg-black/40 p-4 rounded-lg border border-zinc-800/80">
      {requiredFields.length > 0 && (
         <div className="space-y-3">
            <h4 className="text-[10px] font-bold text-rose-400 uppercase tracking-widest border-b border-zinc-800/60 pb-1.5">Required Bounds</h4>
            {requiredFields.map((f: any) => (
              <div key={f.name}>
                <Label className="text-xs text-zinc-300 flex items-center mb-1">{f.name} <span className="text-rose-500 ml-1.5 text-[10px]">*</span></Label>
                {renderFieldInput(f)}
              </div>
            ))}
         </div>
      )}

      {relationFields.length > 0 && (
         <div className="space-y-3">
            <h4 className="text-[10px] font-bold text-amber-500/80 uppercase tracking-widest border-b border-zinc-800/60 pb-1.5">Relational Bindings</h4>
            {relationFields.map((f: any) => {
              const scalarName = f.relationFromFields[0];
              const isRequired = fields.find((sf: any) => sf.name === scalarName)?.isRequired;
              return (
                <div key={f.name}>
                  <Label className="text-xs text-zinc-300 flex items-center mb-1">
                    {f.name} <span className="text-zinc-500 ml-2 text-[10px]">({f.type})</span>
                    {isRequired && <span className="text-rose-500 ml-1.5 text-[10px]">*</span>}
                  </Label>
                  <RelationFieldDropdown 
                     relationToModel={f.type}
                     value={parsedFilter[scalarName] || ''}
                     onChange={v => handleFieldUpdate(scalarName, v)}
                  />
                  <div className="text-[9px] text-zinc-600 mt-1 font-mono px-1">↳ binds to scalar '{scalarName}'</div>
                </div>
              );
            })}
         </div>
      )}

      {optionalFields.length > 0 && (
         <div className="space-y-3">
            <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-800/60 pb-1.5">Optional Mappings</h4>
            {optionalFields.map((f: any) => (
              <div key={f.name}>
                <Label className="text-xs text-zinc-400 mb-1 block">{f.name}</Label>
                {renderFieldInput(f)}
              </div>
            ))}
         </div>
      )}

      {autoGenFields.length > 0 && (
         <div className="space-y-3 opacity-60">
            <h4 className="text-[10px] font-bold text-cyan-500/50 uppercase tracking-widest border-b border-zinc-900 pb-1.5">Auto-Generated Vectors</h4>
            <div className="grid grid-cols-2 gap-2">
              {autoGenFields.map((f: any) => (
                <div key={f.name} className="flex items-center space-x-2 bg-black/60 p-2 rounded-md border border-zinc-900/50">
                  <span className="text-[10px] font-mono text-zinc-500">{f.name}</span>
                  <span className="text-[9px] text-zinc-600 uppercase font-bold tracking-wider">({f.type})</span>
                </div>
              ))}
            </div>
         </div>
      )}
    </div>
  );
}
