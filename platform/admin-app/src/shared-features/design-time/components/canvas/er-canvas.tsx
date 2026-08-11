import { useCallback, useMemo, useEffect, useState, useRef } from 'react';
import type { Node, NodeChange, EdgeChange } from 'reactflow';
import ReactFlow, {
  Background,
  MiniMap,
  applyNodeChanges,
  applyEdgeChanges,
  ReactFlowProvider,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useBlueprintStore } from '../../store/blueprint-store';
import { useCanvasStore } from '../../store/canvas-store';
import { transformERGraph } from '../../utils/graph-transformer';
import { erNodeTypes } from './er-nodes';
import { CanvasToolbar } from './canvas-toolbar';
import { Badge } from '@appsimple/ui';
import { Database } from 'lucide-react';

function ERCanvasInner({ onNodeClick }: { onNodeClick?: (objectId: string) => void }) {
  const blueprint = useBlueprintStore((s) => s.blueprint);
  const savedPositions = useCanvasStore((s) => s.nodePositions['entity-relationship']);
  const updateNodePosition = useCanvasStore((s) => s.updateNodePosition);
  const mountedRef = useRef(false);

  const { nodes: layoutedNodes, edges: layoutedEdges } = useMemo(() => {
    if (!blueprint) return { nodes: [], edges: [] };
    return transformERGraph(blueprint.business_objects, savedPositions);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blueprint]);

  const [nodes, setNodes] = useState<Node[]>(layoutedNodes);
  const [edges, setEdges] = useState(layoutedEdges);

  // Re-sync on blueprint structure changes, skip initial mount
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (!blueprint) return;
    const { nodes: newNodes, edges: newEdges } = transformERGraph(
      blueprint.business_objects,
      savedPositions
    );
    setNodes(newNodes);
    setEdges(newEdges);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blueprint?.business_objects.length]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      setNodes((nds) => applyNodeChanges(changes, nds));
      changes.forEach((change) => {
        if (change.type === 'position' && change.position && change.dragging === false) {
          updateNodePosition('entity-relationship', change.id, change.position);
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
      if (onNodeClick && node.data?.entityId) {
        onNodeClick(node.data.entityId);
      }
    },
    [onNodeClick]
  );

  if (!blueprint || nodes.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-zinc-500">
        <div className="text-center space-y-3">
          <Database className="w-12 h-12 mx-auto opacity-30" />
          <p className="text-sm font-medium">No Business Objects defined</p>
          <p className="text-xs text-zinc-600 max-w-xs">
            Add Business Objects in the Blueprint Explorer to visualize entity relationships.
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
          <Badge variant="outline" className="bg-indigo-500/10 text-indigo-400 border-indigo-500/20 text-[10px]">
            <span className="w-2 h-2 rounded-full bg-indigo-500 mr-1.5 inline-block" /> Master
          </Badge>
          <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/20 text-[10px]">
            <span className="w-2 h-2 rounded-full bg-amber-500 mr-1.5 inline-block" /> Transactional
          </Badge>
          <Badge variant="outline" className="bg-slate-500/10 text-slate-400 border-slate-500/20 text-[10px]">
            <span className="w-2 h-2 rounded-full bg-slate-400 mr-1.5 inline-block" /> Reference
          </Badge>
          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px]">
            <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5 inline-block" /> Analytical
          </Badge>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[9px] text-zinc-500 flex items-center gap-1">
            <span className="w-4 border-t-2 border-indigo-400 inline-block" /> has_many
          </span>
          <span className="text-[9px] text-zinc-500 flex items-center gap-1">
            <span className="w-4 border-t-2 border-purple-400 border-dashed inline-block" /> belongs_to
          </span>
          <span className="text-[9px] text-zinc-500 flex items-center gap-1">
            <span className="w-4 border-t-2 border-emerald-400 inline-block" /> generates
          </span>
          <span className="text-[9px] text-zinc-500 flex items-center gap-1">
            <span className="w-4 border-t-2 border-amber-400 border-dashed inline-block" /> references
          </span>
        </div>
      </div>

      {/* Stats */}
      <div className="absolute top-4 right-4 z-20">
        <Badge variant="outline" className="bg-zinc-900/50 text-zinc-400 border-zinc-700/50 text-[10px]">
          {nodes.length} objects · {edges.length} relationships
        </Badge>
      </div>

      {/* Toolbar */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
        <CanvasToolbar canvasType="entity-relationship" />
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={erNodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.15}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={20} size={1} color="#27272a" />
        <MiniMap
          nodeColor={(node) => node.data?.color || '#818cf8'}
          maskColor="rgba(0, 0, 0, 0.7)"
          className="!bg-zinc-900 !border-zinc-700/50"
          pannable
          zoomable
        />
      </ReactFlow>
    </div>
  );
}

export function ERCanvas(props: { onNodeClick?: (objectId: string) => void }) {
  return (
    <ReactFlowProvider>
      <ERCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
