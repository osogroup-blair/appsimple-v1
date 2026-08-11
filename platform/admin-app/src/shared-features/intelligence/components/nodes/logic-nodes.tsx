import { Handle, Position } from 'reactflow';
import { SplitSquareHorizontal, GitBranch, Hand, Zap, BrainCircuit, Link2, Terminal, Bell, Database, Webhook, Repeat } from 'lucide-react';

const getStatusGlow = (status?: string) => {
  if (status === 'running') return 'ring-2 ring-cyan-500 ring-offset-2 ring-offset-zinc-950 animate-pulse shadow-[0_0_20px_rgba(6,182,212,0.4)]';
  if (status === 'success') return 'ring-2 ring-emerald-500 ring-offset-2 ring-offset-zinc-950 shadow-[0_0_20px_rgba(16,185,129,0.4)]';
  if (status === 'error') return 'ring-2 ring-red-500 ring-offset-2 ring-offset-zinc-950 shadow-[0_0_20px_rgba(239,68,68,0.4)]';
  return '';
};

export function TriggerNode({ data }: { data: any }) {
  return (
    <div className={`w-64 shadow-[0_0_15px_rgba(245,158,11,0.15)] rounded-2xl bg-zinc-950/80 backdrop-blur-md border border-amber-500/40 relative overflow-visible group hover:border-amber-400 transition-all ${getStatusGlow(data.executionStatus)}`}>
      <div className="p-3 bg-gradient-to-r from-amber-500/20 to-transparent rounded-t-2xl border-b border-amber-500/20 flex items-center gap-3">
        <div className="bg-amber-500/20 p-1.5 rounded-lg border border-amber-500/30">
           <Zap className="w-4 h-4 text-amber-500" />
        </div>
        <span className="text-sm font-black tracking-wide text-zinc-100 uppercase">{data.label || 'Trigger'}</span>
      </div>
      <div className="p-4 text-xs font-mono text-zinc-400 bg-black/40 rounded-b-2xl">
         {data.mechanism ? `Mechanism: ${data.mechanism.toUpperCase()}` : 'Undefined Initiator'}
      </div>
      <div className="w-full relative h-4 bg-amber-500/10 rounded-b-2xl">
        <Handle type="source" position={Position.Bottom} className="absolute -bottom-3 left-1/2 w-4 h-4 bg-amber-500 border-2 border-zinc-900 group-hover:scale-125 transition-transform" />
      </div>
    </div>
  );
}

export function BrainNode({ data }: { data: any }) {
  return (
    <div className={`w-64 shadow-[0_0_15px_rgba(168,85,247,0.15)] rounded-2xl bg-zinc-950/80 backdrop-blur-md border border-purple-500/40 relative overflow-visible group hover:border-purple-400 transition-all ${getStatusGlow(data.executionStatus)}`}>
      <Handle type="target" position={Position.Top} className="absolute -top-3 left-1/2 w-4 h-4 bg-zinc-300 border-2 border-zinc-900 group-hover:scale-125 transition-transform" />
      <div className="p-3 bg-gradient-to-r from-purple-600/20 to-transparent rounded-t-2xl border-b border-purple-500/20 flex items-center gap-3">
        <div className="bg-purple-500/20 p-1.5 rounded-lg border border-purple-500/30 shadow-[0_0_10px_rgba(168,85,247,0.3)]">
           <BrainCircuit className="w-4 h-4 text-purple-400" />
        </div>
        <div className="flex flex-col">
           <span className="text-sm font-black tracking-wide text-zinc-100 uppercase">{data.label || 'LLM Reasoner'}</span>
           <span className="text-[9px] text-purple-400 font-bold tracking-widest">{data.model || 'Awaiting Config'}</span>
        </div>
      </div>
      <div className="p-4 text-[10px] text-zinc-400 bg-black/40 truncate border-b border-purple-500/20">
         {data.provider ? `${data.provider.toUpperCase()} ENGINE ACTIVE` : 'Provider Offline'}
      </div>
      <div className="flex justify-between w-full relative h-6 bg-purple-500/10 rounded-b-2xl">
        <span className="text-[9px] font-bold text-emerald-400 absolute bottom-1.5 left-2">SUCCESS</span>
        <Handle 
          type="source" 
          position={Position.Bottom} 
          id="success" 
          className="absolute -bottom-2 left-8 w-3 h-3 bg-emerald-500 border-2 border-zinc-900 group-hover:scale-125 transition-transform" 
        />
        
        <span className="text-[9px] font-bold text-rose-400 absolute bottom-1.5 right-2">ERROR</span>
        <Handle 
          type="source" 
          position={Position.Bottom} 
          id="error" 
          className="absolute -bottom-2 right-8 w-3 h-3 bg-rose-500 border-2 border-zinc-900 group-hover:scale-125 transition-transform" 
        />
      </div>
    </div>
  );
}

