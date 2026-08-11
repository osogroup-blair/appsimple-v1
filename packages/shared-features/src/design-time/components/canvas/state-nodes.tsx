import { memo } from 'react';
import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';
import { Circle, Square, Octagon, XCircle } from 'lucide-react';

// ─── State Node Types ────────────────────────────────────────

interface StateNodeData {
  label: string;
  stateType: string;
  entityId: string;
}

interface StateConfig {
  icon: React.ElementType;
  borderColor: string;
  badgeBg: string;
  badgeText: string;
  bgGradient: string;
  hasSource: boolean;
}

const STATE_CONFIG: Record<string, StateConfig> = {
  Open: {
    icon: Circle,
    borderColor: '#34d399',
    badgeBg: '#34d39920',
    badgeText: '#34d399',
    bgGradient: 'linear-gradient(135deg, #064e3b 0%, #0f1a14 100%)',
    hasSource: true,
  },
  Closed: {
    icon: Square,
    borderColor: '#60a5fa',
    badgeBg: '#60a5fa20',
    badgeText: '#60a5fa',
    bgGradient: 'linear-gradient(135deg, #1e3a5f 0%, #0f172a 100%)',
    hasSource: true,
  },
  Transient: {
    icon: Octagon,
    borderColor: '#fbbf24',
    badgeBg: '#fbbf2420',
    badgeText: '#fbbf24',
    bgGradient: 'linear-gradient(135deg, #78350f 0%, #1c1108 100%)',
    hasSource: true,
  },
  Terminal: {
    icon: XCircle,
    borderColor: '#f87171',
    badgeBg: '#f8717120',
    badgeText: '#f87171',
    bgGradient: 'linear-gradient(135deg, #7f1d1d 0%, #1a0505 100%)',
    hasSource: false,
  },
};

function StateNodeBase({ data, config }: { data: StateNodeData; config: StateConfig }) {
  const { icon: Icon, borderColor, badgeBg, badgeText, bgGradient, hasSource } = config;

  return (
    <div
      className="rounded-xl shadow-lg border-2 min-w-[160px] max-w-[200px] transition-all duration-200 hover:shadow-xl hover:scale-[1.03]"
      style={{ borderColor, background: bgGradient }}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !border-2 !rounded-full"
        style={{ background: borderColor, borderColor: `${borderColor}80` }}
      />
      <div className="px-4 py-3 text-center">
        <div className="flex items-center justify-center gap-2 mb-1.5">
          <Icon className="w-4 h-4" style={{ color: borderColor }} />
          <span className="text-sm font-bold text-white tracking-tight">
            {data.label}
          </span>
        </div>
        <span
          className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full"
          style={{ color: badgeText, background: badgeBg }}
        >
          {data.stateType}
        </span>
      </div>
      {hasSource && (
        <Handle
          type="source"
          position={Position.Bottom}
          className="!w-3 !h-3 !border-2 !rounded-full"
          style={{ background: borderColor, borderColor: `${borderColor}80` }}
        />
      )}
    </div>
  );
}

// ─── Exported Node Components ────────────────────────────────

export const StateOpenNode = memo((props: NodeProps<StateNodeData>) => (
  <StateNodeBase data={props.data} config={STATE_CONFIG.Open} />
));

export const StateClosedNode = memo((props: NodeProps<StateNodeData>) => (
  <StateNodeBase data={props.data} config={STATE_CONFIG.Closed} />
));

export const StateTransientNode = memo((props: NodeProps<StateNodeData>) => (
  <StateNodeBase data={props.data} config={STATE_CONFIG.Transient} />
));

export const StateTerminalNode = memo((props: NodeProps<StateNodeData>) => (
  <StateNodeBase data={props.data} config={STATE_CONFIG.Terminal} />
));

StateOpenNode.displayName = 'StateOpenNode';
StateClosedNode.displayName = 'StateClosedNode';
StateTransientNode.displayName = 'StateTransientNode';
StateTerminalNode.displayName = 'StateTerminalNode';

export const stateNodeTypes = {
  state_open: StateOpenNode,
  state_closed: StateClosedNode,
  state_transient: StateTransientNode,
  state_terminal: StateTerminalNode,
};
