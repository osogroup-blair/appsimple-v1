import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useBlueprintStore } from '../store/blueprint-store';
import { Card, CardContent, Button, Badge, Input, Textarea } from '@appsimple/ui';
import { ChevronLeft, ChevronDown, ChevronRight, Plus, Trash2, Target, Users, Zap, Workflow, Shield, Box, FileText, Layers, Network, Sparkles } from 'lucide-react';
import type { L1Capability } from '../types/design-time-project';
import { useRegisterChatContext } from '../../core/chat/chat-context';
import { L1DetailsGeneratorDialog, L2ListGeneratorDialog } from '../components/capability-ai-generators';

const L1_ICONS: Record<string, React.ElementType> = {
  Experience: Users, Agent: Zap, Workflow: Workflow, Integration: Shield, Foundation: Box,
};

const L1_COLORS: Record<string, { color: string; border: string }> = {
  Experience: { color: 'text-violet-500 bg-violet-500/10', border: 'border-violet-500' },
  Agent: { color: 'text-blue-500 bg-blue-500/10', border: 'border-blue-500' },
  Workflow: { color: 'text-emerald-500 bg-emerald-500/10', border: 'border-emerald-500' },
  Integration: { color: 'text-amber-500 bg-amber-500/10', border: 'border-amber-500' },
  Foundation: { color: 'text-orange-500 bg-orange-500/10', border: 'border-orange-500' },
};

function useL1Updater(domain: string) {
  const store = useBlueprintStore();
  const map: Record<string, { update: any }> = {
    Experience: { update: store.updateL1Experience },
    Agent: { update: store.updateL1Agent },
    Workflow: { update: store.updateL1Workflow },
    Integration: { update: store.updateL1Integration },
    Foundation: { update: store.updateL1Foundation },
  };
  return map[domain] || { update: () => {} };
}

function useL2Manager(domain: string) {
  const store = useBlueprintStore();
  const map: Record<string, { add: any, del: any }> = {
    Experience: { add: store.addL2UseCase, del: store.deleteL2UseCase },
    Agent: { add: store.addL2Skill, del: store.deleteL2Skill },
    Workflow: { add: store.addL2WorkflowStep, del: store.deleteL2WorkflowStep },
    Integration: { add: store.addL2System, del: store.deleteL2System },
    Foundation: { add: store.addL2Subsystem, del: store.deleteL2Subsystem },
  };
  return map[domain] || { add: () => {}, del: () => {} };
}

