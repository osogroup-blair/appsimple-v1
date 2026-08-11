import { memo } from 'react';
import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';
import { User, Server, Bot, Workflow, Package, Zap } from 'lucide-react';

// ─── Actor Node Base ─────────────────────────────────────────

interface ActorNodeData {
  label: string;
  actorType: string;
  refId: string;
}

function ActorNodeBase({
  data,
  icon: Icon,
  borderColor,
  bgGradient,
  executable = false,
}: NodeProps<ActorNodeData> & {
  icon: React.ElementType;
  borderColor: string;
  bgGradient: string;
  executable?: boolean;
}) {
  return (
    <div
      className="rounded-xl shadow-lg border-2 backdrop-blur-sm min-w-[180px] max-w-[220px] transition-all duration-200 hover:shadow-xl hover:scale-[1.02] relative"
      style={{ borderColor, background: bgGradient }}
    >
      <Handle type="target" position={Position.Left} className="!w-2.5 !h-2.5 !bg-indigo-400 !border-indigo-600" />

      {/* Executable runtime badge */}
      {executable && (
        <div
          className="absolute -top-2 -right-2 w-5 h-5 rounded-full flex items-center justify-center border shadow-md z-10"
          style={{ background: '#0f0e1a', borderColor }}
          title="Executable — click to open in Intelligence"
        >
          <Zap className="w-2.5 h-2.5" style={{ color: borderColor }} />
        </div>
      )}

      <div className="px-4 py-3 flex items-center gap-3">
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: `${borderColor}20` }}
        >
          <Icon className="w-4.5 h-4.5" style={{ color: borderColor }} />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-widest opacity-60 text-slate-300">
            {data.actorType}
          </div>
          <div className="text-sm font-bold text-white truncate leading-tight mt-0.5">
            {data.label}
          </div>
          {executable && (
            <div className="text-[8px] font-bold uppercase tracking-widest mt-0.5 flex items-center gap-1" style={{ color: borderColor }}>
              <Zap className="w-2 h-2" /> Runtime
            </div>
          )}
        </div>
      </div>
      <Handle type="source" position={Position.Right} className="!w-2.5 !h-2.5 !bg-indigo-400 !border-indigo-600" />
    </div>
  );
}

// ─── Specific Actor Nodes ────────────────────────────────────

export const FlowActorUserNode = memo((props: NodeProps<ActorNodeData>) => (
  <ActorNodeBase
    {...props}
    icon={User}
    borderColor="#60a5fa"
    bgGradient="linear-gradient(135deg, #1e3a5f 0%, #1e293b 100%)"
  />
));

export const FlowActorSystemNode = memo((props: NodeProps<ActorNodeData>) => (
  <ActorNodeBase
    {...props}
    icon={Server}
    borderColor="#818cf8"
    bgGradient="linear-gradient(135deg, #312e81 0%, #1e1b4b 100%)"
  />
));

export const FlowActorAgentNode = memo((props: NodeProps<ActorNodeData>) => (
  <ActorNodeBase
    {...props}
    icon={Bot}
    borderColor="#a78bfa"
    bgGradient="linear-gradient(135deg, #4c1d95 0%, #2e1065 100%)"
    executable
  />
));

export const FlowActorWorkflowNode = memo((props: NodeProps<ActorNodeData>) => (
  <ActorNodeBase
    {...props}
    icon={Workflow}
    borderColor="#fbbf24"
    bgGradient="linear-gradient(135deg, #78350f 0%, #451a03 100%)"
    executable
  />
));

// ─── Flow Item Node (Diamond shape) ──────────────────────────

interface FlowItemNodeData {
  label: string;
  flowItemType: string;
  entityId: string;
  objectCount: number;
}

export const FlowItemNode = memo(({ data }: NodeProps<FlowItemNodeData>) => {
  const typeColors: Record<string, string> = {
    'Input Package': '#34d399',
    'Output Package': '#60a5fa',
    'Decision Package': '#fbbf24',
    'Review Package': '#a78bfa',
    'Generated Artifact': '#f472b6',
  };
  const color = typeColors[data.flowItemType] || '#818cf8';

  return (
    <div className="relative">
      <Handle type="target" position={Position.Left} className="!w-2.5 !h-2.5 !bg-indigo-400 !border-indigo-600" />
      <div
        className="w-[200px] rotate-0 rounded-lg border-2 shadow-lg backdrop-blur-sm transition-all duration-200 hover:shadow-xl hover:scale-[1.02]"
        style={{
          borderColor: color,
          background: `linear-gradient(135deg, ${color}15 0%, #0f0e1a 100%)`,
        }}
      >
        <div className="px-4 py-3 flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-md flex items-center justify-center shrink-0"
            style={{ background: `${color}20` }}
          >
            <Package className="w-4 h-4" style={{ color }} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-white truncate leading-tight">
              {data.label}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span
                className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                style={{ color, background: `${color}20` }}
              >
                {data.flowItemType}
              </span>
              {data.objectCount > 0 && (
                <span className="text-[9px] text-slate-400">
                  {data.objectCount} obj
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
      <Handle type="source" position={Position.Right} className="!w-2.5 !h-2.5 !bg-indigo-400 !border-indigo-600" />
    </div>
  );
});

FlowActorUserNode.displayName = 'FlowActorUserNode';
FlowActorSystemNode.displayName = 'FlowActorSystemNode';
FlowActorAgentNode.displayName = 'FlowActorAgentNode';
FlowActorWorkflowNode.displayName = 'FlowActorWorkflowNode';
FlowItemNode.displayName = 'FlowItemNode';

export const flowNodeTypes = {
  flow_actor_user: FlowActorUserNode,
  flow_actor_system: FlowActorSystemNode,
  flow_actor_agent: FlowActorAgentNode,
  flow_actor_workflow: FlowActorWorkflowNode,
  flow_item_node: FlowItemNode,
};
