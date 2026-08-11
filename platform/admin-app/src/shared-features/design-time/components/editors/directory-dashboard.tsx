import { useBlueprintStore } from '../../store/blueprint-store';
import { Card, CardContent, Badge, Button, Separator } from '@appsimple/ui';
import { Box, GitBranch, Activity, Database, ClipboardCheck, Cpu, Presentation, Users, Globe, Bot, Workflow, Plug, Shield, Plus, Target, Settings } from 'lucide-react';
import type { TreeNodeAddress } from '../blueprint-tree';

interface DirectoryDashboardProps {
  type: string;
  onNavigate: (node: TreeNodeAddress) => void;
}

export function DirectoryDashboard({ type, onNavigate }: DirectoryDashboardProps) {
  const store = useBlueprintStore();
  const bp = store.blueprint;
  if (!bp) return null;

  // Root-level dashboard
  if (type === 'root') {
    const sections = [
      { label: 'Problem & Solution', icon: Target, type: 'problem_solution', count: bp.problem_solution_analysis.introduction ? 1 : 0, color: 'text-amber-500' },
      { label: 'User Groups', icon: Users, type: 'category_user_groups', count: bp.user_groups.length, color: 'text-violet-500' },
      { label: 'Value Streams', icon: GitBranch, type: 'category_value_streams', count: bp.value_streams.length, color: 'text-cyan-500' },
      { label: 'Business Objects', icon: Box, type: 'category_business_objects', count: bp.business_objects.length, color: 'text-blue-500' },
      { label: 'Flow Items', icon: Activity, type: 'category_flow_items', count: bp.flow_items.length, color: 'text-orange-500' },
      { label: 'State Models', icon: Database, type: 'category_state_models', count: bp.state_models.length, color: 'text-pink-500' },
      { label: 'Requirements', icon: ClipboardCheck, type: 'category_requirements', count: reqCount(bp), color: 'text-indigo-500' },
      { label: 'Phases', icon: Cpu, type: 'category_phases', count: bp.phases.length, color: 'text-emerald-500' },
      { label: 'Demos', icon: Presentation, type: 'category_demos', count: bp.demos.length, color: 'text-purple-500' },
      { label: 'Metadata', icon: Settings, type: 'metadata', count: bp.metadata.status === 'Draft' ? 0 : 1, color: 'text-zinc-500' },
    ];

    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in zoom-in-95 pb-12">
        <div>
          <Badge className="bg-indigo-500 mb-2">Blueprint Root</Badge>
          <h1 className="text-3xl font-bold font-mono tracking-tight">{bp.solution_name}</h1>
          <p className="text-sm text-muted-foreground font-mono opacity-50 mt-1">{bp.blueprint_id} · v{bp.metadata.version} · {bp.metadata.status}</p>
        </div>
        <Separator />
        <div className="grid grid-cols-2 gap-4">
          {sections.map(s => (
            <Card key={s.type} className="shadow-none border-muted/50 border bg-muted/5 hover:bg-muted/10 transition-colors cursor-pointer group" onClick={() => onNavigate({ type: s.type, id: null })}>
              <CardContent className="flex items-center gap-4 py-4">
                <s.icon className={`w-8 h-8 ${s.color} opacity-70 group-hover:opacity-100 transition-opacity`} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">{s.label}</p>
                  <p className="text-xs text-muted-foreground">{s.count} {s.count === 1 ? 'item' : 'items'}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Category-level dashboards
  const categoryConfig: Record<string, { label: string; createType: string; createLabel: string; icon: any; items: Array<{ id: string; name: string; sub?: string; targetType?: string }> }> = {
    category_user_groups: { label: 'User Groups', createType: 'create_user_group', createLabel: 'Add User Group', icon: Users, items: bp.user_groups.map(ug => ({ id: ug.user_group_id, name: ug.name, sub: `${ug.objectives.length} objectives` })) },
    category_value_streams: { label: 'Value Streams', createType: 'create_value_stream', createLabel: 'Add Value Stream', icon: GitBranch, items: bp.value_streams.map(vs => ({ id: vs.value_stream_id, name: vs.name, sub: `${vs.objectives.length} objectives · ${vs.flow_item_refs.length} BOs` })) },
    category_business_objects: { label: 'Business Objects', createType: 'create_business_object', createLabel: 'Define Object', icon: Box, items: bp.business_objects.map(bo => ({ id: bo.object_id, name: bo.name, sub: `${bo.object_type} · ${bo.attributes.length} attrs` })) },
    category_flow_items: { label: 'Flow Items', createType: 'create_flow_item', createLabel: 'Add Flow Item', icon: Activity, items: bp.flow_items.map(fi => ({ id: fi.flow_item_id, name: fi.name, sub: fi.flow_item_type })) },
    category_state_models: { label: 'State Models', createType: 'create_state_model', createLabel: 'Add State Model', icon: Database, items: bp.state_models.map(sm => ({ id: sm.state_model_id, name: sm.name, sub: `${sm.states.length} states · ${sm.transitions.length} transitions` })) },
    category_phases: { label: 'Phases', createType: 'create_phase', createLabel: 'Add Phase', icon: Cpu, items: bp.phases.map(ph => ({ id: ph.phase_id, name: ph.name, sub: `${ph.capability_refs.length} capabilities` })) },
    category_demos: { label: 'Demos', createType: 'create_demo', createLabel: 'Add Demo', icon: Presentation, items: bp.demos.map(d => ({ id: d.demo_id, name: d.name, sub: `${d.user_journey.length} journey steps` })) },
    category_requirements: { label: 'Requirements', createType: '', createLabel: '', icon: ClipboardCheck, items: [
      { id: 'experiences', targetType: 'category_experiences', name: 'Experiences', sub: `${bp.requirements.experiences.length} capabilities` },
      { id: 'agents', targetType: 'category_agents', name: 'AI Agents', sub: `${bp.requirements.agents.length} capabilities` },
      { id: 'workflows', targetType: 'category_workflows', name: 'Workflows', sub: `${bp.requirements.workflows.length} capabilities` },
      { id: 'integrations', targetType: 'category_integrations', name: 'Integrations', sub: `${bp.requirements.integrations.length} capabilities` },
      { id: 'foundations', targetType: 'category_foundations', name: 'Foundations', sub: `${bp.requirements.foundations.length} capabilities` },
    ] },
    category_experiences: { label: 'Experiences', createType: 'create_experience', createLabel: 'Add Experience', icon: Globe, items: bp.requirements.experiences.map(e => ({ id: e.capability_id, name: e.name, sub: `${e.use_cases.length} use cases` })) },
    category_agents: { label: 'AI Agents', createType: 'create_agent', createLabel: 'Add Agent', icon: Bot, items: bp.requirements.agents.map(a => ({ id: a.capability_id, name: a.name, sub: `${a.skills.length} skills` })) },
    category_workflows: { label: 'Workflows', createType: 'create_workflow', createLabel: 'Add Workflow', icon: Workflow, items: bp.requirements.workflows.map(w => ({ id: w.capability_id, name: w.name, sub: `${w.steps.length} steps` })) },
    category_integrations: { label: 'Integrations', createType: 'create_integration', createLabel: 'Add Integration', icon: Plug, items: bp.requirements.integrations.map(i => ({ id: i.capability_id, name: i.name, sub: `${i.systems.length} systems` })) },
    category_foundations: { label: 'Foundations', createType: 'create_foundation', createLabel: 'Add Foundation', icon: Shield, items: bp.requirements.foundations.map(f => ({ id: f.capability_id, name: f.name, sub: `${f.subsystems.length} subsystems` })) },
  };

  const config = categoryConfig[type];
  if (!config) return <div className="p-8 text-center text-muted-foreground">Unknown category: {type}</div>;

  const entityTypeMap: Record<string, string> = {
    category_user_groups: 'user_group',
    category_value_streams: 'value_stream',
    category_business_objects: 'business_object',
    category_flow_items: 'flow_item',
    category_state_models: 'state_model',
    category_phases: 'phase',
    category_demos: 'demo',
    category_experiences: 'experience',
    category_agents: 'agent_capability',
    category_workflows: 'workflow_capability',
    category_integrations: 'integration_capability',
    category_foundations: 'foundation_capability',
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in zoom-in-95 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <Badge className="bg-indigo-500 mb-2">{config.label}</Badge>
          <h2 className="text-2xl font-bold font-mono tracking-tight">{config.items.length} {config.label}</h2>
        </div>
        {config.createType && (
          <Button variant="outline" className="gap-2 h-9" onClick={() => onNavigate({ type: config.createType, id: null })}>
            <Plus className="w-4 h-4" /> {config.createLabel}
          </Button>
        )}
      </div>
      <Separator />
      {config.items.length === 0 ? (
        <div className="text-center py-12 border-dashed border-2 rounded-lg bg-muted/10 opacity-70">
          <p className="text-muted-foreground font-mono text-sm">No {config.label.toLowerCase()} defined yet.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {config.items.map((item: any, idx) => (
            <Card key={item.id || idx} className="shadow-none border-muted/50 border bg-muted/5 hover:bg-muted/10 transition-colors cursor-pointer" onClick={() => (item.id || item.targetType) && onNavigate({ type: item.targetType || entityTypeMap[type] || type, id: item.targetType ? null : item.id })}>
              <CardContent className="flex items-center gap-4 py-3">
                <config.icon className="w-5 h-5 text-muted-foreground opacity-60 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{item.name}</p>
                  <p className="text-xs text-muted-foreground">{item.sub}</p>
                </div>
                {item.id && !item.targetType && <Badge variant="outline" className="text-[10px] font-mono shrink-0">{item.id}</Badge>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function reqCount(bp: any): number {
  return bp.requirements.experiences.length + bp.requirements.agents.length + bp.requirements.workflows.length + bp.requirements.integrations.length + bp.requirements.foundations.length;
}
