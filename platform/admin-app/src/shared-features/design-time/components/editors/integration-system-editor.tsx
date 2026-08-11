import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button, Badge, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@appsimple/ui';
import { Server, Plus, Trash2 } from 'lucide-react';
import { generateId } from '../../utils/id-generator';
import { ID_PREFIXES } from '../../types/blueprint-v3';
import type { ComplexityLevel, SystemSpec } from '../../types/blueprint-v3';
import type { TreeNodeAddress } from '../blueprint-tree';
import { MultiReferencePicker } from './multi-reference-picker';

export function IntegrationSystemEditor({ id, node, onNavigate }: { id: string, node?: TreeNodeAddress, onNavigate: (node: TreeNodeAddress) => void }) {
  const store = useBlueprintStore();
  
  let parentIntg: any = null;
  let sys: any = null;
  for (const intg of store.blueprint?.requirements.integrations || []) {
    const s = intg.systems?.find((req: any) => req.function_id === id);
    if (s) { parentIntg = intg; sys = s; break; }
  }
  if (!parentIntg || !sys) return <p className="p-8 text-center text-red-500">Integration System not found.</p>;

  const updateField = (field: string, value: any) => {
    store.updateNestedChild('integrations', parentIntg.capability_id, { funcKey: 'systems' }, id, { [field]: value });
  };

  const updateAuth = (field: string, value: any) => {
    updateField('auth', { ...sys.auth, [field]: value });
  };

  const addSpec = () => {
    const epId = generateId(ID_PREFIXES.ENDPOINT);
    const newEndpoint: SystemSpec = { 
      detail_id: epId,
      phase_ref_id: '',
      type: 'Spec',
      name: 'New Spec', 
      complexity: 'Medium',
      effort: '',
      acceptance_criteria: [],
      action: 'GET', 
      url: '/api/v1/resource', 
      description: '', 
      input_flow_item_refs: [], 
      output_flow_item_refs: []
    };
    
    // update array instead of using addNestedChild which expects ids
    const specs = [...(sys.specs || []), newEndpoint];
    updateField('specs', specs);
  };

  const deleteSpec = (idx: number) => {
    const specs = [...(sys.specs || [])];
    specs.splice(idx, 1);
    updateField('specs', specs);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div className="flex justify-between items-start">
        <div>
          <Badge className="bg-purple-600 mb-2">Target System (FUNC)</Badge>
          <Input 
            value={sys.name} 
            onChange={e => updateField('name', e.target.value)} 
            className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-purple-600/50 focus-visible:ring-0 focus-visible:border-purple-600 px-0 shadow-none rounded-none w-full min-w-[300px]" 
          />
          <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{sys.function_id} — inside {parentIntg.name}</p>
        </div>
        <ConfirmDeleteDialog onConfirm={() => store.deleteNestedChild('integrations', parentIntg.capability_id, { funcKey: 'systems' }, id)}><Button variant="destructive" size="icon"  className="shrink-0 h-9 w-9"><Trash2 className="w-4 h-4" /></Button></ConfirmDeleteDialog>
      </div>
      <Separator />

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Server className="w-5 h-5 text-purple-600" /> System Definition</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Description</Label><Textarea value={sys.description} onChange={e => updateField('description', e.target.value)} className="min-h-[80px] resize-none" placeholder="Purpose of connecting to this system..." /></div>
          
          <div className="grid grid-cols-2 gap-6 pt-4 border-t">
            <div className="space-y-2">
              <Label>Complexity</Label>
              <Select value={sys.complexity} onValueChange={(val: ComplexityLevel) => updateField('complexity', val)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>{(['High','Medium','Low'] as ComplexityLevel[]).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Effort</Label><Input value={sys.effort} onChange={e => updateField('effort', e.target.value)} className="h-10 font-mono" placeholder="Fibonacci" /></div>
          </div>
          
          <div className="space-y-2 pt-2 border-t border-muted/30">
            <Label>Phase Reference</Label>
            <MultiReferencePicker entityType="phases" values={Array.isArray(sys.phase_ref_id) ? sys.phase_ref_id : [sys.phase_ref_id].filter(Boolean)} onChange={v => updateField('phase_ref_id', v)} addLabel="Add Phase Ref" className="max-w-md" />
          </div>
          
          <div className="space-y-2 pt-2 border-t border-muted/30">
            <Label>Affected Business Objects</Label>
            <MultiReferencePicker entityType="business_objects" values={sys.flow_item_refs} onChange={v => updateField('flow_item_refs', v)} addLabel="Add BO Ref" />
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2">Authentication Config</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Base URL</Label>
            <Input value={sys.auth?.base_url || ''} onChange={e => updateAuth('base_url', e.target.value)} placeholder="https://api.example.com" className="h-10 font-mono" />
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Auth Type</Label>
              <Select value={sys.auth?.type || 'Bearer'} onValueChange={(val: any) => updateAuth('type', val)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>{['Bearer','Basic','OAuth','API Key'].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Auth Header/Key Name</Label>
              <Input value={sys.auth?.key || ''} onChange={e => updateAuth('key', e.target.value)} placeholder="Authorization or x-api-key" className="h-10 font-mono" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">Specs</CardTitle>
          <Button variant="outline" size="sm" onClick={addSpec} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Spec</Button>
        </CardHeader>
        <CardContent>
          {(!sys.specs || sys.specs.length === 0) ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No specs configured.</p></div>
          ) : (
            <div className="space-y-2">
              {sys.specs.map((ep: SystemSpec, idx: number) => (
                <div 
                  key={idx} 
                  className="flex items-center justify-between p-3 rounded-lg border bg-muted/5 hover:bg-muted/10 transition-colors cursor-pointer group" 
                  onClick={() => onNavigate({ 
                    type: 'integration_endpoint', id: ep.detail_id,
                    breadcrumb: node?.breadcrumb ? [...node.breadcrumb, { label: sys.name, type: 'integration_system', id: sys.function_id }] : undefined
                  })}
                >
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className={`text-[10px] font-mono shrink-0 ${ep.action === 'GET' ? 'bg-blue-500/10 text-blue-600' : ep.action === 'POST' ? 'bg-emerald-500/10 text-emerald-600' : ep.action === 'DELETE' ? 'bg-red-500/10 text-red-600' : 'bg-amber-500/10 text-amber-600'}`}>{ep.action}</Badge>
                    <span className="font-medium text-sm">{ep.name}</span>
                    <span className="text-xs text-muted-foreground font-mono">{ep.url}</span>
                  </div>
                  <div className="flex items-center gap-2">
                     <ConfirmDeleteDialog onConfirm={() => deleteSpec(idx)}><Button variant="ghost" size="icon" className="h-6 w-6 shrink-0 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}><Trash2 className="w-3.5 h-3.5" /></Button></ConfirmDeleteDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