export function ApiToolNode({ data }: { data: any }) {
  return (
    <div className={`w-64 shadow-[0_0_15px_rgba(59,130,246,0.1)] rounded-2xl bg-zinc-950/80 backdrop-blur-md border border-blue-500/30 relative overflow-visible group hover:border-blue-400 transition-all ${getStatusGlow(data.executionStatus)}`}>
      <Handle type="target" position={Position.Top} className="absolute -top-3 left-1/2 w-4 h-4 bg-zinc-300 border-2 border-zinc-900 hover:scale-125 transition-transform" />
      <div className="p-3 bg-gradient-to-r from-blue-600/20 to-transparent rounded-t-2xl border-b border-blue-500/20 flex items-center gap-3">
        <div className="bg-blue-500/20 p-1.5 rounded-lg border border-blue-500/30">
           <Link2 className="w-4 h-4 text-blue-400" />
        </div>
        <span className="text-sm font-black tracking-wide text-zinc-100 uppercase">{data.label || 'API Tool'}</span>
      </div>
      <div className="p-3 bg-black/40 flex items-center gap-2 border-b border-blue-500/20">
         <span className="text-[10px] font-black bg-blue-500/20 text-blue-400 px-2 rounded">{data.method || 'POST'}</span>
         <span className="text-[10px] font-mono text-zinc-400 truncate w-full">{data.route || '/endpoint'}</span>
      </div>
      <div className="flex justify-between w-full relative h-6 bg-blue-500/10 rounded-b-2xl">
        <span className="text-[9px] font-bold text-emerald-400 absolute bottom-1.5 left-2">SUCCESS</span>
        <Handle 
          type="source" 
          position={Position.Bottom} 
          id="success" 
          className="absolute -bottom-2 left-8 w-3 h-3 bg-emerald-500 border-2 border-zinc-900 group-hover:scale-125 transition-transform" 
        />
        
        <span className="text-[9px] font-bold text-rose-400 absolute bottom-1.5 right-2">ERROR</span>
        <Handle 
          type="source" 
          position={Position.Bottom} 
          id="error" 
          className="absolute -bottom-2 right-8 w-3 h-3 bg-rose-500 border-2 border-zinc-900 group-hover:scale-125 transition-transform" 
        />
      </div>
    </div>
  );
}

export function TransformNode({ data }: { data: any }) {
  return (
    <div className={`w-64 shadow-[0_0_15px_rgba(236,72,153,0.1)] rounded-2xl bg-zinc-950/80 backdrop-blur-md border border-pink-500/30 relative overflow-visible group hover:border-pink-400 transition-all ${getStatusGlow(data.executionStatus)}`}>
      <Handle type="target" position={Position.Top} className="absolute -top-3 left-1/2 w-4 h-4 bg-zinc-300 border-2 border-zinc-900 group-hover:scale-125 transition-transform" />
      <div className="p-3 bg-gradient-to-r from-pink-600/20 to-transparent rounded-t-2xl border-b border-pink-500/20 flex items-center gap-3">
        <div className="bg-pink-500/20 p-1.5 rounded-lg border border-pink-500/30">
           <Terminal className="w-4 h-4 text-pink-400" />
        </div>
        <span className="text-sm font-black tracking-wide text-zinc-100 uppercase">{data.label || 'Data Transform'}</span>
      </div>
      <div className="p-3 text-[10px] text-zinc-400 bg-black/40 rounded-b-2xl max-h-16 overflow-hidden break-all font-mono">
         {data.logicScript || '// Insert mapping logic here'}
      </div>
      <div className="w-full relative h-4 bg-pink-500/10 rounded-b-2xl">
        <Handle type="source" position={Position.Bottom} className="absolute -bottom-3 left-1/2 w-4 h-4 bg-pink-500 border-2 border-zinc-900 group-hover:scale-125 transition-transform" />
      </div>
    </div>
  );
}

