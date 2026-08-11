import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button } from '@appsimple/ui';
import { Badge } from '@appsimple/ui';
import { Trash2, Cpu } from 'lucide-react';
import { StringListEditor } from './string-list-editor';
import { MultiReferencePicker } from './multi-reference-picker';

export function PhaseEditor({ id }: { id: string }) {
  const store = useBlueprintStore();
  const ph = store.blueprint?.phases.find(v => v.phase_id === id);
  if (!ph) return <p className="p-8 text-center text-red-500">Phase not found.</p>;

  const update = (field: string, value: any) => store.updatePhase(id, { [field]: value });

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div className="flex justify-between items-start">
        <div>
          <Badge className="bg-emerald-500 mb-2">Delivery Phase</Badge>
          <Input 
            value={ph.name} 
            onChange={e => update('name', e.target.value)} 
            className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-emerald-500/50 focus-visible:ring-0 focus-visible:border-emerald-500 px-0 shadow-none rounded-none w-full min-w-[300px]" 
          />
          <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{ph.phase_id}</p>
        </div>
        <ConfirmDeleteDialog onConfirm={() => store.deletePhase(id)}><Button variant="destructive" size="icon"  className="shrink-0 h-9 w-9"><Trash2 className="w-4 h-4" /></Button></ConfirmDeleteDialog>
      </div>
      <Separator />
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Cpu className="w-5 h-5 text-emerald-500" /> Phase Definition</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Summary</Label><Textarea value={ph.summary} onChange={e => update('summary', e.target.value)} className="min-h-[80px] resize-none" placeholder="Phase scope and goals..." /></div>
        </CardContent>
      </Card>
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Goals</CardTitle></CardHeader>
        <CardContent><StringListEditor items={ph.goals} onChange={v => update('goals', v)} placeholder="High-level goal..." addLabel="Add Goal" /></CardContent>
      </Card>
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Objectives</CardTitle></CardHeader>
        <CardContent><StringListEditor items={ph.objectives} onChange={v => update('objectives', v)} placeholder="Specific objective..." addLabel="Add Objective" /></CardContent>
      </Card>
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Cross-References</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Demo Refs</Label><MultiReferencePicker entityType="demos" values={ph.demo_refs} onChange={v => update('demo_refs', v)} addLabel="Add Demo Ref" /></div>
          <div className="space-y-2"><Label>Capability Refs</Label><MultiReferencePicker entityType="capabilities_all" values={ph.capability_refs} onChange={v => update('capability_refs', v)} addLabel="Add CAP Ref" /></div>
          <div className="space-y-2"><Label>Business Object Refs</Label><MultiReferencePicker entityType="business_objects" values={ph.flow_item_refs} onChange={v => update('flow_item_refs', v)} addLabel="Add BO Ref" /></div>
          <div className="space-y-2"><Label>Flow Item Refs</Label><MultiReferencePicker entityType="flow_items" values={ph.flow_item_refs} onChange={v => update('flow_item_refs', v)} addLabel="Add FI Ref" /></div>
          <div className="space-y-2"><Label>Dependency Refs</Label><MultiReferencePicker entityType="capabilities_all" values={ph.dependency_refs} onChange={v => update('dependency_refs', v)} addLabel="Add Dependency" /></div>
        </CardContent>
      </Card>
    </div>
  );
}
