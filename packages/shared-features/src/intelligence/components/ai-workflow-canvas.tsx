import * as React from 'react';
import type { Node, Edge, Connection, NodeChange, EdgeChange, ReactFlowInstance } from 'reactflow';
import ReactFlow, {
  Controls,
  Background,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Button, Textarea } from '@appsimple/ui';
import { PanelRight, Play, X, Database, ListTree } from 'lucide-react';
import { WorkflowNodeConfig } from './workflow-node-config';
import { IfElseNode, ParallelForkNode, ApprovalNode, TriggerNode, BrainNode, ApiToolNode, TransformNode, SystemLogNode, NotificationNode, DataQueryNode, WebhookResponseNode, ArrayIteratorNode, WhileLoopNode } from './nodes/logic-nodes';

export const JsonTree = ({ data, name, path = '' }: { data: any, name?: string, path?: string }) => {
  const handleCopy = (e: React.MouseEvent, copyPath: string) => {
      e.stopPropagation();
      e.preventDefault();
      if (!copyPath) return;
      navigator.clipboard.writeText(`{{${copyPath}}}`);
      const target = e.currentTarget as HTMLElement;
      const original = target.innerText;
      target.innerText = 'Copied!';
      target.style.color = '#34d399';
      setTimeout(() => { target.innerText = original; target.style.color = ''; }, 1000);
  };

  if (typeof data !== 'object' || data === null) {
     const val = typeof data === 'string' ? `"${data}"` : String(data);
     const color = typeof data === 'string' ? 'text-emerald-400' : typeof data === 'number' ? 'text-amber-400' : typeof data === 'boolean' ? 'text-purple-400' : 'text-zinc-500';
     return (
       <div className="flex font-mono text-xs py-0.5 group/val items-center">
          {name && <span className="text-cyan-400 font-bold mr-2">"{name}":</span>}
          <span className={color}>{val}</span>
          {path && (
             <button onClick={(e) => handleCopy(e, path)} className="ml-3 opacity-0 group-hover/val:opacity-100 text-[9px] bg-zinc-800 text-zinc-300 px-1.5 py-0.5 rounded border border-zinc-700 hover:bg-zinc-700 transition-all font-sans whitespace-nowrap">
                Copy Path
             </button>
          )}
       </div>
     );
  }
  const isArray = Array.isArray(data);
  const keys = Object.keys(data);
  if (keys.length === 0) {
     return (
       <div className="flex font-mono text-xs py-0.5 group/val items-center">
          {name && <span className="text-cyan-400 font-bold mr-2">"{name}":</span>}
          <span className="text-zinc-500">{isArray ? '[]' : '{}'}</span>
          {path && (
             <button onClick={(e) => handleCopy(e, path)} className="ml-3 opacity-0 group-hover/val:opacity-100 text-[9px] bg-zinc-800 text-zinc-300 px-1.5 py-0.5 rounded border border-zinc-700 hover:bg-zinc-700 transition-all font-sans whitespace-nowrap">
                Copy Path
             </button>
          )}
       </div>
     );
  }
  return (
    <details open className="font-mono text-xs group/details">
       <summary className="cursor-pointer hover:bg-zinc-800/50 rounded flex items-center py-0.5 select-none list-none [&::-webkit-details-marker]:hidden relative">
          <span className="w-4 h-4 inline-flex items-center justify-center text-zinc-500 group-open/details:rotate-90 transition-transform text-[10px]">▶</span>
          {name && <span className="text-cyan-400 font-bold mr-2">"{name}":</span>}
          <span className="text-zinc-500">{isArray ? '[' : '{'}</span>
          {path && (
             <button onClick={(e) => handleCopy(e, path)} className="ml-3 opacity-0 group-hover/details:opacity-100 text-[9px] bg-zinc-800 text-zinc-300 px-1.5 py-0.5 rounded border border-zinc-700 hover:bg-zinc-700 transition-all font-sans absolute right-2 whitespace-nowrap z-10">
                Copy Path
             </button>
          )}
       </summary>
       <div className="pl-4 ml-2 border-l border-zinc-700/50">
          {keys.map((k) => {
             const childPath = path ? (isArray ? `${path}[${k}]` : `${path}.${k}`) : k;
             return <JsonTree key={k} name={isArray ? undefined : k} data={data[k]} path={childPath} />;
          })}
       </div>
       <div className="ml-2 text-zinc-500">{isArray ? ']' : '}'}</div>
    </details>
  );
};

