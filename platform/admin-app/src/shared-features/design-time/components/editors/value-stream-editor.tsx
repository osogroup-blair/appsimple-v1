import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button } from '@appsimple/ui';
import { Badge } from '@appsimple/ui';
import { Trash2, GitBranch, Plus } from 'lucide-react';
import { StringListEditor } from './string-list-editor';
import { MultiReferencePicker } from './multi-reference-picker';
import { generateId } from '../../utils/id-generator';
import type { L1Capability } from '../../types/design-time-project';

export function ValueStreamEditor({ id }: { id: string }) {
  const store = useBlueprintStore();
  const vs = store.blueprint?.value_streams.find(v => v.value_stream_id === id);
  if (!vs) return <p className="p-8 text-center text-red-500">Value Stream not found.</p>;

  const update = (field: string, value: any) => store.updateValueStream(id, { [field]: value });

  const strategy = store.getStrategy();
  const allCaps: L1Capability[] = strategy ? [
    ...strategy.capabilities.experiences,
    ...strategy.capabilities.agents,
    ...strategy.capabilities.workflows,
    ...strategy.capabilities.integrations,
    ...strategy.capabilities.foundations
  ] : [];
  
  const derivedCaps = allCaps.filter(c => vs.capability_refs?.includes(c.capability_id));

  const addStage = () => {
    const newStage = { stage_id: generateId('ST'), name: 'New Stage', description: '' };
    update('stages', [...(vs.stages || []), newStage]);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div className="flex justify-between items-start">
        <div>
          <Badge className="bg-cyan-500 mb-2">Value Stream</Badge>
          <Input 
            value={vs.name} 
            onChange={e => update('name', e.target.value)} 
            className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-cyan-500/50 focus-visible:ring-0 focus-visible:border-cyan-500 px-0 shadow-none rounded-none w-full min-w-[300px]" 
          />
          <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{vs.value_stream_id}</p>
        </div>
        <ConfirmDeleteDialog onConfirm={() => store.deleteValueStream(id)}><Button variant="destructive" size="icon"  className="shrink-0 h-9 w-9"><Trash2 className="w-4 h-4" /></Button></ConfirmDeleteDialog>
      </div>
      <Separator />
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><GitBranch className="w-5 h-5 text-cyan-500" /> Core Definition</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Description</Label><Textarea value={vs.description} onChange={e => update('description', e.target.value)} className="min-h-[80px] resize-none" placeholder="End-to-end business outcome this value stream enables..." /></div>
        </CardContent>
      </Card>
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Objectives</CardTitle></CardHeader>
        <CardContent><StringListEditor items={vs.objectives} onChange={v => update('objectives', v)} placeholder="Objective..." addLabel="Add Objective" /></CardContent>
      </Card>
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Triggers</CardTitle></CardHeader>
        <CardContent><StringListEditor items={vs.triggers} onChange={v => update('triggers', v)} placeholder="What initiates this stream..." addLabel="Add Trigger" /></CardContent>
      </Card>
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">Stages</CardTitle>
          <Button variant="outline" size="sm" onClick={addStage} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Stage</Button>
        </CardHeader>
        <CardContent>
          {(!vs.stages || vs.stages.length === 0) ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No stages defined. Define the chronological flow.</p></div>
          ) : (
            <div className="space-y-4">
              {vs.stages.map((st, i) => (
                <div key={st.stage_id} className="flex flex-col gap-2 p-4 rounded-lg border bg-muted/5 relative group">
                  <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => update('stages', vs.stages!.filter(s => s.stage_id !== st.stage_id))}><Trash2 className="w-4 h-4" /></Button>
                  </div>
                  <div className="flex gap-2 items-center">
                    <Badge variant="outline" className="font-mono text-[10px]">{st.stage_id}</Badge>
                    <Input value={st.name} onChange={e => { const s = [...vs.stages!]; s[i].name = e.target.value; update('stages', s); }} className="font-semibold text-base border-transparent hover:border-border focus-visible:bg-background max-w-sm h-8" />
                  </div>
                  <Textarea value={st.description} onChange={e => { const s = [...vs.stages!]; s[i].description = e.target.value; update('stages', s); }} placeholder="Stage description..." className="min-h-[60px] text-sm border-transparent hover:border-border focus-visible:bg-background resize-none" />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Outcomes</CardTitle></CardHeader>
        <CardContent><StringListEditor items={vs.outcomes} onChange={v => update('outcomes', v)} placeholder="Expected output..." addLabel="Add Outcome" /></CardContent>
      </Card>

      {/* Derived Assets View */}
      <Card className="shadow-none border-cyan-500/30 border bg-background/50">
        <CardHeader>
          <CardTitle className="text-lg text-cyan-700 dark:text-cyan-400">Derived Assets</CardTitle>
          <p className="text-sm text-muted-foreground">Capabilities mapped to this Value Stream automatically sync here.</p>
        </CardHeader>
        <CardContent>
          {derivedCaps.length === 0 ? (
             <div className="text-sm text-muted-foreground italic">No capabilities derived from this stream yet.</div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {derivedCaps.map(c => (
                <div key={c.capability_id} className="flex items-center gap-2 border bg-background px-3 py-1.5 rounded-full shadow-sm">
                  <Badge variant="secondary" className="text-[10px] font-mono">{c.domain}</Badge>
                  <span className="text-sm font-medium">{c.name}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Cross-Reference Cards */}
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Cross-References</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Phase Reference</Label><MultiReferencePicker entityType="phases" values={vs.phase_ref_id} onChange={v => update('phase_ref_id', v)} addLabel="Add Phase Ref" /></div>
          <div className="space-y-2"><Label>User Group Refs</Label><MultiReferencePicker entityType="user_groups" values={vs.user_group_refs} onChange={v => update('user_group_refs', v)} addLabel="Add User Group" /></div>
          <div className="space-y-2"><Label>Capability Refs</Label><MultiReferencePicker entityType="capabilities_all" values={vs.capability_refs} onChange={v => update('capability_refs', v)} addLabel="Add Capability Ref" /></div>
          <div className="space-y-2"><Label>Workflow Refs</Label><MultiReferencePicker entityType="workflows" values={vs.workflow_refs} onChange={v => update('workflow_refs', v)} addLabel="Add Workflow Ref" /></div>
          <div className="space-y-2"><Label>Business Object Refs</Label><MultiReferencePicker entityType="business_objects" values={vs.business_object_refs || []} onChange={v => update('business_object_refs', v)} addLabel="Add BO Ref" /></div>
          <div className="space-y-2"><Label>Flow Item Refs</Label><MultiReferencePicker entityType="flow_items" values={vs.flow_item_refs} onChange={v => update('flow_item_refs', v)} addLabel="Add Flow Item Ref" /></div>
        </CardContent>
      </Card>
    </div>
  );
}