export function IfElseNode({ data }: { data: any }) {
  return (
    <div className={`w-64 shadow-md rounded-xl bg-slate-900 border-2 border-slate-700/50 relative overflow-visible transition-all ${getStatusGlow(data.executionStatus)}`}>
      <Handle type="target" position={Position.Top} className="absolute -top-3 left-1/2 w-4 h-4 bg-slate-400 border-2 border-slate-900" />
      
      <div className="p-3 bg-slate-800/50 rounded-t-xl border-b border-slate-700/50 flex items-center gap-2">
        <SplitSquareHorizontal className="w-4 h-4 text-purple-400" />
        <span className="text-sm font-bold text-slate-200">If / Else Condition</span>
      </div>
      
      <div className="p-4 text-sm text-slate-300 break-words">
        {data.condition || 'Double click to configure explicit Javascript or Regex branching conditions.'}
      </div>

      <div className="flex justify-between p-2 border-t border-slate-700/50 bg-slate-800/20 rounded-b-xl relative h-8">
        <span className="text-[10px] font-bold text-emerald-400 absolute bottom-1 left-2">TRUE</span>
        <Handle 
          type="source" 
          position={Position.Bottom} 
          id="true" 
          className="absolute -bottom-3 left-6 w-4 h-4 bg-emerald-500 border-2 border-slate-900" 
        />
        
        <span className="text-[10px] font-bold text-rose-400 absolute bottom-1 right-2">FALSE</span>
        <Handle 
          type="source" 
          position={Position.Bottom} 
          id="false" 
          className="absolute -bottom-3 right-6 w-4 h-4 bg-rose-500 border-2 border-slate-900" 
        />
      </div>
    </div>
  );
}

export function ArrayIteratorNode({ data }: { data: any }) {
  return (
    <div className={`w-64 shadow-md rounded-xl bg-slate-900 border-2 border-slate-700/50 relative overflow-visible transition-all ${getStatusGlow(data.executionStatus)}`}>
      <Handle type="target" position={Position.Top} className="absolute -top-3 left-1/2 w-4 h-4 bg-indigo-400 border-2 border-slate-900" />
      
      <div className="p-3 bg-slate-800/50 rounded-t-xl border-b border-slate-700/50 flex items-center gap-2">
        <Repeat className="w-4 h-4 text-indigo-400" />
        <span className="text-sm font-bold text-slate-200">Array Iterator</span>
      </div>
      
      <div className="p-4 text-xs font-mono text-slate-300 break-words bg-black/40">
        {data.arrayPath || 'Double click to configure array target mapping (ex: {{query.data}})'}
      </div>

      <div className="flex justify-between p-2 border-t border-slate-700/50 bg-slate-800/20 rounded-b-xl relative h-8">
        <span className="text-[10px] font-bold text-amber-400 absolute bottom-1 left-2 tracking-widest uppercase">Repeat Loop</span>
        <Handle 
          type="source" 
          position={Position.Bottom} 
          id="item" 
          className="absolute -bottom-3 left-10 w-4 h-4 bg-amber-500 border-2 border-slate-900" 
        />
        
        <span className="text-[10px] font-bold text-slate-400 absolute bottom-1 right-2 tracking-widest uppercase">Done</span>
        <Handle 
          type="source" 
          position={Position.Bottom} 
          id="done" 
          className="absolute -bottom-3 right-6 w-4 h-4 bg-slate-500 border-2 border-slate-900" 
        />
      </div>
    </div>
  );
}

