import React from 'react';
import { 
  Zap, Brain, Webhook, Split, Combine, ShieldCheck, Database, Bell, Terminal, Repeat
} from 'lucide-react';

interface NodeCatalogItem {
  type: string;
  label: string;
  category: string;
  icon: any;
  colorClass: string;
  bgClass: string;
}

export const NODE_CATALOG: NodeCatalogItem[] = [
  // CORE LOGIC
  { type: 'trigger', label: 'Event Webhook', category: 'Core Logic', icon: Zap, colorClass: 'text-amber-500', bgClass: 'bg-amber-500/10 border-amber-500/30' },
  { type: 'ifElse', label: 'If / Else Logic', category: 'Core Logic', icon: Split, colorClass: 'text-slate-400', bgClass: 'bg-slate-500/10 border-slate-500/30' },
  { type: 'parallelFork', label: 'Parallel Fork', category: 'Core Logic', icon: Combine, colorClass: 'text-cyan-500', bgClass: 'bg-cyan-500/10 border-cyan-500/30' },
  { type: 'transform', label: 'Data Mutation', category: 'Core Logic', icon: Zap, colorClass: 'text-pink-500', bgClass: 'bg-pink-500/10 border-pink-500/30' },
  { type: 'iterator', label: 'Array Iterator', category: 'Core Logic', icon: Repeat, colorClass: 'text-indigo-500', bgClass: 'bg-indigo-500/10 border-indigo-500/30' },
  { type: 'whileLoop', label: 'While Loop', category: 'Core Logic', icon: Repeat, colorClass: 'text-teal-500', bgClass: 'bg-teal-500/10 border-teal-500/30' },
  { type: 'approval', label: 'Human Approval', category: 'Core Logic', icon: ShieldCheck, colorClass: 'text-amber-500', bgClass: 'bg-amber-500/10 border-amber-500/30' },

  // INTELLIGENCE
  { type: 'llm_brain', label: 'AI Generative Node', category: 'Intelligence', icon: Brain, colorClass: 'text-purple-500', bgClass: 'bg-purple-500/10 border-purple-500/30' },

  // PLATFORM CAPABILITIES
  { type: 'data_query', label: 'Database Action', category: 'Platform Core', icon: Database, colorClass: 'text-emerald-500', bgClass: 'bg-emerald-500/10 border-emerald-500/30' },
  { type: 'send_notification', label: 'Send Alert', category: 'Platform Core', icon: Bell, colorClass: 'text-rose-500', bgClass: 'bg-rose-500/10 border-rose-500/30' },
  { type: 'system_log', label: 'System Trace', category: 'Platform Core', icon: Terminal, colorClass: 'text-zinc-400', bgClass: 'bg-zinc-500/10 border-zinc-500/30' },

  // INTEGRATIONS
  { type: 'api_tool', label: 'External HTTP API', category: 'Integrations', icon: Webhook, colorClass: 'text-blue-500', bgClass: 'bg-blue-500/10 border-blue-500/30' },
  { type: 'webhook_response', label: 'Webhook Response', category: 'Integrations', icon: Webhook, colorClass: 'text-fuchsia-500', bgClass: 'bg-fuchsia-500/10 border-fuchsia-500/30' },
];

export function WorkflowNodeCatalog() {
  const onDragStart = (event: React.DragEvent, nodeType: string, nodeLabel: string) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.setData('application/reactflow-label', nodeLabel);
    event.dataTransfer.effectAllowed = 'move';
  };

  const categories = Array.from(new Set(NODE_CATALOG.map(n => n.category)));

  return (
    <div className="w-64 h-full bg-zinc-950/90 border-r border-zinc-800/50 flex flex-col backdrop-blur-sm z-30 flex-shrink-0 animate-in slide-in-from-left-4">
      <div className="p-4 border-b border-zinc-800/50 bg-black/20">
        <h2 className="text-sm font-semibold tracking-wide text-zinc-100 uppercase">Node Catalog</h2>
        <p className="text-xs text-zinc-500 mt-1 font-medium">Drag components to construct</p>
      </div>
      <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-6">
        {categories.map(cat => (
          <div key={cat} className="space-y-3">
            <h3 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest pl-1">{cat}</h3>
            <div className="grid gap-2">
              {NODE_CATALOG.filter(n => n.category === cat).map(node => (
                <div 
                  key={node.type}
                  draggable
                  onDragStart={(e) => onDragStart(e, node.type, node.label)}
                  className={`flex items-center gap-3 p-3 rounded-lg border ${node.bgClass} cursor-grab active:cursor-grabbing hover:brightness-125 hover:-translate-y-[1px] transition-all shadow-sm`}
                >
                  <div className="bg-black/20 p-1.5 rounded-md">
                    <node.icon className={`w-4 h-4 ${node.colorClass}`} />
                  </div>
                  <span className={`text-xs font-semibold tracking-wide ${node.colorClass}`}>{node.label}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
