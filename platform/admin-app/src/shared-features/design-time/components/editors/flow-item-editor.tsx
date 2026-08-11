import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@appsimple/ui';
import { Badge } from '@appsimple/ui';
import { Trash2, Activity, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ReferencePicker } from './reference-picker';
import { MultiReferencePicker } from './multi-reference-picker';
import { StringListEditor } from './string-list-editor';
import type { FlowItemType, FlowSourceType } from '../../types/blueprint-v3';

export function FlowItemEditor({ id }: { id: string }) {
  const store = useBlueprintStore();
  const fi = store.blueprint?.flow_items.find(v => v.flow_item_id === id);
  if (!fi) return <p className="p-8 text-center text-red-500">Flow Item not found.</p>;

  const update = (field: string, value: any) => store.updateFlowItem(id, { [field]: value });

  const flowItemTypes: FlowItemType[] = ['Input Package', 'Review Package', 'Output Package', 'Decision Package', 'Generated Artifact'];
  const sourceTypes: FlowSourceType[] = ['User', 'Workflow', 'System', 'Agent', 'Foundation'];

  // Map SourceType string to picker EntityRefType name
  const sourceTypeToRefType = (t: FlowSourceType) => {
    switch (t) {
      case 'User': return 'user_groups';
      case 'Workflow': return 'workflows';
      case 'System': return 'integrations';
      case 'Agent': return 'agents';
      case 'Foundation': return 'foundations';
      default: return null;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div className="flex justify-between items-start">
        <div>
          <Badge className="bg-orange-500 mb-2">Flow Item</Badge>
          <Input 
            value={fi.name} 
            onChange={e => update('name', e.target.value)} 
            className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-orange-500/50 focus-visible:ring-0 focus-visible:border-orange-500 px-0 shadow-none rounded-none w-full min-w-[300px]" 
          />
          <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{fi.flow_item_id}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs text-orange-500 border-orange-500/30 hover:bg-orange-500/10" asChild>
            <Link to="/admin/design-time/flow-modeler"><ExternalLink className="w-3.5 h-3.5" /> View in Flow Canvas</Link>
          </Button>
          <ConfirmDeleteDialog onConfirm={() => store.deleteFlowItem(id)}><Button variant="destructive" size="icon"  className="shrink-0 h-9 w-9"><Trash2 className="w-4 h-4" /></Button></ConfirmDeleteDialog>
        </div>
      </div>
      <Separator />

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Activity className="w-5 h-5 text-orange-500" /> Flow Definition</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Description</Label><Textarea value={fi.description} onChange={e => update('description', e.target.value)} className="min-h-[80px] resize-none" placeholder="Information/work package that moves through the process..." /></div>
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Flow Item Type</Label>
              <Select value={fi.flow_item_type} onValueChange={(val: FlowItemType) => update('flow_item_type', val)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>{flowItemTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Lifecycle Role</Label><Input value={fi.lifecycle_role} onChange={e => update('lifecycle_role', e.target.value)} className="h-10" placeholder="What role in the process..." /></div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Source & Destination</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Source Type</Label>
              <Select value={fi.source_type} onValueChange={(val: FlowSourceType) => update('source_type', val)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>{sourceTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Source Ref</Label><ReferencePicker entityType={sourceTypeToRefType(fi.source_type)} value={fi.source_ref} onChange={v => update('source_ref', v)} className="h-10" /></div>
          </div>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Destination Type</Label>
              <Select value={fi.destination_type} onValueChange={(val: FlowSourceType) => update('destination_type', val)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>{sourceTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Destination Ref</Label><ReferencePicker entityType={sourceTypeToRefType(fi.destination_type)} value={fi.destination_ref} onChange={v => update('destination_ref', v)} className="h-10" /></div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Schema Summary</CardTitle></CardHeader>
        <CardContent><StringListEditor items={fi.schema_summary} onChange={v => update('schema_summary', v)} placeholder="field_name" addLabel="Add Field" /></CardContent>
      </Card>

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Cross-References</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-6">
          <div className="space-y-2"><Label>State Model Ref</Label><ReferencePicker entityType="state_models" value={fi.state_model_ref} onChange={v => update('state_model_ref', v)} placeholder="Select State Model..." /></div>
          <div className="space-y-2"><Label>Business Object Refs</Label><MultiReferencePicker entityType="business_objects" values={fi.business_object_refs} onChange={v => update('business_object_refs', v)} addLabel="Add BO Ref" /></div>
        </CardContent>
      </Card>
    </div>
  );
}
