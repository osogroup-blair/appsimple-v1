import { useCallback, useMemo, useEffect, useRef } from 'react';
import type { NodeChange, EdgeChange, Node } from 'reactflow';
import ReactFlow, {
  Controls,
  Background,
  MiniMap,
  applyNodeChanges,
  applyEdgeChanges,
  ReactFlowProvider,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useState } from 'react';
import { useBlueprintStore } from '../../store/blueprint-store';
import { useCanvasStore } from '../../store/canvas-store';
import { transformFlowGraph } from '../../utils/graph-transformer';
import { flowNodeTypes } from './flow-nodes';
import { CanvasToolbar } from './canvas-toolbar';
import { Badge } from '@appsimple/ui';
import { ArrowRight, Zap } from 'lucide-react';

function FlowCanvasInner({ onNodeClick }: { onNodeClick?: (entityId: string, entityType: string) => void }) {
  const blueprint = useBlueprintStore((s) => s.blueprint);
  const savedPositions = useCanvasStore((s) => s.nodePositions['flow']);
  const updateNodePosition = useCanvasStore((s) => s.updateNodePosition);
  const mountedRef = useRef(false);

  const { nodes: initialNodes, edges: initialEdges } = useMemo(() => {
    if (!blueprint) return { nodes: [], edges: [] };
    return transformFlowGraph(blueprint, savedPositions);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blueprint]);

  const [nodes, setNodes] = useState<Node[]>(initialNodes);
  const [edges, setEdges] = useState(initialEdges);

  // Re-sync when blueprint STRUCTURE changes (entity added/removed), but skip on first mount
  // to avoid overwriting saved positions already applied via useMemo → useState
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (!blueprint) return;
    const { nodes: newNodes, edges: newEdges } = transformFlowGraph(blueprint, savedPositions);
    setNodes(newNodes);
    setEdges(newEdges);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blueprint?.flow_items.length, blueprint?.user_groups.length]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      setNodes((nds) => applyNodeChanges(changes, nds));
      // Persist position changes
      changes.forEach((change) => {
        if (change.type === 'position' && change.position && change.dragging === false) {
          updateNodePosition('flow', change.id, change.position);
        }
      });
    },
    [updateNodePosition]
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      if (!onNodeClick) return;
      const id = node.data?.entityId || node.data?.refId;
      if (id) {
        onNodeClick(id, node.type || '');
      }
    },
    [onNodeClick]
  );

  if (!blueprint || nodes.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-zinc-500">
        <div className="text-center space-y-3">
          <ArrowRight className="w-12 h-12 mx-auto opacity-30" />
          <p className="text-sm font-medium">No Flow Items defined</p>
          <p className="text-xs text-zinc-600 max-w-xs">
            Add Flow Items in the Blueprint Explorer to visualize data movement between actors.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col w-full h-full min-h-0 relative">
      {/* Legend */}
      <div className="absolute top-4 left-4 z-20 flex flex-col gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/20 text-[10px]">
            <span className="w-2 h-2 rounded-full bg-blue-400 mr-1.5 inline-block" /> User
          </Badge>
          <Badge variant="outline" className="bg-indigo-500/10 text-indigo-400 border-indigo-500/20 text-[10px]">
            <span className="w-2 h-2 rounded-full bg-indigo-400 mr-1.5 inline-block" /> System
          </Badge>
          <Badge variant="outline" className="bg-purple-500/10 text-purple-400 border-purple-500/20 text-[10px]">
            <span className="w-2 h-2 rounded-full bg-purple-400 mr-1.5 inline-block" /> Agent
          </Badge>
          <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/20 text-[10px]">
            <span className="w-2 h-2 rounded-full bg-amber-400 mr-1.5 inline-block" /> Workflow
          </Badge>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge variant="outline" className="bg-zinc-800/80 text-zinc-300 border-zinc-600/30 text-[9px] gap-1">
            <Zap className="w-2.5 h-2.5 text-amber-400" /> Runtime — click to open in Intelligence
          </Badge>
        </div>
      </div>

      {/* Toolbar */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
        <CanvasToolbar canvasType="flow" />
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={flowNodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.2}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
      >
        <Controls
          position="top-right"
          showFitView={false}
          showInteractive={false}
          showZoom={false}
          className="!bg-transparent !border-none !shadow-none"
        />
        <Background gap={20} size={1} color="#27272a" />
        <MiniMap
          nodeColor={(node) => {
            if (node.type?.includes('user')) return '#60a5fa';
            if (node.type?.includes('agent')) return '#a78bfa';
            if (node.type?.includes('workflow')) return '#fbbf24';
            if (node.type?.includes('system')) return '#818cf8';
            return '#34d399';
          }}
          maskColor="rgba(0, 0, 0, 0.7)"
          className="!bg-zinc-900 !border-zinc-700/50"
          pannable
          zoomable
        />
      </ReactFlow>
    </div>
  );
}

export function FlowCanvas(props: { onNodeClick?: (entityId: string, entityType: string) => void }) {
  return (
    <ReactFlowProvider>
      <FlowCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