const nodeTypes = {
  trigger: TriggerNode,
  llm_brain: BrainNode,
  api_tool: ApiToolNode,
  transform: TransformNode,
  iterator: ArrayIteratorNode,
  whileLoop: WhileLoopNode,
  ifElse: IfElseNode,
  parallelFork: ParallelForkNode,
  approval: ApprovalNode,
  system_log: SystemLogNode,
  send_notification: NotificationNode,
  data_query: DataQueryNode,
  webhook_response: WebhookResponseNode
};

interface AiWorkflowCanvasProps {
  initialNodes?: Node[];
  initialEdges?: Edge[];
  onChange?: (data: { nodes: Node[], edges: Edge[] }) => void;
  rehydrationContext?: any;
}

export function AiWorkflowCanvas({ initialNodes = [], initialEdges = [], onChange, rehydrationContext }: AiWorkflowCanvasProps) {
  const [nodes, setNodes] = React.useState<Node[]>(initialNodes);
  const [edges, setEdges] = React.useState<Edge[]>(initialEdges);
  const [activeNodeId, setActiveNodeId] = React.useState<string | null>(null);
  const [showStudio, setShowStudio] = React.useState(true);
  const [reactFlowInstance, setReactFlowInstance] = React.useState<ReactFlowInstance | null>(null);
  const reactFlowWrapper = React.useRef<HTMLDivElement>(null);

  // Global Simulator State
  const [showConsole, setShowConsole] = React.useState(false);
  const [showDataTree, setShowDataTree] = React.useState(false);
  const [globalSimulationContext, setGlobalSimulationContext] = React.useState<any>({});
  
  const [triggerPayloadStr, setTriggerPayloadStr] = React.useState(() => {
     const trigger = initialNodes?.find(n => n.type === 'trigger');
     if (trigger?.data?.testInput) {
         try {
             const parsed = JSON.parse(trigger.data.testInput);
             if (parsed.trigger?.payload) return JSON.stringify(parsed.trigger.payload, null, 2);
             return JSON.stringify(parsed, null, 2);
         } catch(e) { return trigger.data.testInput; }
     }
     return '{\n  "mock_override": "true"\n}';
  });
  const [simulationLogs, setSimulationLogs] = React.useState<{time: string, msg: string, type: 'info'|'error'|'success'}[]>([]);
  const [isSimulating, setIsSimulating] = React.useState(false);
  const [finalSimulationOutput, setFinalSimulationOutput] = React.useState<any>(null);

  const addLog = React.useCallback((msg: string, type: 'info'|'error'|'success' = 'info') => {
      setSimulationLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), msg, type }]);
  }, []);

  const runSimulation = async () => {
     setIsSimulating(true);
     setSimulationLogs([]);
     setFinalSimulationOutput(null);
     setNodes(nds => nds.map(n => ({ ...n, data: { ...n.data, executionStatus: 'idle' } })));

     let triggerPayload = {};
     try { 
         triggerPayload = JSON.parse(triggerPayloadStr); 
     } catch (e: any) {
         addLog(`Invalid Trigger Payload: ${e.message}`, 'error');
         setIsSimulating(false);
         return;
     }

     const startNode = nodes.find(n => n.type === 'trigger');
     if (!startNode) {
         addLog('Simulation aborted: No trigger node found.', 'error');
         setIsSimulating(false);
         return;
     }

     let contextObj: any = {};
     try {
         contextObj = startNode.data?.testInput ? JSON.parse(startNode.data.testInput) : {};
     } catch(e) {
         contextObj = {};
     }

     if (!contextObj.trigger) {
         contextObj.trigger = { payload: triggerPayload };
     }
     
     setGlobalSimulationContext(contextObj);

     // startNode already resolved above

     addLog('Global trace simulation started...', 'info');
     const queue = [startNode];
     
     while (queue.length > 0) {
         const current = queue.shift()!;
         setNodes(nds => nds.map(n => n.id === current.id ? { ...n, data: { ...n.data, executionStatus: 'running' } } : n));
         addLog(`[EXEC] Node: ${current.data.label || current.type}`);

         try {
             // Mock network delay for UX visualization natively
             await new Promise(r => setTimeout(r, 600));

             const res = await fetch('/api/ai/workflows/evaluate/node', {
                 method: 'POST',
                 headers: { 'Content-Type': 'application/json' },
                 body: JSON.stringify({
                     nodeType: current.type,
                     nodeData: current.data,
                     mockContext: contextObj
                 })
             });
             const body = await res.json();
             
             if (!body.success) throw new Error(body.error);
             
             setNodes(nds => nds.map(n => n.id === current.id ? { ...n, data: { ...n.data, executionStatus: 'success' } } : n));
             addLog(`[OK] Node ${current.id} resolved successfully.`, 'success');

             const signatureKey = `${current.id}_${current.type}`;
             contextObj[signatureKey] = body.output;
             contextObj.node = { output: body.output };
             setGlobalSimulationContext({...contextObj});

             let nextEdges = edges.filter(e => e.source === current.id);
             
             // Client-side execution simplified: Enqueue all topological targets
             const targetNodes = nextEdges.map(e => nodes.find(n => n.id === e.target)).filter(Boolean) as Node[];
             for (const t of targetNodes) {
                 if (!queue.find(q => q.id === t.id)) queue.push(t);
             }

             // If this node has no downstream edges processing next, it is a terminal leaf
             if (targetNodes.length === 0) {
                 setFinalSimulationOutput(body.output);
             }

         } catch (e: any) {
             setNodes(nds => nds.map(n => n.id === current.id ? { ...n, data: { ...n.data, executionStatus: 'error' } } : n));
             addLog(`[CRASH] Node ${current.id} Exception: ${e.message}`, 'error');
             break; 
         }
     }

     addLog('Trace execution cycle finished.', 'info');
     setIsSimulating(false);
  };

  React.useEffect(() => {
     if (activeNodeId) setShowStudio(true);
  }, [activeNodeId]);

  // Bubble up mutations natively to parent persistence components
  React.useEffect(() => {
     if (onChange) onChange({ nodes, edges });
  }, [nodes, edges, onChange]);

  // Phase 2: React Hydration Replay Mechanics
  React.useEffect(() => {
     if (rehydrationContext && Object.keys(rehydrationContext).length > 0) {
        setGlobalSimulationContext(rehydrationContext);
        
        setNodes(nds => nds.map(n => {
           const signatureKey = `${n.id}_${n.type}`;
           if (rehydrationContext[signatureKey] || rehydrationContext[n.id]?.output) {
               const output = rehydrationContext[n.id]?.output || rehydrationContext[signatureKey];
               return {
                  ...n,
                  data: {
                     ...n.data,
                     testOutput: JSON.stringify(output, null, 2),
                     pinnedData: true,
                     executionStatus: 'success'
                  }
               };
           }
           if (rehydrationContext[n.id]?.error) {
               return { ...n, data: { ...n.data, executionStatus: 'error' } };
           }
           return n;
        }));

        setShowDataTree(true);
        addLog('Canvas hydrated with historical production execution context.', 'success');
     }
  }, [rehydrationContext, addLog]);

  const activeNode = activeNodeId ? nodes.find(n => n.id === activeNodeId) || null : null;

  const handleNodeUpdate = (nodeId: string, newData: any) => {
    setNodes((nds) => {
      let isTestOutputChanged = false;
      const mappedNodes = nds.map((n) => {
        if (n.id === nodeId) {
          if (n.data?.testOutput !== newData.testOutput) {
             isTestOutputChanged = true;
          }
          return { ...n, data: newData };
        }
        return n;
      });

      if (isTestOutputChanged && newData.testOutput) {
         // Auto-propagate state down the graph dynamically mapping explicitly to workflow runner context shape
         const childIds = edges.filter(e => e.source === nodeId).map(e => e.target);
         
         let parentOutputObj = {};
         try {
             parentOutputObj = typeof newData.testOutput === 'string' ? JSON.parse(newData.testOutput) : newData.testOutput;
         } catch(e) {}

         return mappedNodes.map(n => {
            if (childIds.includes(n.id)) {
               let currentTestInput = {};
               try {
                  currentTestInput = n.data?.testInput ? JSON.parse(n.data.testInput) : {};
               } catch(e) {}
               
               const sourceNode = nds.find(node => node.id === nodeId);
               const signatureKey = sourceNode ? `${sourceNode.id}_${sourceNode.type}` : nodeId;

               // Inject the parent output structurally under the designated signature key
               const hydratedContext = {
                  ...currentTestInput,
                  [signatureKey]: parentOutputObj,
                  node: { output: parentOutputObj }
               };

               return {
                  ...n,
                  data: {
                     ...n.data,
                     testInput: JSON.stringify(hydratedContext, null, 2)
                  }
               };
            }
            return n;
         });
      }

      return mappedNodes;
    });
  };

  const onDragOver = React.useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = React.useCallback((event: React.DragEvent) => {
    event.preventDefault();

    const type = event.dataTransfer.getData('application/reactflow');
    const label = event.dataTransfer.getData('application/reactflow-label');

    if (!type || !reactFlowInstance) return;

    // Project raw screen coordinates into localized internal Canvas geometries
    const position = reactFlowInstance.screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });

    const newNode: Node = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      position,
      data: { label }
    };

    setNodes((nds) => [...nds, newNode]);
  }, [reactFlowInstance]);

  const onNodesChange = React.useCallback(
    (changes: NodeChange[]) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );
  
  const onEdgesChange = React.useCallback(
    (changes: EdgeChange[]) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  const onConnect = React.useCallback(
    (params: Connection | Edge) => {
      setEdges((eds) => addEdge(params, eds));
      
      setNodes((nds) => {
        const sourceNode = nds.find(n => n.id === params.source);
        const targetNode = nds.find(n => n.id === params.target);
        
        if (sourceNode && targetNode) {
           const signatureKey = `${sourceNode.id}_${sourceNode.type}`;
           
           let currentTestInput = {};
           try {
               currentTestInput = targetNode.data?.testInput ? JSON.parse(targetNode.data.testInput) : {};
           } catch(e) {
               currentTestInput = {};
           }

           let sourceOutput = {};
           if (sourceNode.data?.testOutput) {
              try { sourceOutput = typeof sourceNode.data.testOutput === 'string' ? JSON.parse(sourceNode.data.testOutput) : sourceNode.data.testOutput; } catch(e){}
           } else if (sourceNode.data?.mockRawOutput) {
              try { sourceOutput = typeof sourceNode.data.mockRawOutput === 'string' ? JSON.parse(sourceNode.data.mockRawOutput) : sourceNode.data.mockRawOutput; } catch(e){}
           }

           const hydratedContext = {
               ...currentTestInput,
               [signatureKey]: sourceOutput
           };

           return nds.map(n => {
              if (n.id === targetNode.id) {
                 return {
                    ...n,
                    data: {
                       ...n.data,
                       testInput: JSON.stringify(hydratedContext, null, 2)
                    }
                 };
              }
              return n;
           });
        }
        return nds;
      });
    },
    []
  );

  // Dynamically calculate Upstream Topological Schema recursively matching Make/n8n structural bounds
  const visualContextTree = React.useMemo(() => {
     if (!activeNodeId) return globalSimulationContext;

     const upstreamNodes = new Set<string>();
     const queue = [activeNodeId];
     
     while(queue.length > 0) {
        const current = queue.shift()!;
        const incomingEdges = edges.filter(e => e.target === current);
        for (const e of incomingEdges) {
           if (!upstreamNodes.has(e.source)) {
              upstreamNodes.add(e.source);
              queue.push(e.source);
           }
        }
     }

     if (upstreamNodes.size === 0) return globalSimulationContext;

     const tree: any = { trigger: { payload: {} } }; 
     
     Array.from(upstreamNodes).forEach(nodeId => {
        const n = nodes.find(n => n.id === nodeId);
        if (n) {
           let outputSchema = {};
           if (n.data?.mockRawOutput) {
              try { outputSchema = JSON.parse(n.data.mockRawOutput); } catch(e){}
           } else if (n.data?.testOutput) {
              try { outputSchema = JSON.parse(n.data.testOutput); } catch(e){}
           }
           
           if (globalSimulationContext[nodeId]?.output) {
              outputSchema = globalSimulationContext[nodeId].output;
           }

           tree[nodeId] = {
              _nodeType: n.type,
              _label: n.data?.label || n.type,
              output: outputSchema
           };
        }
     });

     return tree;
  }, [activeNodeId, nodes, edges, globalSimulationContext]);

  return (
    <div className="flex-1 flex w-full h-full min-h-[600px] bg-zinc-950/40 relative min-w-0 overflow-hidden" ref={reactFlowWrapper}>
      <div className="flex-1 flex w-full relative h-full min-w-0 overflow-hidden">
        
        {/* Global Context Left Sidebar */}
        {showDataTree && (
           <div className="w-[400px] min-w-[400px] max-w-[400px] shrink-0 h-full bg-zinc-950 border-r border-zinc-700/50 shadow-2xl overflow-hidden flex flex-col z-40 transition-all duration-300">
               <div className="p-4 border-b border-zinc-800 bg-zinc-900/50 flex justify-between items-center">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-cyan-500 flex items-center gap-2">
                     <ListTree className="w-4 h-4" /> Global Context
                  </h3>
                  <Button variant="ghost" size="icon" className="h-6 w-6 hover:bg-zinc-800" onClick={() => setShowDataTree(false)}><X className="w-3 h-3 text-zinc-400" /></Button>
               </div>
               <div className="p-3 bg-black/40 border-b border-zinc-800">
                  <p className="text-[10px] text-zinc-500 leading-tight">
                     {activeNodeId ? "Showing dynamic Upstream Data mapping for selected node." : "This tree represents the live data object traversing your sequence. Values dynamically populate natively during a Simulation."}
                  </p>
               </div>
               <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                  {Object.keys(visualContextTree).length === 0 ? (
                     <div className="text-zinc-600 italic text-xs text-center py-8">Run the Simulator or connect upstream nodes to hydrate schema.</div>
                  ) : (
                     <JsonTree data={visualContextTree} />
                  )}
               </div>
           </div>
        )}

        <div id="ai-canvas-v2" className="flex-1 min-w-0 relative flex flex-col h-full overflow-hidden">
          <div className="flex-1 w-full h-full relative min-w-0 overflow-hidden">
            <div className="absolute top-4 right-4 z-50 flex gap-2">
               <Button onClick={() => setShowConsole(!showConsole)} variant="outline" className="bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-emerald-400 shadow-xl">
                  <Play className="w-4 h-4 mr-2" /> Simulator
               </Button>
               <Button onClick={() => setShowDataTree(!showDataTree)} variant="outline" className={`${showDataTree ? 'bg-cyan-900 border-cyan-800 text-cyan-300' : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-cyan-400'} shadow-xl transition-all`}>
                  <Database className="w-4 h-4 mr-2" /> Data Tree
               </Button>
               {activeNodeId && (
                  <Button variant="outline" size="icon" onClick={() => setShowStudio(!showStudio)} className="bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100 shadow-xl opacity-80 hover:opacity-100">
                     <PanelRight className="w-4 h-4" />
                  </Button>
               )}
            </div>
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onInit={setReactFlowInstance}
              onDrop={onDrop}
              onDragOver={onDragOver}
              onNodeClick={(_, node) => setActiveNodeId(node.id)}
              onPaneClick={() => setActiveNodeId(null)}
              fitView
            >
              <Controls className="bg-zinc-900 border-zinc-800 fill-zinc-400" />
              <Background gap={16} size={1} color="#3f3f46" />
            </ReactFlow>
          </div>
        </div>
        
        {/* Right Sidebar Simulator */}
        {showConsole && (
            <div className="w-[400px] min-w-[400px] max-w-[400px] shrink-0 h-full bg-zinc-950 border-l border-zinc-700/50 shadow-2xl overflow-hidden flex flex-col z-40 transition-all duration-300 animate-in slide-in-from-right-4">
               <div className="p-4 border-b border-zinc-800 flex flex-col shrink-0 bg-black/40">
                  <h3 className="text-zinc-300 font-bold text-xs uppercase tracking-widest mb-3 flex items-center justify-between">
                     Wait for Webhook Trace
                     <Button variant="ghost" size="icon" className="h-5 w-5 hover:bg-zinc-800" onClick={() => setShowConsole(false)}><X className="w-3 h-3 text-zinc-500 hover:text-white" /></Button>
                  </h3>
                  <Textarea 
                      value={triggerPayloadStr}
                      onChange={e => setTriggerPayloadStr(e.target.value)}
                      className="h-32 font-mono text-[11px] bg-black/60 border-zinc-900 text-emerald-400 focus-visible:ring-emerald-500 resize-none p-3 shadow-inner"
                      spellCheck={false}
                  />
                  <Button 
                      onClick={runSimulation}
                      disabled={isSimulating}
                      className="w-full mt-4 bg-emerald-600 hover:bg-emerald-500 hover:shadow-[0_0_15px_rgba(16,185,129,0.3)] text-white font-bold transition-all h-9 text-xs"
                  >
                      {isSimulating ? 'Simulating Trace...' : 'MOCK HTTP TRIGGER'}
                  </Button>
               </div>
               
               <div className="flex-1 border-b border-zinc-800 bg-zinc-900/60 flex flex-col overflow-hidden">
                  <h3 className="text-zinc-500 font-bold text-[10px] uppercase tracking-widest p-2 bg-black/40 border-b border-zinc-800 text-center shadow-inner shrink-0">Pipeline Trace Logs</h3>
                  <div className="flex-1 overflow-y-auto p-3 font-mono text-[10px] custom-scrollbar space-y-2">
                      {simulationLogs.map((log, i) => (
                          <div key={i} className={`flex gap-3 ${log.type === 'error' ? 'text-rose-400' : log.type === 'success' ? 'text-emerald-400/90' : 'text-zinc-400'} animate-in fade-in`}>
                              <span className="text-zinc-600 shrink-0 font-bold">[{log.time}]</span>
                              <span className="break-words tracking-wide leading-tight">{log.msg}</span>
                          </div>
                      ))}
                      {simulationLogs.length === 0 && <div className="text-zinc-600 italic mt-2 text-center">Awaiting HTTP sequence trigger...</div>}
                  </div>
               </div>

               <div className="flex-1 bg-black/90 flex flex-col overflow-hidden">
                  <h3 className="text-cyan-500 font-bold text-[10px] uppercase tracking-widest p-2 border-b border-zinc-900 text-center shadow-sm shrink-0">Terminal Workflow Output</h3>
                  <div className="flex-1 overflow-y-auto p-4 custom-scrollbar text-[10px]">
                      {finalSimulationOutput ? (
                         <JsonTree data={{ final_output: finalSimulationOutput }} />
                      ) : (
                         <div className="text-zinc-700 italic flex items-center justify-center h-full text-center px-4 leading-relaxed">Complete execution graph to resolve final object bounds.</div>
                      )}
                  </div>
               </div>
            </div>
        )}

        {/* 60% Absolute Overlay Modal Node Studio */}
        {activeNodeId && showStudio && (
          <div id="ai-studio-v2" className="absolute top-0 right-0 h-full w-[60%] shrink-0 bg-zinc-950/95 backdrop-blur-3xl border-l border-emerald-500/30 shadow-[-15px_0_50px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col z-50 animate-in slide-in-from-right-8 duration-300">
               <div className="flex-1 h-full w-full overflow-y-auto min-w-0 custom-scrollbar">
                 <WorkflowNodeConfig 
                   activeNode={activeNode} 
                   onUpdate={handleNodeUpdate}
                   onClose={() => { setActiveNodeId(null); setShowStudio(true); }} 
                 />
               </div>
          </div>
        )}
      </div>
    </div>
  );
}
// CACHE BUST 1