export function ParallelForkNode({ data }: { data: any }) {
  return (
    <div className={`w-56 shadow-md rounded-xl bg-slate-900 border-2 border-slate-700/50 relative overflow-visible transition-all ${getStatusGlow(data.executionStatus)}`}>
      <Handle type="target" position={Position.Top} className="absolute -top-3 left-1/2 w-4 h-4 bg-slate-400 border-2 border-slate-900" />
      
      <div className="p-3 bg-slate-800/50 rounded-t-xl border-b border-slate-700/50 flex items-center gap-2">
        <GitBranch className="w-4 h-4 text-cyan-400" />
        <span className="text-sm font-bold text-slate-200">Parallel Fork</span>
      </div>
      
      <div className="p-4 text-xs text-slate-400 text-center">
        Executes all connected child nodes concurrently. Resolves via Promise.all mapping.
      </div>

      <div className="w-full relative h-4 bg-slate-800/20 rounded-b-xl">
        <Handle 
          type="source" 
          position={Position.Bottom} 
          id="fork" 
          className="absolute -bottom-3 left-1/2 w-16 h-3 rounded-full bg-cyan-500 border-2 border-slate-900 -translate-x-1/2" 
        />
      </div>
    </div>
  );
}

export function ApprovalNode({ data }: { data: any }) {
  return (
    <div className={`w-56 shadow-md rounded-xl bg-slate-900 border-2 border-amber-500/50 relative overflow-visible transition-all ${getStatusGlow(data.executionStatus)}`}>
      <Handle type="target" position={Position.Top} className="absolute -top-3 left-1/2 w-4 h-4 bg-slate-400 border-2 border-slate-900" />
      
      <div className="p-3 bg-amber-500/10 rounded-t-xl border-b border-amber-500/20 flex items-center gap-2">
        <Hand className="w-4 h-4 text-amber-500" />
        <span className="text-sm font-bold text-slate-200">Human Approval</span>
      </div>
      
      <div className="p-4 text-xs text-slate-400 text-center">
        Suspends workflow execution entirely until a verified Operator approves the upstream payload context.
      </div>

      <div className="w-full relative h-4 bg-amber-500/10 rounded-b-xl border-t border-amber-500/20">
        <Handle 
          type="source" 
          position={Position.Bottom} 
          className="absolute -bottom-3 left-1/2 w-4 h-4 bg-amber-500 border-2 border-slate-900 -translate-x-1/2" 
        />
      </div>
    </div>
  );
}

export function SystemLogNode({ data }: { data: any }) {
  return (
    <div className={`w-64 shadow-md rounded-2xl bg-zinc-950/80 backdrop-blur-md border border-zinc-500/30 relative overflow-visible group hover:border-zinc-400 transition-all ${getStatusGlow(data.executionStatus)}`}>
      <Handle type="target" position={Position.Top} className="absolute -top-3 left-1/2 w-4 h-4 bg-zinc-300 border-2 border-zinc-900 hover:scale-125 transition-transform" />
      <div className="p-3 bg-gradient-to-r from-zinc-600/20 to-transparent rounded-t-2xl border-b border-zinc-500/20 flex items-center gap-3">
        <div className="bg-zinc-500/20 p-1.5 rounded-lg border border-zinc-500/30">
           <Terminal className="w-4 h-4 text-zinc-400" />
        </div>
        <span className="text-sm font-black tracking-wide text-zinc-100 uppercase">{data.label || 'System Trace'}</span>
      </div>
      <div className="p-3 bg-black/40 rounded-b-2xl flex items-center gap-2 border-b border-zinc-500/20">
         <span className="text-[10px] font-black bg-zinc-500/20 text-zinc-400 px-2 rounded tracking-widest">{data.severity || 'INFO'}</span>
         <span className="text-[10px] font-mono text-zinc-400 truncate w-full">{data.message || 'Log message payload'}</span>
      </div>
      <div className="w-full relative h-4 bg-zinc-500/10 rounded-b-2xl pt-1">
        <Handle type="source" position={Position.Bottom} className="absolute -bottom-3 left-1/2 w-4 h-4 bg-zinc-400 border-2 border-zinc-900 group-hover:scale-125 transition-transform" />
      </div>
    </div>
  );
}

