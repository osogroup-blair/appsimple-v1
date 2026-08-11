import { useBlueprintStore } from '../store/blueprint-store';
import { useCanvasStore } from '../store/canvas-store';
import type { CanvasType } from '../store/canvas-store';
import { Navigate, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useEffect } from 'react';
import { Button, Badge } from '@appsimple/ui';
import {
  ArrowLeft,
  ArrowRight,
  GitBranch,
  Database,
  Network,
} from 'lucide-react';
import { FlowCanvas } from '../components/canvas/flow-canvas';
import { StateMachineCanvas } from '../components/canvas/state-machine-canvas';
import { ERCanvas } from '../components/canvas/er-canvas';

const CANVAS_TABS: { type: CanvasType; label: string; icon: React.ElementType; description: string }[] = [
  { type: 'flow', label: 'Flow Canvas', icon: ArrowRight, description: 'Data movement between actors' },
  { type: 'state-machine', label: 'State Machines', icon: GitBranch, description: 'Lifecycle progressions' },
  { type: 'entity-relationship', label: 'ER Graph', icon: Database, description: 'Object relationships' },
];

const VALID_CANVAS_TYPES: CanvasType[] = ['flow', 'state-machine', 'entity-relationship'];

export function FlowModelerPage() {
  const blueprint = useBlueprintStore((s) => s.blueprint);
  const activeCanvas = useCanvasStore((s) => s.activeCanvas);
  const setActiveCanvas = useCanvasStore((s) => s.setActiveCanvas);
  const setActiveStateModelId = useCanvasStore((s) => s.setActiveStateModelId);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Handle query-param deep linking from Explorer editors
  useEffect(() => {
    const canvasParam = searchParams.get('canvas') as CanvasType | null;
    const modelParam = searchParams.get('model');
    if (canvasParam && VALID_CANVAS_TYPES.includes(canvasParam)) {
      setActiveCanvas(canvasParam);
    }
    if (modelParam) {
      setActiveStateModelId(modelParam);
    }
  }, [searchParams, setActiveCanvas, setActiveStateModelId]);

  if (!blueprint) {
    return <Navigate to="/admin/design-time" replace />;
  }

  const handleFlowNodeClick = (entityId: string, entityType: string) => {
    // Executable nodes → Intelligence UI
    if (entityType === 'flow_actor_agent') {
      navigate('/admin/intelligence/agents');
      return;
    }
    if (entityType === 'flow_actor_workflow') {
      navigate('/admin/intelligence/workflows');
      return;
    }
    // Design-only nodes → Explorer
    navigate(`/admin/design-time/explorer?highlight=${entityId}`);
  };

  const handleERNodeClick = (objectId: string) => {
    navigate(`/admin/design-time/explorer?highlight=${objectId}`);
  };

  return (
    <div
      className="h-[calc(100vh-theme(spacing.16))] -mx-6 -mt-3 flex flex-col border-t bg-zinc-950"
      data-testid="page-flow-modeler"
    >
      {/* Top Bar */}
      <div className="h-12 border-b border-zinc-800 flex items-center justify-between px-4 bg-zinc-900/50 shrink-0">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-zinc-400 hover:text-white"
            asChild
          >
            <Link to="/admin/design-time">
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </Button>
          <div className="flex items-center gap-2">
            <Network className="w-5 h-5 text-indigo-400" />
            <span className="font-mono text-sm font-semibold text-white tracking-tight">
              Flow Modeler
            </span>
          </div>
          <Badge
            variant="outline"
            className="h-5 text-[10px] tracking-widest font-mono bg-indigo-500/10 text-indigo-400 border-indigo-500/20"
          >
            PHASE 2
          </Badge>
          <span className="text-xs text-zinc-500 font-medium ml-1">
            /{blueprint.solution_name}
          </span>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="h-8 text-xs gap-2 font-semibold border-zinc-700 text-zinc-300 hover:bg-zinc-800"
          asChild
        >
          <Link to="/admin/design-time/explorer">Open Explorer</Link>
        </Button>
      </div>

      {/* Canvas Tab Switcher */}
      <div className="h-11 border-b border-zinc-800 flex items-center gap-1 px-4 bg-zinc-900/30 shrink-0">
        {CANVAS_TABS.map((tab) => {
          const isActive = activeCanvas === tab.type;
          return (
            <button
              key={tab.type}
              onClick={() => setActiveCanvas(tab.type)}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200
                ${
                  isActive
                    ? 'bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-500/30 shadow-inner'
                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
                }
              `}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
              {isActive && (
                <span className="text-[9px] text-zinc-500 font-normal ml-1 hidden md:inline">
                  — {tab.description}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Canvas Area */}
      <div className="flex-1 flex min-h-0 bg-zinc-950">
        {activeCanvas === 'flow' && (
          <FlowCanvas onNodeClick={handleFlowNodeClick} />
        )}
        {activeCanvas === 'state-machine' && <StateMachineCanvas />}
        {activeCanvas === 'entity-relationship' && (
          <ERCanvas onNodeClick={handleERNodeClick} />
        )}
      </div>
    </div>
  );
}
