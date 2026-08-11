import { useState, useCallback } from 'react';
import ReactFlow, { 
  Background, 
  Controls, 
  MiniMap, 
  addEdge, 
  BackgroundVariant
} from 'reactflow';
import type { Node, Edge, Connection } from 'reactflow';
import 'reactflow/dist/style.css';

// Simulated API Lifecycle & Dependency Graph representing Phase 4 mappings
const initialNodes: Node[] = [
  { 
    id: 'domain-1', 
    data: { label: 'Domain: Core Commerce' }, 
    position: { x: 250, y: 25 }, 
    type: 'input',
    style: { background: '#18181b', color: '#e4e4e7', border: '1px solid #27272a', borderRadius: '8px', width: 250, textAlign: 'center' } 
  },
  { 
    id: 'feature-1', 
    data: { label: 'Feature: Automated Checkout' }, 
    position: { x: 250, y: 125 }, 
    style: { background: '#09090b', color: '#a1a1aa', border: '1px solid #27272a', borderRadius: '8px', width: 250, textAlign: 'center' } 
  },
  { 
    id: 'api-1', 
    data: { label: 'API: POST /orders (PRODUCTION)' }, 
    position: { x: 250, y: 225 }, 
    style: { background: '#064e3b', color: '#34d399', border: '1px solid #059669', borderRadius: '8px', width: 250, textAlign: 'center', fontWeight: 'bold' } 
  },
  { 
    id: 'api-2', 
    data: { label: 'API: GET /users/cards (DEPRECATED)' }, 
    position: { x: 50, y: 350 }, 
    style: { background: '#7f1d1d', color: '#f87171', border: '1px solid #dc2626', borderRadius: '8px', width: 250, textAlign: 'center' } 
  },
  { 
    id: 'api-3', 
    data: { label: 'API: POST /fraud-scan (STAGING)' }, 
    position: { x: 450, y: 350 }, 
    style: { background: '#1e3a8a', color: '#60a5fa', border: '1px solid #2563eb', borderRadius: '8px', width: 250, textAlign: 'center' } 
  }
];

const initialEdges: Edge[] = [
  { id: 'e1', source: 'domain-1', target: 'feature-1', animated: true, style: { stroke: '#a1a1aa' } },
  { id: 'e2', source: 'feature-1', target: 'api-1', animated: true, style: { stroke: '#34d399' } },
  { id: 'e3', source: 'api-1', target: 'api-2', label: 'BLOCKED DEPENDENCY', animated: true, style: { stroke: '#dc2626', strokeWidth: 2 }, labelStyle: { fill: '#f87171', fontWeight: 700 } },
  { id: 'e4', source: 'api-1', target: 'api-3', label: 'evaluating schema', animated: true, style: { stroke: '#60a5fa' } },
];

export function DependencyGraph() {
  const [nodes] = useState<Node[]>(initialNodes);
  const [edges, setEdges] = useState<Edge[]>(initialEdges);

  const onConnect = useCallback((params: Connection) => setEdges((eds) => addEdge(params, eds)), [setEdges]);

  return (
    <div className="w-full h-full flex flex-col pt-8">
      <div className="px-8 pb-4">
        <h2 className="text-2xl font-semibold tracking-tight">Governance Blast-Radius Simulator</h2>
        <p className="text-sm text-muted-foreground">Instantly map out abstract API consequences across integrated Application domains natively before deploying.</p>
        
        <div className="flex gap-4 mt-6">
           <div className="flex items-center gap-2 text-xs"><span className="w-3 h-3 rounded-full bg-[#059669]"></span> Production (Safe)</div>
           <div className="flex items-center gap-2 text-xs"><span className="w-3 h-3 rounded-full bg-[#2563eb]"></span> Staging</div>
           <div className="flex items-center gap-2 text-xs"><span className="w-3 h-3 rounded-full bg-[#dc2626]"></span> Deprecated (CI/CD Blocked)</div>
        </div>
      </div>
      
      <div className="flex-1 min-h-[500px] border-t border-zinc-800 bg-zinc-950/50">
        <ReactFlow 
          nodes={nodes} 
          edges={edges} 
          onConnect={onConnect}
          fitView
          attributionPosition="bottom-right"
        >
          <Background color="#27272a" variant={BackgroundVariant.Dots} gap={16} />
          <Controls className="bg-zinc-900 border-zinc-800 fill-zinc-400" />
          <MiniMap nodeColor={(node) => {
             if (node.id.includes('api-1')) return '#064e3b';
             if (node.id.includes('api-2')) return '#7f1d1d';
             if (node.id.includes('api-3')) return '#1e3a8a';
             return '#18181b';
          }} maskColor="rgba(0, 0, 0, 0.4)" style={{ backgroundColor: '#09090b' }} />
        </ReactFlow>
      </div>
    </div>
  );
}