export function NotificationNode({ data }: { data: any }) {
  return (
    <div className={`w-64 shadow-md rounded-2xl bg-zinc-950/80 backdrop-blur-md border border-rose-500/30 relative overflow-visible group hover:border-rose-400 transition-all ${getStatusGlow(data.executionStatus)}`}>
      <Handle type="target" position={Position.Top} className="absolute -top-3 left-1/2 w-4 h-4 bg-zinc-300 border-2 border-zinc-900 hover:scale-125 transition-transform" />
      <div className="p-3 bg-gradient-to-r from-rose-600/20 to-transparent rounded-t-2xl border-b border-rose-500/20 flex items-center gap-3">
        <div className="bg-rose-500/20 p-1.5 rounded-lg border border-rose-500/30">
           <Bell className="w-4 h-4 text-rose-400" />
        </div>
        <span className="text-sm font-black tracking-wide text-zinc-100 uppercase">{data.label || 'Send Alert'}</span>
      </div>
      <div className="p-3 bg-black/40 rounded-b-2xl flex flex-col gap-1 border-b border-rose-500/20">
         <span className="text-[10px] font-black text-rose-400 truncate w-full tracking-widest">TO: <span className="text-zinc-300 font-mono tracking-normal">{data.recipient || 'Missing Recipient'}</span></span>
         <span className="text-[10px] font-mono text-zinc-500 truncate w-full mt-0.5">{data.subject || 'No Subject Setup'}</span>
      </div>
      <div className="w-full relative h-4 bg-rose-500/10 rounded-b-2xl pt-1">
        <Handle type="source" position={Position.Bottom} className="absolute -bottom-3 left-1/2 w-4 h-4 bg-rose-500 border-2 border-zinc-900 group-hover:scale-125 transition-transform" />
      </div>
    </div>
  );
}

export function DataQueryNode({ data }: { data: any }) {
  return (
    <div className={`w-64 shadow-md rounded-2xl bg-zinc-950/80 backdrop-blur-md border border-emerald-500/30 relative overflow-visible group hover:border-emerald-400 transition-all ${getStatusGlow(data.executionStatus)}`}>
      <Handle type="target" position={Position.Top} className="absolute -top-3 left-1/2 w-4 h-4 bg-zinc-300 border-2 border-zinc-900 hover:scale-125 transition-transform" />
      <div className="p-3 bg-gradient-to-r from-emerald-600/20 to-transparent rounded-t-2xl border-b border-emerald-500/20 flex items-center gap-3">
        <div className="bg-emerald-500/20 p-1.5 rounded-lg border border-emerald-500/30">
           <Database className="w-4 h-4 text-emerald-400" />
        </div>
        <span className="text-sm font-black tracking-wide text-zinc-100 uppercase">{data.label || 'Database Interop'}</span>
      </div>
      <div className="p-3 bg-black/40 flex items-center gap-2 border-b border-emerald-500/20">
         <span className="text-[10px] font-black bg-emerald-500/20 text-emerald-400 px-2 rounded opacity-90 tracking-widest">{data.operation || 'FINDMANY'}</span>
         <span className="text-[10px] font-mono text-zinc-400 truncate w-full text-right">{data.modelTarget || 'Awaiting Model'}</span>
      </div>
      <div className="flex justify-between w-full relative h-6 bg-emerald-500/10 rounded-b-2xl pt-1">
        <span className="text-[9px] font-bold text-emerald-400 absolute bottom-1.5 left-2">SUCCESS</span>
        <Handle 
          type="source" 
          position={Position.Bottom} 
          id="success" 
          className="absolute -bottom-2 left-8 w-3 h-3 bg-emerald-500 border-2 border-zinc-900 group-hover:scale-125 transition-transform" 
        />
        
        <span className="text-[9px] font-bold text-rose-400 absolute bottom-1.5 right-2">ERROR</span>
        <Handle 
          type="source" 
          position={Position.Bottom} 
          id="error" 
          className="absolute -bottom-2 right-8 w-3 h-3 bg-rose-500 border-2 border-zinc-900 group-hover:scale-125 transition-transform" 
        />
      </div>
    </div>
  );
}

