import { useCallback, useMemo, useEffect, useState, useRef } from 'react';
import type { Node, Edge, NodeChange, EdgeChange, Connection } from 'reactflow';
import { MarkerType } from 'reactflow';
import ReactFlow, {
  Background,
  MiniMap,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  ReactFlowProvider,
  useReactFlow,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useBlueprintStore } from '../../store/blueprint-store';
import { useCanvasStore } from '../../store/canvas-store';
import { transformStateGraph } from '../../utils/graph-transformer';
import { stateNodeTypes } from './state-nodes';
import { CanvasToolbar } from './canvas-toolbar';
import { Button, Badge } from '@appsimple/ui';
import { generateId } from '../../utils/id-generator';
import { ID_PREFIXES } from '../../types/blueprint-v3';
import {
  Circle,
  Square,
  Octagon,
  XCircle,
  Plus,
  MousePointer,
  GitBranch,
} from 'lucide-react';

// ─── Mode Types ──────────────────────────────────────────────

type EditorMode = 'select' | 'add-state' | 'add-transition';
type NewStateType = 'Open' | 'Closed' | 'Transient' | 'Terminal';

// ─── Inner Component (needs ReactFlowProvider) ───────────────

function StateMachineCanvasInner() {
  const blueprint = useBlueprintStore((s) => s.blueprint);
  const updateStateModel = useBlueprintStore((s) => s.updateStateModel);
  const activeModelId = useCanvasStore((s) => s.activeStateModelId);
  const setActiveModelId = useCanvasStore((s) => s.setActiveStateModelId);
  const savedPositions = useCanvasStore((s) => s.nodePositions['state-machine']);
  const updateNodePosition = useCanvasStore((s) => s.updateNodePosition);
  const { screenToFlowPosition } = useReactFlow();

  const [mode, setMode] = useState<EditorMode>('select');
  const [newStateType, setNewStateType] = useState<NewStateType>('Open');

  const stateModels = blueprint?.state_models || [];

  // Auto-select first model if none selected
  useEffect(() => {
    if (!activeModelId && stateModels.length > 0) {
      setActiveModelId(stateModels[0].state_model_id);
    }
  }, [activeModelId, stateModels, setActiveModelId]);

  const activeModel = stateModels.find((m) => m.state_model_id === activeModelId);

  const mountedRef = useRef(false);

  const { nodes: layoutedNodes, edges: layoutedEdges } = useMemo(() => {
    if (!activeModel) return { nodes: [], edges: [] };
    return transformStateGraph(activeModel, savedPositions);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeModel]);

  const [nodes, setNodes] = useState<Node[]>(layoutedNodes);
  const [edges, setEdges] = useState<Edge[]>(layoutedEdges);

  // Re-sync when model changes or structure changes, but skip initial mount
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (!activeModel) return;
    const { nodes: newNodes, edges: newEdges } = transformStateGraph(activeModel, savedPositions);
    setNodes(newNodes);
    setEdges(newEdges);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeModelId, activeModel?.states.length, activeModel?.transitions.length]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      setNodes((nds) => applyNodeChanges(changes, nds));
      changes.forEach((change) => {
        if (change.type === 'position' && change.position && change.dragging === false) {
          updateNodePosition('state-machine', change.id, change.position);
        }
      });
    },
    [updateNodePosition]
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  // ── Canvas Click → Add State ────────────────────────────────

  const onPaneClick = useCallback(
    (event: React.MouseEvent) => {
      if (mode !== 'add-state' || !activeModel) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const newStateId = generateId(ID_PREFIXES.STATE);
      const newState = {
        state_id: newStateId,
        name: `New ${newStateType}`,
        type: newStateType as 'Open' | 'Closed' | 'Transient' | 'Terminal',
      };

      updateStateModel(activeModel.state_model_id, {
        states: [...activeModel.states, newState],
      });

      // Persist position immediately
      updateNodePosition('state-machine', newStateId, position);
      setMode('select');
    },
    [mode, newStateType, activeModel, screenToFlowPosition, updateStateModel, updateNodePosition]
  );

  // ── Edge Connect → Add Transition ──────────────────────────

  const onConnect = useCallback(
    (params: Connection) => {
      if (!activeModel || !params.source || !params.target) return;

      const newTransitionId = generateId(ID_PREFIXES.TRANSITION);
      const newTransition = {
        transition_id: newTransitionId,
        from_state_ref: params.source,
        to_state_ref: params.target,
        trigger: 'New trigger (edit me)',
        action_ref: '',
      };

      updateStateModel(activeModel.state_model_id, {
        transitions: [...activeModel.transitions, newTransition],
      });

      // Also add to local edges for immediate visual feedback
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            id: newTransitionId,
            type: 'smoothstep',
            animated: true,
            label: 'New trigger (edit me)',
            labelStyle: { fontSize: 10, fontWeight: 600, fill: '#a5b4fc' },
            labelBgStyle: { fill: '#1e1b4b', fillOpacity: 0.9 },
            labelBgPadding: [6, 4] as [number, number],
            labelBgBorderRadius: 4,
            style: { stroke: '#6366f1', strokeWidth: 2 },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#6366f1' },
          },
          eds
        )
      );
    },
    [activeModel, updateStateModel]
  );

  // ── Empty State ─────────────────────────────────────────────

  if (stateModels.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-zinc-500">
        <div className="text-center space-y-3">
          <GitBranch className="w-12 h-12 mx-auto opacity-30" />
          <p className="text-sm font-medium">No State Models defined</p>
          <p className="text-xs text-zinc-600 max-w-xs">
            Create State Models in the Blueprint Explorer to visualize lifecycle progressions.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col w-full h-full min-h-0 relative">
      {/* Model Selector */}
      <div className="absolute top-4 left-4 z-20 flex items-center gap-3">
        <select
          value={activeModelId || ''}
          onChange={(e) => setActiveModelId(e.target.value)}
          className="bg-zinc-900/90 backdrop-blur-md border border-zinc-700/50 rounded-lg px-3 py-1.5 text-sm text-white font-medium shadow-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
        >
          {stateModels.map((m) => (
            <option key={m.state_model_id} value={m.state_model_id}>
              {m.name}
            </option>
          ))}
        </select>
        {activeModel && (
          <Badge variant="outline" className="bg-zinc-900/50 text-zinc-400 border-zinc-700/50 text-[10px]">
            {activeModel.states.length} states · {activeModel.transitions.length} transitions
          </Badge>
        )}
      </div>

      {/* Edit Mode Toolbar */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5">
        <div className="bg-zinc-900/90 backdrop-blur-md border border-zinc-700/50 rounded-lg px-2 py-1.5 shadow-xl flex items-center gap-1">
          <ModeButton
            icon={MousePointer}
            label="Select"
            active={mode === 'select'}
            onClick={() => setMode('select')}
          />
          <ModeButton
            icon={Plus}
            label="Add State"
            active={mode === 'add-state'}
            onClick={() => setMode(mode === 'add-state' ? 'select' : 'add-state')}
          />
        </div>

        {mode === 'add-state' && (
          <div className="bg-zinc-900/90 backdrop-blur-md border border-zinc-700/50 rounded-lg px-2 py-1.5 shadow-xl flex items-center gap-1 animate-in slide-in-from-right-2 duration-200">
            <StateTypeButton type="Open" icon={Circle} color="#34d399" active={newStateType === 'Open'} onClick={() => setNewStateType('Open')} />
            <StateTypeButton type="Closed" icon={Square} color="#60a5fa" active={newStateType === 'Closed'} onClick={() => setNewStateType('Closed')} />
            <StateTypeButton type="Transient" icon={Octagon} color="#fbbf24" active={newStateType === 'Transient'} onClick={() => setNewStateType('Transient')} />
            <StateTypeButton type="Terminal" icon={XCircle} color="#f87171" active={newStateType === 'Terminal'} onClick={() => setNewStateType('Terminal')} />
          </div>
        )}
      </div>

      {/* Mode instruction */}
      {mode === 'add-state' && (
        <div className="absolute top-16 right-4 z-20 bg-indigo-500/20 border border-indigo-500/30 rounded-lg px-3 py-2 text-xs text-indigo-300 font-medium animate-in fade-in duration-200 max-w-[220px]">
          Click anywhere on the canvas to place a new <strong>{newStateType}</strong> state.
        </div>
      )}

      {/* Legend */}
      <div className="absolute bottom-16 left-4 z-20 flex items-center gap-2 flex-wrap">
        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px]">
          <Circle className="w-2.5 h-2.5 mr-1" /> Open
        </Badge>
        <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/20 text-[10px]">
          <Square className="w-2.5 h-2.5 mr-1" /> Closed
        </Badge>
        <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/20 text-[10px]">
          <Octagon className="w-2.5 h-2.5 mr-1" /> Transient
        </Badge>
        <Badge variant="outline" className="bg-red-500/10 text-red-400 border-red-500/20 text-[10px]">
          <XCircle className="w-2.5 h-2.5 mr-1" /> Terminal
        </Badge>
      </div>

      {/* Toolbar */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
        <CanvasToolbar canvasType="state-machine" />
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={stateNodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onPaneClick={onPaneClick}
        fitView
        fitViewOptions={{ padding: 0.4 }}
        minZoom={0.3}
        maxZoom={2.5}
        proOptions={{ hideAttribution: true }}
        className={mode === 'add-state' ? 'cursor-crosshair' : ''}
      >
        <Background gap={20} size={1} color="#27272a" />
        <MiniMap
          nodeColor={(node) => {
            if (node.type?.includes('open')) return '#34d399';
            if (node.type?.includes('closed')) return '#60a5fa';
            if (node.type?.includes('transient')) return '#fbbf24';
            if (node.type?.includes('terminal')) return '#f87171';
            return '#818cf8';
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

function ModeButton({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant="ghost"
      size="sm"
      className={`h-7 px-2.5 text-xs gap-1.5 transition-all ${
        active
          ? 'bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30'
          : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
      }`}
      onClick={onClick}
    >
      <Icon className="w-3.5 h-3.5" />
      {label}
    </Button>
  );
}

function StateTypeButton({
  type,
  icon: Icon,
  color,
  active,
  onClick,
}: {
  type: string;
  icon: React.ElementType;
  color: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className={`h-7 w-7 transition-all ${active ? 'ring-2 ring-current' : 'opacity-60 hover:opacity-100'}`}
      style={active ? { color, background: `${color}20` } : { color }}
      onClick={onClick}
      title={type}
    >
      <Icon className="w-3.5 h-3.5" />
    </Button>
  );
}

export function StateMachineCanvas() {
  return (
    <ReactFlowProvider>
      <StateMachineCanvasInner />
    </ReactFlowProvider>
  );
}
