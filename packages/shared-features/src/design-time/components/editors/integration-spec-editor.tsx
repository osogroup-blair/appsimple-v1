import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button, Badge, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@appsimple/ui';
import { Code, Network, Plus, Trash2 } from 'lucide-react';
import { generateId } from '../../utils/id-generator';
import { ID_PREFIXES } from '../../types/blueprint-v3';
import type { AcceptanceCriteria, ComplexityLevel, TestType, ValidationMethod, TestStatus } from '../../types/blueprint-v3';
import type { TreeNodeAddress } from '../blueprint-tree';
import { ReferencePicker } from './reference-picker';
import { MultiReferencePicker } from './multi-reference-picker';
import { KeyValueListEditor } from './key-value-list-editor';

export function IntegrationSpecEditor({ id }: { id: string, node?: TreeNodeAddress }) {
  const store = useBlueprintStore();
  
  let parentIntg: any = null;
  let parentSys: any = null;
  let spec: any = null;
  let specIdx = -1;

  for (const intg of store.blueprint?.requirements.integrations || []) {
    for (const sys of intg.systems || []) {
      const idx = sys.specs?.findIndex((e: any) => e.detail_id === id || e.name === id);
      if (idx !== undefined && idx > -1) {
        parentIntg = intg;
        parentSys = sys;
        spec = sys.specs[idx];
        specIdx = idx;
        break;
      }
    }
    if (spec) break;
  }
  
  if (!spec) return <p className="p-8 text-center text-red-500">Integration Spec not found.</p>;

  const updateField = (field: string, value: any) => {
    const specs = [...(parentSys.specs || [])];
    specs[specIdx] = { ...spec, [field]: value };
    store.updateNestedChild('integrations', parentIntg.capability_id, { funcKey: 'systems' }, parentSys.function_id, { specs });
  };

  const addAC = () => {
    const acId = generateId(ID_PREFIXES.ACCEPTANCE_CRITERIA);
    const newAC: AcceptanceCriteria = { ac_id: acId, given: '', when: '', then: '', test_type: 'Integration', validation_method: 'Automation', owner: 'Platform', status: 'Not Tested' };
    const specs = [...(parentSys.specs || [])];
    specs[specIdx] = { ...spec, acceptance_criteria: [...(spec.acceptance_criteria || []), newAC] };
    store.updateNestedChild('integrations', parentIntg.capability_id, { funcKey: 'systems' }, parentSys.function_id, { specs });
  };

  const updateAC = (acId: string, updates: Partial<AcceptanceCriteria>) => {
    const specs = [...(parentSys.specs || [])];
    specs[specIdx] = {
      ...spec,
      acceptance_criteria: spec.acceptance_criteria.map((ac: any) => ac.ac_id === acId ? { ...ac, ...updates } : ac)
    };
    store.updateNestedChild('integrations', parentIntg.capability_id, { funcKey: 'systems' }, parentSys.function_id, { specs });
  };

  const deleteAC = (acId: string) => {
    const specs = [...(parentSys.specs || [])];
    specs[specIdx] = {
      ...spec,
      acceptance_criteria: spec.acceptance_criteria.filter((ac: any) => ac.ac_id !== acId)
    };
    store.updateNestedChild('integrations', parentIntg.capability_id, { funcKey: 'systems' }, parentSys.function_id, { specs });
  };

  const deleteSelf = () => {
    const specs = [...(parentSys.specs || [])];
    specs.splice(specIdx, 1);
    store.updateNestedChild('integrations', parentIntg.capability_id, { funcKey: 'systems' }, parentSys.function_id, { specs });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div className="flex justify-between items-start">
        <div>
          <Badge className="bg-purple-800 mb-2">System Spec (DET)</Badge>
          <Input 
            value={spec.name} 
            onChange={e => updateField('name', e.target.value)} 
            className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-purple-800/50 focus-visible:ring-0 focus-visible:border-purple-800 px-0 shadow-none rounded-none w-full min-w-[300px]" 
          />
          <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{spec.detail_id} — mapped on {parentSys.name}</p>
        </div>
      </div>
      <Separator />

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Network className="w-5 h-5 text-purple-800" /> HTTP Target Configuration</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Description</Label><Textarea value={spec.description} onChange={e => updateField('description', e.target.value)} className="min-h-[60px] resize-none" placeholder="What does this spec do..." /></div>
          
          <div className="grid grid-cols-[120px_1fr] gap-4">
            <div className="space-y-2">
              <Label>Method</Label>
              <Select value={spec.action} onValueChange={(val: any) => updateField('action', val)}>
                <SelectTrigger className="h-10 font-bold"><SelectValue /></SelectTrigger>
                <SelectContent>{['GET','POST','PUT','PATCH','DELETE','OPTIONS'].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
               <Label>Relative URL Route</Label>
               <Input value={spec.url} onChange={e => updateField('url', e.target.value)} className="h-10 font-mono" placeholder="/api/v1/resource/:id" />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-6 pt-4 border-t">
            <div className="space-y-2">
              <Label>Input Flow Items (Request)</Label>
              <MultiReferencePicker entityType="flow_items" values={spec.input_flow_item_refs} onChange={v => updateField('input_flow_item_refs', v)} addLabel="Add Request Schema" />
            </div>
            <div className="space-y-2">
              <Label>Output Flow Items (Response)</Label>
              <MultiReferencePicker entityType="flow_items" values={spec.output_flow_item_refs} onChange={v => updateField('output_flow_item_refs', v)} addLabel="Add Response Schema" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Code className="w-5 h-5 text-purple-800" /> Data Specification Details</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Complexity</Label>
              <Select value={spec.complexity} onValueChange={(val: ComplexityLevel) => updateField('complexity', val)}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>{(['High','Medium','Low'] as ComplexityLevel[]).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Effort</Label><Input value={spec.effort} onChange={e => updateField('effort', e.target.value)} className="h-9 font-mono" placeholder="Fibonacci" /></div>
            <div className="space-y-2">
              <Label>Phase Reference</Label>
              <ReferencePicker entityType="phases" value={Array.isArray(spec.phase_ref_id) ? spec.phase_ref_id[0] || '' : spec.phase_ref_id} onChange={v => updateField('phase_ref_id', v)} placeholder="Select Phase..." className="max-w-md h-9" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 pt-2 border-t border-muted/30">
             <div className="space-y-2">
               <Label>Expected Response (Success)</Label>
               <Textarea value={spec.expected_response} onChange={e => updateField('expected_response', e.target.value)} className="min-h-[80px] font-mono text-xs" placeholder="e.g. { \n  status: 'ok', \n  data: [] \n}" />
             </div>
             <div className="space-y-2">
               <Label>Error Handling</Label>
               <Textarea value={spec.error_handling} onChange={e => updateField('error_handling', e.target.value)} className="min-h-[80px] font-mono text-xs" placeholder="Retries, fallback modes..." />
             </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-muted/30">
            <Label>Data Field Mappings</Label>
            <KeyValueListEditor 
              value={spec.field_mappings || {}} 
              onChange={v => updateField('field_mappings', v)} 
              keyPlaceholder="Source field path..." 
              valuePlaceholder="Destination field mapping..." 
              addLabel="Add Field Map" 
            />
          </div>
        </CardContent>
      </Card>

      {/* Acceptance Criteria */}
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">✅ API Acceptance Criteria (AC)</CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={addAC} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Criteria</Button>
            <ConfirmDeleteDialog onConfirm={deleteSelf}><Button variant="destructive" size="sm" className="h-8 gap-1"><Trash2 className="w-3.5 h-3.5" /> Delete Spec</Button></ConfirmDeleteDialog>
          </div>
        </CardHeader>
        <CardContent>
          {(spec.acceptance_criteria?.length || 0) === 0 ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No integration test criteria.</p></div>
          ) : (
            <div className="space-y-4">
              {spec.acceptance_criteria?.map((ac: AcceptanceCriteria) => (
                <div key={ac.ac_id} className="p-4 rounded-lg border bg-muted/5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-[10px] font-mono bg-background">{ac.ac_id}</Badge>
                      <Badge variant={ac.status === 'Pass' ? 'default' : 'outline'} className={`text-[10px] ${ac.status === 'Pass' ? 'bg-emerald-500' : ac.status === 'Fail' ? 'bg-red-500 text-white' : ''}`}>{ac.status}</Badge>
                    </div>
                    <ConfirmDeleteDialog onConfirm={() => deleteAC(ac.ac_id)}><Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-red-500 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></Button></ConfirmDeleteDialog>
                  </div>
                  <div className="space-y-2">
                    <div className="flex gap-2 items-center"><span className="text-xs font-bold uppercase text-emerald-600 w-12 shrink-0">Given</span><Input value={ac.given} onChange={e => updateAC(ac.ac_id, { given: e.target.value })} className="h-8 text-sm shadow-none" placeholder="Request shape..." /></div>
                    <div className="flex gap-2 items-center"><span className="text-xs font-bold uppercase text-blue-600 w-12 shrink-0">When</span><Input value={ac.when} onChange={e => updateAC(ac.ac_id, { when: e.target.value })} className="h-8 text-sm shadow-none" placeholder="Network call..." /></div>
                    <div className="flex gap-2 items-center"><span className="text-xs font-bold uppercase text-orange-600 w-12 shrink-0">Then</span><Input value={ac.then} onChange={e => updateAC(ac.ac_id, { then: e.target.value })} className="h-8 text-sm shadow-none" placeholder="Expected transformation..." /></div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <Label className="text-[10px]">Test Type</Label>
                      <Select value={ac.test_type} onValueChange={(val: TestType) => updateAC(ac.ac_id, { test_type: val })}>
                        <SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger>
                        <SelectContent>{(['Unit','Integration','E2E','UAT','Performance','Security'] as TestType[]).map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px]">Validation</Label>
                      <Select value={ac.validation_method} onValueChange={(val: ValidationMethod) => updateAC(ac.ac_id, { validation_method: val })}>
                        <SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger>
                        <SelectContent>{(['Manual','Automation','Both'] as ValidationMethod[]).map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px]">Status</Label>
                      <Select value={ac.status} onValueChange={(val: TestStatus) => updateAC(ac.ac_id, { status: val })}>
                        <SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger>
                        <SelectContent>{(['Not Tested','Pass','Fail','Blocked'] as TestStatus[]).map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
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
