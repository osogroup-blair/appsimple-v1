import { memo, useState } from 'react';
import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';
import { Database, ChevronDown, ChevronUp } from 'lucide-react';

// ─── Entity Object Node ──────────────────────────────────────

interface ERNodeData {
  label: string;
  objectType: string;
  color: string;
  attributeCount: number;
  relationshipCount: number;
  entityId: string;
  description: string;
  systemOfRecord: string;
}

export const EntityObjectNode = memo(({ data }: NodeProps<ERNodeData>) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className="rounded-xl shadow-lg border-2 min-w-[220px] max-w-[280px] transition-all duration-200 hover:shadow-xl hover:scale-[1.02] overflow-hidden"
      style={{
        borderColor: data.color,
        background: `linear-gradient(135deg, ${data.color}12 0%, #0f0e1a 100%)`,
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !border-2 !rounded-full"
        style={{ background: data.color, borderColor: `${data.color}80` }}
      />

      {/* Header */}
      <div className="px-4 py-3 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: `${data.color}20` }}
          >
            <Database className="w-4 h-4" style={{ color: data.color }} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-white truncate leading-tight">
              {data.label}
            </div>
            <span
              className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded mt-1 inline-block"
              style={{ color: data.color, background: `${data.color}20` }}
            >
              {data.objectType}
            </span>
          </div>
        </div>
      </div>

      {/* Stats bar */}
      <div className="px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-slate-400">
            <span className="font-bold text-slate-300">{data.attributeCount}</span> attrs
          </span>
          <span className="text-[10px] text-slate-400">
            <span className="font-bold text-slate-300">{data.relationshipCount}</span> rels
          </span>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setExpanded(!expanded);
          }}
          className="text-slate-500 hover:text-slate-300 transition-colors p-0.5"
        >
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div className="px-4 pb-3 border-t border-white/5 pt-2 space-y-1.5 animate-in slide-in-from-top-2 duration-200">
          <div className="text-[10px] text-slate-400 leading-relaxed line-clamp-3">
            {data.description}
          </div>
          <div className="text-[9px] text-slate-500 font-mono">
            SOR: {data.systemOfRecord}
          </div>
        </div>
      )}

      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-3 !h-3 !border-2 !rounded-full"
        style={{ background: data.color, borderColor: `${data.color}80` }}
      />
    </div>
  );
});

EntityObjectNode.displayName = 'EntityObjectNode';

export const erNodeTypes = {
  entity_object: EntityObjectNode,
};
