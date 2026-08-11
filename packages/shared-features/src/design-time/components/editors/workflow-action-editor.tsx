import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button, Badge, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@appsimple/ui';
import { Settings, Plus, Trash2 } from 'lucide-react';
import { generateId } from '../../utils/id-generator';
import { ID_PREFIXES } from '../../types/blueprint-v3';
import type { AcceptanceCriteria, ComplexityLevel, TestType, ValidationMethod, TestStatus } from '../../types/blueprint-v3';
import { ReferencePicker } from './reference-picker';
import { StringListEditor } from './string-list-editor';

export function WorkflowActionEditor({ id }: { id: string }) {
  const store = useBlueprintStore();
  
  let parentWf: any = null;
  let parentStep: any = null;
  let action: any = null;
  for (const wf of store.blueprint?.requirements.workflows || []) {
    for (const step of wf.steps || []) {
      const a = step.actions?.find((req: any) => req.detail_id === id);
      if (a) { parentWf = wf; parentStep = step; action = a; break; }
    }
    if (action) break;
  }
  if (!action) return <p className="p-8 text-center text-red-500">Workflow Action not found.</p>;

  const updateField = (field: string, value: any) => {
    store.updateNestedChild('workflows', parentWf.capability_id, { funcKey: 'steps', funcId: parentStep.function_id, detKey: 'actions' }, id, { [field]: value });
  };

  const addAC = () => {
    const acId = generateId(ID_PREFIXES.ACCEPTANCE_CRITERIA);
    const newAC: AcceptanceCriteria = { ac_id: acId, given: '', when: '', then: '', test_type: 'Integration', validation_method: 'Automation', owner: 'Platform', status: 'Not Tested' };
    store.addNestedChild('workflows', parentWf.capability_id, { funcKey: 'steps', funcId: parentStep.function_id, detKey: 'actions', detId: id, acKey: 'acceptance_criteria' }, newAC);
  };

  const updateAC = (acId: string, updates: Partial<AcceptanceCriteria>) => {
    store.updateNestedChild('workflows', parentWf.capability_id, { funcKey: 'steps', funcId: parentStep.function_id, detKey: 'actions', detId: id, acKey: 'acceptance_criteria' }, acId, updates);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div>
        <Badge className="bg-amber-600 mb-2">Workflow Action (DET)</Badge>
        <Input 
          value={action.name} 
          onChange={e => updateField('name', e.target.value)} 
          className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-amber-600/50 focus-visible:ring-0 focus-visible:border-amber-600 px-0 shadow-none rounded-none w-full min-w-[300px]" 
        />
        <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{action.detail_id} — assigned to {parentStep.name}</p>
      </div>
      <Separator />

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Settings className="w-5 h-5 text-amber-600" /> Action Configuration</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Description</Label><Textarea value={action.description} onChange={e => updateField('description', e.target.value)} className="min-h-[80px] resize-none" placeholder="Data transformation or computation logic..." /></div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Owner</Label>
              <Input value={action.owner} onChange={e => updateField('owner', e.target.value)} className="h-9" placeholder="e.g. Core Services" />
            </div>
            <div className="space-y-2">
              <Label>Complexity</Label>
              <Select value={action.complexity} onValueChange={(val: ComplexityLevel) => updateField('complexity', val)}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>{(['High','Medium','Low'] as ComplexityLevel[]).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Effort</Label><Input value={action.effort} onChange={e => updateField('effort', e.target.value)} className="h-9 font-mono" placeholder="Fibonacci" /></div>
          </div>
          <div className="space-y-2 pt-2 border-t border-muted/30">
            <Label>Phase Reference</Label>
            <ReferencePicker entityType="phases" value={Array.isArray(action.phase_ref_id) ? action.phase_ref_id[0] || '' : action.phase_ref_id} onChange={v => updateField('phase_ref_id', v)} placeholder="Select Phase..." className="max-w-md" />
          </div>
          <div className="space-y-2 pt-2 border-t border-muted/30">
            <Label>State Transition Reference</Label>
            <ReferencePicker entityType="state_transitions" value={action.state_transition_ref} onChange={v => updateField('state_transition_ref', v)} placeholder="Trigger state transition..." className="max-w-md" />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-8">
          <Card className="shadow-none border-muted/50 border bg-background">
            <CardHeader><CardTitle className="text-lg">Action Inputs</CardTitle></CardHeader>
            <CardContent><StringListEditor items={action.inputs || []} onChange={v => updateField('inputs', v)} placeholder="Argument..." addLabel="Add Input" /></CardContent>
          </Card>
          <Card className="shadow-none border-muted/50 border bg-background">
            <CardHeader><CardTitle className="text-lg">Action Outputs</CardTitle></CardHeader>
            <CardContent><StringListEditor items={action.outputs || []} onChange={v => updateField('outputs', v)} placeholder="Return value..." addLabel="Add Output" /></CardContent>
          </Card>
      </div>

      {/* Acceptance Criteria */}
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">✅ Action Acceptance Criteria (AC)</CardTitle>
          <Button variant="outline" size="sm" onClick={addAC} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Criteria</Button>
        </CardHeader>
        <CardContent>
          {(action.acceptance_criteria?.length || 0) === 0 ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No unit test criteria defined.</p></div>
          ) : (
            <div className="space-y-4">
              {action.acceptance_criteria?.map((ac: AcceptanceCriteria) => (
                <div key={ac.ac_id} className="p-4 rounded-lg border bg-muted/5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-[10px] font-mono bg-background">{ac.ac_id}</Badge>
                      <Badge variant={ac.status === 'Pass' ? 'default' : 'outline'} className={`text-[10px] ${ac.status === 'Pass' ? 'bg-emerald-500' : ac.status === 'Fail' ? 'bg-red-500 text-white' : ''}`}>{ac.status}</Badge>
                    </div>
                    <ConfirmDeleteDialog onConfirm={() => store.deleteNestedChild('workflows', parentWf.capability_id, { funcKey: 'steps', funcId: parentStep.function_id, detKey: 'actions', detId: id, acKey: 'acceptance_criteria' }, ac.ac_id)}><Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-red-500 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></Button></ConfirmDeleteDialog>
                  </div>
                  <div className="space-y-2">
                    <div className="flex gap-2 items-center"><span className="text-xs font-bold uppercase text-emerald-600 w-12 shrink-0">Given</span><Input value={ac.given} onChange={e => updateAC(ac.ac_id, { given: e.target.value })} className="h-8 text-sm shadow-none" placeholder="Payload state..." /></div>
                    <div className="flex gap-2 items-center"><span className="text-xs font-bold uppercase text-blue-600 w-12 shrink-0">When</span><Input value={ac.when} onChange={e => updateAC(ac.ac_id, { when: e.target.value })} className="h-8 text-sm shadow-none" placeholder="Function invoked..." /></div>
                    <div className="flex gap-2 items-center"><span className="text-xs font-bold uppercase text-orange-600 w-12 shrink-0">Then</span><Input value={ac.then} onChange={e => updateAC(ac.ac_id, { then: e.target.value })} className="h-8 text-sm shadow-none" placeholder="Side effects or returns..." /></div>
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
