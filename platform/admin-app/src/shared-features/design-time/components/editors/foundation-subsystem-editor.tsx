import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button, Badge, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@appsimple/ui';
import { Blocks, Plus, ChevronRight, Trash2 } from 'lucide-react';
import { generateId } from '../../utils/id-generator';
import { ID_PREFIXES } from '../../types/blueprint-v3';
import type { ComplexityLevel, Configuration } from '../../types/blueprint-v3';
import type { TreeNodeAddress } from '../blueprint-tree';
import { MultiReferencePicker } from './multi-reference-picker';
import { StringListEditor } from './string-list-editor';

export function FoundationSubsystemEditor({ id, node, onNavigate }: { id: string, node?: TreeNodeAddress, onNavigate: (node: TreeNodeAddress) => void }) {
  const store = useBlueprintStore();
  
  let parentFound: any = null;
  let sys: any = null;
  for (const f of store.blueprint?.requirements.foundations || []) {
    const s = f.subsystems?.find((req: any) => req.function_id === id);
    if (s) { parentFound = f; sys = s; break; }
  }
  if (!parentFound || !sys) return <p className="p-8 text-center text-red-500">Foundation Subsystem not found.</p>;

  const updateField = (field: string, value: any) => {
    store.updateNestedChild('foundations', parentFound.capability_id, { funcKey: 'subsystems' }, id, { [field]: value });
  };

  const addConfiguration = () => {
    const stepId = generateId(ID_PREFIXES.DETAIL);
    const newStep: Configuration = { detail_id: stepId, phase_ref_id: '', type: 'Configuration', name: 'New Config Step', description: 'Describe setup...', complexity: 'Medium', effort: '', owner: '', acceptance_criteria: [], step_name: 'Config Initialization', system: '', settings: {} };
    store.addNestedChild('foundations', parentFound.capability_id, { funcKey: 'subsystems', funcId: id, detKey: 'configuration_steps' }, newStep);
  };

  // Convert array of {name} to array of strings for the editor
  const assetNames = (sys.assets || []).map((a: any) => typeof a === 'string' ? a : a.name);
  const updateAssets = (newNames: string[]) => {
    updateField('assets', newNames.map(name => ({ name })));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div className="flex justify-between items-start">
        <div>
          <Badge className="bg-slate-600 mb-2">Foundation Subsystem (FUNC)</Badge>
          <Input 
            value={sys.name} 
            onChange={e => updateField('name', e.target.value)} 
            className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-slate-600/50 focus-visible:ring-0 focus-visible:border-slate-600 px-0 shadow-none rounded-none w-full min-w-[300px]" 
          />
          <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{sys.function_id} — inside {parentFound.name}</p>
        </div>
        <ConfirmDeleteDialog onConfirm={() => store.deleteNestedChild('foundations', parentFound.capability_id, { funcKey: 'subsystems' }, id)}><Button variant="destructive" size="icon"  className="shrink-0 h-9 w-9"><Trash2 className="w-4 h-4" /></Button></ConfirmDeleteDialog>
      </div>
      <Separator />

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Blocks className="w-5 h-5 text-slate-600" /> Subsystem Definition</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Description</Label><Textarea value={sys.description} onChange={e => updateField('description', e.target.value)} className="min-h-[80px] resize-none" placeholder="Purpose of this foundational component..." /></div>
          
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
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-8">
          <Card className="shadow-none border-muted/50 border bg-background">
            <CardHeader><CardTitle className="text-lg">Physical/Cloud Assets</CardTitle></CardHeader>
            <CardContent><StringListEditor items={assetNames} onChange={updateAssets} placeholder="Resource name (e.g. EC2 instance)..." addLabel="Add Asset" /></CardContent>
          </Card>
      </div>

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">⚙️ Configuration Steps (DET)</CardTitle>
          <Button variant="outline" size="sm" onClick={addConfiguration} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Step</Button>
        </CardHeader>
        <CardContent>
          {(sys.configuration_steps?.length || 0) === 0 ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No configuration steps defined.</p></div>
          ) : (
            <div className="space-y-2">
              {sys.configuration_steps?.map((step: Configuration) => (
                <div 
                  key={step.detail_id} 
                  className="flex items-center justify-between p-3 rounded-lg border bg-muted/5 hover:bg-muted/10 transition-colors cursor-pointer group" 
                  onClick={() => onNavigate({ 
                    type: 'foundation_config_step', id: step.detail_id,
                    breadcrumb: node?.breadcrumb ? [...node.breadcrumb, { label: sys.name, type: 'foundation_subsystem', id: sys.function_id }] : undefined
                  })}
                >
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-[10px] font-mono shrink-0 bg-background">{step.detail_id}</Badge>
                    <span className="font-medium text-sm">{step.name}</span>
                    <span className="text-xs text-muted-foreground">{step.system || 'No System'}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  );
}