export function CapabilityOverviewPage() {
  const { capabilityId } = useParams<{ capabilityId: string }>();
  const project = useBlueprintStore(state => state.project);

  if (!project || !capabilityId) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-muted-foreground">Capability not found. <Link to="/admin/design-time/strategy" className="text-indigo-500 underline">Return to Strategy</Link></p>
      </div>
    );
  }

  // Find the L1 Capability
  let capability: L1Capability | undefined;
  for (const arr of Object.values(project.strategy.capabilities)) {
    const found = arr.find((c: L1Capability) => c.capability_id === capabilityId);
    if (found) { capability = found; break; }
  }

  if (!capability) return <div className="flex items-center justify-center min-h-[60vh]"><p className="text-muted-foreground">Capability {capabilityId} not found.</p></div>;

  const Icon = L1_ICONS[capability.domain] || Target;
  const colorSchema = L1_COLORS[capability.domain] || L1_COLORS.Foundation;
  const primaryBgClass = colorSchema.color.split(' ')[0].replace('text-', 'bg-');

  const l2Functions = [
    ...project.strategy.functions.use_cases,
    ...project.strategy.functions.skills,
    ...project.strategy.functions.workflow_steps,
    ...project.strategy.functions.systems,
    ...project.strategy.functions.subsystems,
  ].filter(f => f.capability_ref === capabilityId);

  // Aggregate stats
  const domains = ['user_stories', 'agent_tools', 'workflow_actions', 'specs', 'configurations'] as const;
  let allStories: any[] = [];
  for (const d of domains) {
    if (project.strategy.details?.[d]) {
      allStories = [...allStories, ...project.strategy.details[d].filter((s: any) => l2Functions.some(l2 => l2.function_id === s.function_ref))];
    }
  }
  const stDone = allStories.filter(s => s.status === 'Done').length;
  const completionPercentage = allStories.length === 0 ? 0 : Math.round((stDone / allStories.length) * 100);

  useRegisterChatContext({
    pageId: `capability-overview-${capabilityId}`,
    platformObjects: [{ id: capability.capability_id, type: 'Capability', ...capability }],
    uiState: { completionPercentage }
  });

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-8 pb-24 px-4 md:px-8" data-testid={`page-capability-${capabilityId}`}>
      {/* ── Progress Bar ── */}
      <div className="w-full h-1.5 bg-muted rounded-b overflow-hidden fixed top-0 left-0 z-50">
         <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${completionPercentage}%` }} />
      </div>

      {/* ── Breadcrumb ── */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground pt-4">
        <Link to="/admin/design-time/strategy" className="hover:text-foreground transition-colors">Strategy</Link>
        <span>/</span>
        <span className="text-foreground font-medium">{capability.name}</span>
      </div>

      {/* ── Header ── */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
          <Link to="/admin/design-time/strategy"><ChevronLeft className="w-4 h-4" /></Link>
        </Button>
        <div className="flex-1">
          <Badge variant="outline" className={`font-mono text-[10px] w-fit mb-1 border-l-2 ${colorSchema.border}`}>
            {capability.capability_id} \ {capability.domain}
          </Badge>
          <h1 className={`text-2xl font-bold tracking-tight flex items-center gap-3 ${colorSchema.color.split(' ')[0]}`}>
            <Icon className="w-7 h-7" /> {capability.name}
          </h1>
        </div>
      </div>
      <div className={`h-1.5 rounded-full ${primaryBgClass}`} />

      {/* ── Editable Properties ── */}
      <L1EditableFields capability={capability} colorSchema={colorSchema} />

      {/* ── Context & Traceability ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="shadow-sm border-dashed">
           <CardContent className="p-4 space-y-2">
             <div className="flex items-center gap-2 text-muted-foreground mb-3">
               <Users className="w-4 h-4" /> <span className="text-sm font-semibold uppercase">Supported User Groups</span>
             </div>
             {project.strategy.user_groups.length > 0 ? (
               <div className="flex flex-wrap gap-2">
                 {project.strategy.user_groups.map(ug => <Badge key={ug.user_group_id} variant="secondary" className="text-xs">{ug.name}</Badge>)}
               </div>
             ) : (
               <p className="text-xs text-muted-foreground italic">No user groups defined.</p>
             )}
           </CardContent>
        </Card>
        <Card className="shadow-sm border-dashed">
           <CardContent className="p-4 space-y-2">
             <div className="flex items-center gap-2 text-muted-foreground mb-3">
               <Network className="w-4 h-4" /> <span className="text-sm font-semibold uppercase">Value Streams</span>
             </div>
             {project.strategy.value_streams.length > 0 ? (
               <div className="flex flex-wrap gap-2">
                 {project.strategy.value_streams.map(vs => <Badge key={vs.value_stream_id} variant="secondary" className="text-xs">{vs.name}</Badge>)}
               </div>
             ) : (
               <p className="text-xs text-muted-foreground italic">No value streams defined.</p>
             )}
           </CardContent>
        </Card>
      </div>

      {/* ── L2 Execution Board ── */}
      <ExecutionBoard capability={capability} l2Functions={l2Functions} project={project} primaryBgClass={primaryBgClass} />
    </div>
  );
}

function L1EditableFields({ capability, colorSchema }: { capability: L1Capability, colorSchema: any }) {
  const { update } = useL1Updater(capability.domain);
  const [isOpen, setIsOpen] = useState(false);
  const [showL1AI, setShowL1AI] = useState(false);

  return (
    <Card className="shadow-sm">
      <div className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/30 transition-colors" onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
        <Layers className={`w-4 h-4 ${colorSchema.color.split(' ')[0]}`} />
        <span className="text-sm font-semibold">Capability Details</span>
        <Button size="sm" variant="outline" className="h-7 text-xs ml-2 gap-1.5 text-violet-600 hover:text-violet-700 hover:bg-violet-50" onClick={(e) => { e.stopPropagation(); setShowL1AI(true); }}>
          <Sparkles className="w-3.5 h-3.5" /> AI Assist
        </Button>
        <div className="flex-1" />
        <Badge variant="secondary" className="text-[9px] font-mono">Complexity: {capability.complexity}</Badge>
        <Badge variant="secondary" className="text-[9px] font-mono">Effort: {capability.effort} pts</Badge>
      </div>
      {isOpen && (
        <CardContent className="border-t space-y-4 pt-4 bg-muted/5">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Name</label>
            <Input value={capability.name || ''} onChange={(e: any) => update(capability.capability_id, { name: e.target.value })} className="text-sm" />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</label>
            <Textarea value={capability.description || ''} onChange={(e: any) => update(capability.capability_id, { description: e.target.value })} className="min-h-[60px] text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Complexity</label>
              <select value={capability.complexity || 'Medium'} onChange={(e: any) => update(capability.capability_id, { complexity: e.target.value })} className="w-full h-9 rounded-md border bg-transparent px-3 text-sm">
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Effort</label>
              <Input value={capability.effort || ''} onChange={(e: any) => update(capability.capability_id, { effort: e.target.value })} className="text-sm font-mono" placeholder="Story points" />
            </div>
          </div>
          
          {/* Domain Specific Fields */}
          {capability.domain === 'Agent' && (
            <div className="space-y-4 pt-4 border-t border-dashed">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Autonomy Level</label>
                  <select value={(capability as any).autonomy_level || 'Supervised'} onChange={(e: any) => update(capability.capability_id, { autonomy_level: e.target.value })} className="w-full h-9 rounded-md border bg-transparent px-3 text-sm">
                    <option value="Human-in-the-loop">Human-in-the-loop</option>
                    <option value="Supervised">Supervised</option>
                    <option value="Autonomous">Autonomous</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Model Preference</label>
                  <Input value={(capability as any).model_preference || ''} onChange={(e: any) => update(capability.capability_id, { model_preference: e.target.value })} className="text-sm" placeholder="gpt-4-turbo" />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Workflow References (CSV)</label>
                <Input value={((capability as any).workflow_ref_ids || []).join(', ')} onChange={(e: any) => update(capability.capability_id, { workflow_ref_ids: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })} className="text-sm" placeholder="WF-001, WF-002" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Escalation Rules (Newline separated)</label>
                <Textarea value={((capability as any).escalation_rules || []).join('\n')} onChange={(e: any) => update(capability.capability_id, { escalation_rules: e.target.value.split('\n').map((s: string) => s.trim()).filter(Boolean) })} className="min-h-[60px] text-sm" placeholder="Rule 1\nRule 2" />
              </div>
            </div>
          )}
          {capability.domain === 'Workflow' && (
            <div className="space-y-4 pt-4 border-t border-dashed">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Trigger Type</label>
                  <select value={(capability as any).trigger_type || 'Event'} onChange={(e: any) => update(capability.capability_id, { trigger_type: e.target.value })} className="w-full h-9 rounded-md border bg-transparent px-3 text-sm">
                    <option value="CRON">CRON</option>
                    <option value="Webhook">Webhook</option>
                    <option value="Manual">Manual</option>
                    <option value="Event">Event</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">SLA Duration</label>
                  <Input value={(capability as any).sla_duration || ''} onChange={(e: any) => update(capability.capability_id, { sla_duration: e.target.value })} className="text-sm" placeholder="2h" />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Activity Diagram URL</label>
                <Input value={(capability as any).activity_diagram || ''} onChange={(e: any) => update(capability.capability_id, { activity_diagram: e.target.value })} className="text-sm" placeholder="https://..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Global Inputs (CSV)</label>
                  <Input value={((capability as any).inputs || []).join(', ')} onChange={(e: any) => update(capability.capability_id, { inputs: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })} className="text-sm" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Global Outputs (CSV)</label>
                  <Input value={((capability as any).outputs || []).join(', ')} onChange={(e: any) => update(capability.capability_id, { outputs: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })} className="text-sm" />
                </div>
              </div>
            </div>
          )}
          {capability.domain === 'Experience' && (
            <div className="space-y-4 pt-4 border-t border-dashed">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Delivery Channels (CSV)</label>
                  <Input value={((capability as any).delivery_channels || []).join(', ')} onChange={(e: any) => update(capability.capability_id, { delivery_channels: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })} className="text-sm" placeholder="Web, iOS" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Audience Segment</label>
                  <Input value={(capability as any).audience_segment || ''} onChange={(e: any) => update(capability.capability_id, { audience_segment: e.target.value })} className="text-sm" placeholder="B2B" />
                </div>
              </div>
            </div>
          )}
          {capability.domain === 'Integration' && (
            <div className="space-y-4 pt-4 border-t border-dashed">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Protocol</label>
                  <select value={(capability as any).protocol || 'REST'} onChange={(e: any) => update(capability.capability_id, { protocol: e.target.value })} className="w-full h-9 rounded-md border bg-transparent px-3 text-sm">
                    <option value="REST">REST</option>
                    <option value="GraphQL">GraphQL</option>
                    <option value="gRPC">gRPC</option>
                    <option value="WebSocket">WebSocket</option>
                    <option value="SOAP">SOAP</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Vendor Support Tier</label>
                  <Input value={(capability as any).vendor_support_tier || ''} onChange={(e: any) => update(capability.capability_id, { vendor_support_tier: e.target.value })} className="text-sm" placeholder="Tier 1" />
                </div>
              </div>
            </div>
          )}
          {capability.domain === 'Foundation' && (
            <div className="space-y-4 pt-4 border-t border-dashed">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Compliance Standards (CSV)</label>
                  <Input value={((capability as any).compliance_standards || []).join(', ')} onChange={(e: any) => update(capability.capability_id, { compliance_standards: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })} className="text-sm" placeholder="SOC2, HIPAA" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Deployment Region</label>
                  <Input value={(capability as any).deployment_region || ''} onChange={(e: any) => update(capability.capability_id, { deployment_region: e.target.value })} className="text-sm" placeholder="us-east-1" />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Supported Flow Items (CSV)</label>
                <Input value={((capability as any).supports_flow_item_refs || []).join(', ')} onChange={(e: any) => update(capability.capability_id, { supports_flow_item_refs: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })} className="text-sm" />
              </div>
            </div>
          )}
        </CardContent>
      )}

      <L1DetailsGeneratorDialog
        open={showL1AI}
        onOpenChange={setShowL1AI}
        onApply={(draft) => update(capability.capability_id, draft)}
        domain={capability.domain}
        capabilityName={capability.name}
      />
    </Card>
  );
}

function ExecutionBoard({ capability, l2Functions, project, primaryBgClass }: { capability: L1Capability, l2Functions: any[], project: any, primaryBgClass: string }) {
  const { add, del } = useL2Manager(capability.domain);
  const [showL2AI, setShowL2AI] = useState(false);
  
  const domainTerminology: Record<string, { title: string, add: string }> = {
    Experience: { title: 'Use Cases', add: 'Add Use Case' },
    Agent: { title: 'Skills', add: 'Add Skill' },
    Workflow: { title: 'Workflow Steps', add: 'Add Step' },
    Integration: { title: 'Systems', add: 'Add System' },
    Foundation: { title: 'Subsystems', add: 'Add Subsystem' },
  };
  const term = domainTerminology[capability.domain] || { title: 'L2 Functions', add: 'Add Function' };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold flex items-center gap-2 tracking-tight">Execution Board: {term.title}</h2>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-2 text-xs" asChild>
            <Link to={`/admin/design-time/architecture#${capability.capability_id}`}><Target className="w-3.5 h-3.5" /> View Architecture</Link>
          </Button>
          <Button variant="outline" size="sm" className="gap-2 text-xs text-violet-600 hover:text-violet-700 hover:bg-violet-50" onClick={() => setShowL2AI(true)}>
            <Sparkles className="w-3.5 h-3.5" /> AI Assist
          </Button>
          <Button variant="default" size="sm" className={`gap-2 text-xs ${primaryBgClass} text-white hover:opacity-90 border-0`} onClick={() => add({ capability_ref: capability.capability_id, name: `New ${term.add.split(' ').slice(1).join(' ')}`, domain: capability.domain, description: '' })}>
            <Plus className="w-3.5 h-3.5" /> {term.add}
          </Button>
        </div>
      </div>

      {l2Functions.length === 0 ? (
        <Card className="border border-dashed"><CardContent className="p-12 text-center text-muted-foreground text-sm">No {term.title} mapped. Click "{term.add}" to start decomposing.</CardContent></Card>
      ) : (
        <div className="flex flex-col gap-3">
          {l2Functions.map(l2 => (
            <L2RowCard key={l2.function_id} l2={l2} project={project} onDelete={() => del(l2.function_id)} />
          ))}
        </div>
      )}

      <L2ListGeneratorDialog
        open={showL2AI}
        onOpenChange={setShowL2AI}
        onApply={(drafts) => {
          drafts.forEach(draft => add({ 
            capability_ref: capability.capability_id, 
            name: draft.name, 
            description: draft.description, 
            domain: capability.domain 
          }));
        }}
        domain={capability.domain}
        capabilityName={capability.name}
      />
    </div>
  );
}

