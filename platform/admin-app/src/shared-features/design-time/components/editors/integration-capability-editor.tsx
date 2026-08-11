import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button, Badge, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@appsimple/ui';
import { Plug, Plus, ChevronRight, Trash2 } from 'lucide-react';
import { generateId } from '../../utils/id-generator';
import { ID_PREFIXES } from '../../types/blueprint-v3';
import type { ComplexityLevel, IntegrationSystem } from '../../types/blueprint-v3';
import type { TreeNodeAddress } from '../blueprint-tree';
import { MultiReferencePicker } from './multi-reference-picker';

export function IntegrationCapabilityEditor({ id, node, onNavigate }: { id: string, node?: TreeNodeAddress, onNavigate: (node: TreeNodeAddress) => void }) {
  const store = useBlueprintStore();
  const intg = store.blueprint?.requirements.integrations.find(i => i.capability_id === id);
  if (!intg) return <p className="p-8 text-center text-red-500">Integration Capability not found.</p>;

  const update = (field: string, value: any) => store.updateIntegrationCapability(id, { [field]: value });

  const addSystem = () => {
    const sysId = generateId(ID_PREFIXES.FUNCTION);
    const newSystem: IntegrationSystem = { function_id: sysId, phase_ref_id: [], type: 'System', name: 'New External System', description: '', complexity: 'Medium', effort: '', auth: { base_url: '', key: '', type: 'Bearer' }, specs: [] };
    store.addNestedChild('integrations', id, { funcKey: 'systems' }, newSystem);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div className="flex justify-between items-start">
        <div>
          <Badge className="bg-purple-500 mb-2">Integration Interface (CAP)</Badge>
          <Input 
            value={intg.name} 
            onChange={e => update('name', e.target.value)} 
            className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-purple-500/50 focus-visible:ring-0 focus-visible:border-purple-500 px-0 shadow-none rounded-none w-full min-w-[300px]" 
          />
          <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{intg.capability_id}</p>
        </div>
        <ConfirmDeleteDialog onConfirm={() => store.deleteIntegrationCapability(id)}><Button variant="destructive" size="icon"  className="shrink-0 h-9 w-9"><Trash2 className="w-4 h-4" /></Button></ConfirmDeleteDialog>
      </div>
      <Separator />

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Plug className="w-5 h-5 text-purple-500" /> Interface Definition</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Description</Label><Textarea value={intg.description} onChange={e => update('description', e.target.value)} className="min-h-[80px] resize-none" placeholder="What core systems is this connecting..." /></div>
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Complexity</Label>
              <Select value={intg.complexity} onValueChange={(val: ComplexityLevel) => update('complexity', val)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>{(['High','Medium','Low'] as ComplexityLevel[]).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2 max-w-[120px]"><Label>Effort</Label><Input value={intg.effort} onChange={e => update('effort', e.target.value)} className="h-10 font-mono" placeholder="Fibonacci" /></div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">Target Systems (FUNC)</CardTitle>
          <Button variant="outline" size="sm" onClick={addSystem} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add System</Button>
        </CardHeader>
        <CardContent>
          {intg.systems.length === 0 ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No external systems defined.</p></div>
          ) : (
            <div className="space-y-2">
              {intg.systems.map((sys: any) => (
                <div 
                  key={sys.function_id} 
                  className="flex items-center justify-between p-3 rounded-lg border bg-muted/5 hover:bg-muted/10 transition-colors cursor-pointer group" 
                  onClick={() => onNavigate({ 
                    type: 'integration_system', id: sys.function_id,
                    breadcrumb: node?.breadcrumb ? [...node.breadcrumb, { label: intg.name, type: 'integration_capability', id: intg.capability_id }] : undefined
                  })}
                >
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-[10px] font-mono shrink-0 bg-background">{sys.function_id}</Badge>
                    <span className="font-medium text-sm">{sys.name}</span>
                    <span className="text-xs text-muted-foreground">{sys.specs?.length || 0} specs</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Cross-References</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Value Stream Refs</Label><MultiReferencePicker entityType="value_streams" values={intg.value_stream_ref_ids} onChange={v => update('value_stream_ref_ids', v)} addLabel="Add VS Ref" /></div>
          <div className="space-y-2"><Label>Business Object Refs</Label><MultiReferencePicker entityType="business_objects" values={intg.flow_item_refs} onChange={v => update('flow_item_refs', v)} addLabel="Add BO Ref" /></div>
          <div className="space-y-2"><Label>Flow Item Refs</Label><MultiReferencePicker entityType="flow_items" values={intg.flow_item_refs} onChange={v => update('flow_item_refs', v)} addLabel="Add FI Ref" /></div>
        </CardContent>
      </Card>
    </div>
  );
}