export function WebhookResponseNode({ data }: { data: any }) {
  return (
    <div className={`w-64 shadow-[0_0_15px_rgba(217,70,239,0.1)] rounded-2xl bg-zinc-950/80 backdrop-blur-md border border-fuchsia-500/30 relative overflow-visible group hover:border-fuchsia-400 transition-all ${getStatusGlow(data.executionStatus)}`}>
      <Handle type="target" position={Position.Top} className="absolute -top-3 left-1/2 w-4 h-4 bg-zinc-300 border-2 border-zinc-900 group-hover:scale-125 transition-transform" />
      <div className="p-3 bg-gradient-to-r from-fuchsia-600/20 to-transparent rounded-t-2xl border-b border-fuchsia-500/20 flex items-center gap-3">
        <div className="bg-fuchsia-500/20 p-1.5 rounded-lg border border-fuchsia-500/30">
           <Webhook className="w-4 h-4 text-fuchsia-400" />
        </div>
        <span className="text-sm font-black tracking-wide text-zinc-100 uppercase">{data.label || 'WH Response'}</span>
      </div>
      <div className="p-3 bg-black/40 rounded-b-2xl flex items-center gap-2 border-b border-fuchsia-500/20">
         <span className="text-[10px] font-black bg-fuchsia-500/20 text-fuchsia-400 px-2 rounded tracking-widest">{data.statusCode || 200}</span>
         <span className="text-[10px] font-mono text-zinc-400 truncate w-full tracking-widest uppercase">HTTP Payload</span>
      </div>
    </div>
  );
}

export function WhileLoopNode({ data }: { data: any }) {
  return (
    <div className={`w-64 shadow-md rounded-xl bg-slate-900 border-2 border-slate-700/50 relative overflow-visible transition-all ${getStatusGlow(data.executionStatus)}`}>
      <Handle type="target" position={Position.Top} className="absolute -top-3 left-1/2 w-4 h-4 bg-teal-400 border-2 border-slate-900" />
      
      <div className="p-3 bg-slate-800/50 rounded-t-xl border-b border-slate-700/50 flex items-center gap-2">
        <Repeat className="w-4 h-4 text-teal-400" />
        <span className="text-sm font-bold text-slate-200">While Loop</span>
      </div>
      
      <div className="p-4 text-xs font-mono text-slate-300 break-words bg-black/40">
        {data.condition || 'Configure recursive exit condition (ex: !{{query.done}})'}
      </div>

      <div className="flex justify-between p-2 border-t border-slate-700/50 bg-slate-800/20 rounded-b-xl relative h-8">
        <span className="text-[10px] font-bold text-teal-400 absolute bottom-1 left-2 tracking-widest uppercase">Loop</span>
        <Handle 
          type="source" 
          position={Position.Bottom} 
          id="loop" 
          className="absolute -bottom-3 left-8 w-4 h-4 bg-teal-500 border-2 border-slate-900" 
        />
        
        <span className="text-[10px] font-bold text-slate-400 absolute bottom-1 right-2 tracking-widest uppercase">Done</span>
        <Handle 
          type="source" 
          position={Position.Bottom} 
          id="done" 
          className="absolute -bottom-3 right-6 w-4 h-4 bg-slate-500 border-2 border-slate-900" 
        />
      </div>
    </div>
  );
}
