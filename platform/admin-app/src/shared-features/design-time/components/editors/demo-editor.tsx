import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button } from '@appsimple/ui';
import { Badge } from '@appsimple/ui';
import { Trash2, Presentation } from 'lucide-react';
import { StringListEditor } from './string-list-editor';
import { MultiReferencePicker } from './multi-reference-picker';

export function DemoEditor({ id }: { id: string }) {
  const store = useBlueprintStore();
  const demo = store.blueprint?.demos.find(d => d.demo_id === id);
  if (!demo) return <p className="p-8 text-center text-red-500">Demo not found.</p>;

  const update = (field: string, value: any) => store.updateDemo(id, { [field]: value });

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div className="flex justify-between items-start">
        <div>
          <Badge className="bg-purple-500 mb-2">Demo</Badge>
          <Input 
            value={demo.name} 
            onChange={e => update('name', e.target.value)} 
            className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-purple-500/50 focus-visible:ring-0 focus-visible:border-purple-500 px-0 shadow-none rounded-none w-full min-w-[300px]" 
          />
          <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{demo.demo_id}</p>
        </div>
        <ConfirmDeleteDialog onConfirm={() => store.deleteDemo(id)}><Button variant="destructive" size="icon"  className="shrink-0 h-9 w-9"><Trash2 className="w-4 h-4" /></Button></ConfirmDeleteDialog>
      </div>
      <Separator />
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Presentation className="w-5 h-5 text-purple-500" /> Demo Overview</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Summary</Label><Textarea value={demo.summary} onChange={e => update('summary', e.target.value)} className="min-h-[80px] resize-none" placeholder="1-2 sentence summary of what this demo showcases..." /></div>
        </CardContent>
      </Card>
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">User Journey</CardTitle></CardHeader>
        <CardContent><StringListEditor items={demo.user_journey} onChange={v => update('user_journey', v)} placeholder="Step..." addLabel="Add Journey Step" /></CardContent>
      </Card>
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Goals</CardTitle></CardHeader>
        <CardContent><StringListEditor items={demo.goals} onChange={v => update('goals', v)} placeholder="Goal..." addLabel="Add Goal" /></CardContent>
      </Card>
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Objectives</CardTitle></CardHeader>
        <CardContent><StringListEditor items={demo.objectives} onChange={v => update('objectives', v)} placeholder="Objective..." addLabel="Add Objective" /></CardContent>
      </Card>
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Cross-References</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Value Stream Refs</Label><MultiReferencePicker entityType="value_streams" values={demo.value_stream_refs} onChange={v => update('value_stream_refs', v)} addLabel="Add VS Ref" /></div>
          <div className="space-y-2"><Label>Business Object Refs</Label><MultiReferencePicker entityType="business_objects" values={demo.flow_item_refs} onChange={v => update('flow_item_refs', v)} addLabel="Add BO Ref" /></div>
          <div className="space-y-2"><Label>Flow Item Refs</Label><MultiReferencePicker entityType="flow_items" values={demo.flow_item_refs} onChange={v => update('flow_item_refs', v)} addLabel="Add FI Ref" /></div>
          <div className="space-y-2"><Label>State Transition Refs</Label><MultiReferencePicker entityType="state_transitions" values={demo.state_transition_refs} onChange={v => update('state_transition_refs', v)} addLabel="Add TR Ref" /></div>
        </CardContent>
      </Card>
    </div>
  );
}