function L2RowCard({ l2, project, onDelete }: { l2: any, project: any, onDelete: () => void }) {
  // Aggregate Metrics
  const testCases = project.solution_intent.test_cases.filter((tc: any) => tc.function_ref === l2.function_id);
  const tcPass = testCases.filter((tc: any) => tc.status === 'Pass').length;
  const tcFail = testCases.filter((tc: any) => tc.status === 'Fail').length;

  const domains = ['user_stories', 'agent_tools', 'workflow_actions', 'specs', 'configurations'] as const;
  let stories: any[] = [];
  for (const d of domains) {
    if (project.strategy.details?.[d]) {
      stories = [...stories, ...project.strategy.details[d].filter((s: any) => s.function_ref === l2.function_id)];
    }
  }
  const stDone = stories.filter(s => s.status === 'Done').length;
  
  let L2Icon = FileText;
  if (l2.domain === 'Experience') L2Icon = Users;
  else if (l2.domain === 'Agent') L2Icon = Zap;
  else if (l2.domain === 'Workflow') L2Icon = Workflow;

  return (
    <Card className="group border shadow-sm hover:border-border transition-colors">
      <div className="flex flex-col md:flex-row md:items-center p-3 gap-4">
        {/* Identity */}
        <div className="flex-1 min-w-0 flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-muted/50 flex items-center justify-center shrink-0">
            <L2Icon className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="min-w-0">
            <Link to={`/admin/design-time/function/${l2.function_id}`} className="font-semibold text-sm hover:underline truncate block">
              {l2.name || 'Untitled Function'}
            </Link>
            <div className="flex items-center gap-2 mt-0.5">
              <Badge variant="outline" className="text-[9px] font-mono">{l2.function_id}</Badge>
              <span className="text-[10px] text-muted-foreground truncate">{l2.description || 'No description'}</span>
            </div>
          </div>
        </div>

        {/* Metrics */}
        <div className="flex items-center gap-6 md:pr-4">
          {l2.domain === 'Experience' && (
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase">Pages</span>
              <span className="text-sm font-bold">{(l2.pages || []).length}</span>
            </div>
          )}
          {l2.domain === 'Agent' && (
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase">Owner</span>
              <span className="text-sm font-bold truncate max-w-[80px]">{l2.owner || 'Unassigned'}</span>
            </div>
          )}
          {l2.domain === 'Workflow' && (
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase">Actor</span>
              <span className="text-sm font-bold truncate max-w-[80px]">{l2.actor_type || 'System'}</span>
            </div>
          )}
          {l2.domain === 'Integration' && (
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase">Auth</span>
              <span className="text-sm font-bold truncate max-w-[80px]">{l2.auth?.type || 'None'}</span>
            </div>
          )}
          {l2.domain === 'Foundation' && (
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase">Assets</span>
              <span className="text-sm font-bold">{(l2.assets || []).length}</span>
            </div>
          )}
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase">L3 Items</span>
            <span className="text-sm font-bold flex items-center gap-1">{stDone}<span className="text-muted-foreground font-normal">/ {stories.length}</span></span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase">Tests (P/F)</span>
            <span className="text-sm font-bold flex items-center gap-1 text-emerald-500">{tcPass} <span className="text-muted-foreground font-normal">/</span> <span className="text-red-500">{tcFail}</span></span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 md:border-l md:pl-4">
          <Button variant="ghost" size="sm" className="h-8 text-xs" asChild>
            <Link to={`/admin/design-time/function/${l2.function_id}`}>Edit</Link>
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive/60 hover:text-destructive opacity-0 md:group-hover:opacity-100 transition-opacity" onClick={onDelete}>
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
