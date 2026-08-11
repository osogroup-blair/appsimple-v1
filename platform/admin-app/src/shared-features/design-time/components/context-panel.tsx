import { useBlueprintStore } from '../store/blueprint-store';
import { AlertCircle, FileDigit, Shield, CheckCircle2 } from 'lucide-react';
import type { ValidationIssue } from '../utils/blueprint-validator';
import type { TreeNodeAddress } from './blueprint-tree';

interface ContextPanelProps {
  activeNode: TreeNodeAddress;
  issues: ValidationIssue[];
}

export function ContextPanel({ activeNode, issues }: ContextPanelProps) {
  const blueprint = useBlueprintStore(state => state.blueprint);

  const activeIssues = issues.filter(issue => issue.entityId === activeNode.id);

  if (!blueprint) return null;

  const allReqCount =
    blueprint.requirements.experiences.length +
    blueprint.requirements.agents.length +
    blueprint.requirements.workflows.length +
    blueprint.requirements.integrations.length +
    blueprint.requirements.foundations.length;

  return (
    <div className="flex flex-col h-full bg-muted/5">
      <div className="h-10 border-b flex items-center px-4 shrink-0 bg-muted/10">
        <span className="text-xs font-bold tracking-widest uppercase text-muted-foreground flex items-center gap-2">
           <Shield className="w-3.5 h-3.5" /> Integrity & Tracing
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">

        {/* Validation Section */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
             <AlertCircle className="w-3.5 h-3.5" /> Validation State
          </h3>

          {issues.length === 0 ? (
             <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-md flex items-start gap-2 text-sm text-emerald-700 dark:text-emerald-400">
               <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
               <p>Blueprint structure is valid. No orphan nodes or missing references detected.</p>
             </div>
          ) : activeNode.id === null ? (
            <div className="space-y-2">
               {issues.slice(0, 5).map((issue, idx) => (
                 <div key={idx} className={`p-2 rounded-md border text-xs flex gap-2 ${issue.type === 'error' ? 'bg-destructive/10 border-destructive/20 text-destructive' : 'bg-amber-500/10 border-amber-500/20 text-amber-600'}`}>
                   <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                   <span>{issue.message}</span>
                 </div>
               ))}
               {issues.length > 5 && (
                 <div className="text-xs text-center text-muted-foreground font-medium italic mt-2">
                   + {issues.length - 5} more issues
                 </div>
               )}
            </div>
          ) : activeIssues.length > 0 ? (
             <div className="space-y-2">
               {activeIssues.map((issue, idx) => (
                 <div key={idx} className={`p-2 rounded-md border text-xs flex gap-2 ${issue.type === 'error' ? 'bg-destructive/10 border-destructive/20 text-destructive' : 'bg-amber-500/10 border-amber-500/20 text-amber-600'}`}>
                   <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                   <span>{issue.message}</span>
                 </div>
               ))}
             </div>
          ) : (
             <div className="p-3 bg-muted/30 border rounded-md text-xs text-muted-foreground text-center italic">
               No validation warnings for this specific node.
             </div>
          )}
        </div>

        {/* Blueprint Metrics */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
             <FileDigit className="w-3.5 h-3.5" /> Blueprint Metrics
          </h3>

          <div className="p-3 border rounded-md bg-card shadow-sm space-y-2">
             <MetricRow label="User Groups" value={blueprint.user_groups.length} />
             <MetricRow label="Value Streams" value={blueprint.value_streams.length} />
             <MetricRow label="Business Objects" value={blueprint.business_objects.length} />
             <MetricRow label="Flow Items" value={blueprint.flow_items.length} />
             <MetricRow label="State Models" value={blueprint.state_models.length} />
             <MetricRow label="Requirements (CAP)" value={allReqCount} />
             <MetricRow label="Phases" value={blueprint.phases.length} />
             <MetricRow label="Demos" value={blueprint.demos.length} />
          </div>
        </div>

        {/* Schema Status */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Schema Version</h3>
          <div className="p-3 border rounded-md bg-card shadow-sm text-xs space-y-1">
            <div className="flex justify-between"><span className="text-muted-foreground">Version</span><span className="font-mono font-semibold">{blueprint.metadata.version}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Status</span><span className="font-mono font-semibold">{blueprint.metadata.status}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Last Updated</span><span className="font-mono font-semibold">{blueprint.metadata.last_updated}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono font-semibold">{value}</span>
    </div>
  );
}
