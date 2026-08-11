import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button, Badge, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@appsimple/ui';
import { Settings2, Plus, Trash2 } from 'lucide-react';
import { generateId } from '../../utils/id-generator';
import { ID_PREFIXES } from '../../types/blueprint-v3';
import type { AcceptanceCriteria, ComplexityLevel, TestType, ValidationMethod, TestStatus } from '../../types/blueprint-v3';
import { ReferencePicker } from './reference-picker';
import { KeyValueListEditor } from './key-value-list-editor';

export function FoundationConfigStepEditor({ id }: { id: string }) {
  const store = useBlueprintStore();
  
  let parentFound: any = null;
  let parentSys: any = null;
  let step: any = null;
  for (const f of store.blueprint?.requirements.foundations || []) {
    for (const sys of f.subsystems || []) {
      const s = sys.configurations?.find((req: any) => req.detail_id === id);
      if (s) { parentFound = f; parentSys = sys; step = s; break; }
    }
    if (step) break;
  }
  if (!step) return <p className="p-8 text-center text-red-500">Config Step not found.</p>;

  const updateField = (field: string, value: any) => {
    store.updateNestedChild('foundations', parentFound.capability_id, { funcKey: 'subsystems', funcId: parentSys.function_id, detKey: 'configurations' }, id, { [field]: value });
  };

  const addAC = () => {
    const acId = generateId(ID_PREFIXES.ACCEPTANCE_CRITERIA);
    const newAC: AcceptanceCriteria = { ac_id: acId, given: '', when: '', then: '', test_type: 'Integration', validation_method: 'Automation', owner: 'Platform', status: 'Not Tested' };
    store.addNestedChild('foundations', parentFound.capability_id, { funcKey: 'subsystems', funcId: parentSys.function_id, detKey: 'configurations', detId: id, acKey: 'acceptance_criteria' }, newAC);
  };

  const updateAC = (acId: string, updates: Partial<AcceptanceCriteria>) => {
    store.updateNestedChild('foundations', parentFound.capability_id, { funcKey: 'subsystems', funcId: parentSys.function_id, detKey: 'configurations', detId: id, acKey: 'acceptance_criteria' }, acId, updates);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div>
        <Badge className="bg-slate-700 mb-2">Configuration Step (DET)</Badge>
        <Input 
          value={step.name} 
          onChange={e => updateField('name', e.target.value)} 
          className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-slate-700/50 focus-visible:ring-0 focus-visible:border-slate-700 px-0 shadow-none rounded-none w-full min-w-[300px]" 
        />
        <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{step.detail_id} — assigned to {parentSys.name}</p>
      </div>
      <Separator />

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Settings2 className="w-5 h-5 text-slate-700" /> Details</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Description</Label><Textarea value={step.description} onChange={e => updateField('description', e.target.value)} className="min-h-[80px] resize-none" placeholder="What does this configuration step involve..." /></div>
          
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Action / Step Name</Label>
              <Input value={step.step_name} onChange={e => updateField('step_name', e.target.value)} className="h-10" placeholder="e.g. Initialize DB Schema" />
            </div>
            <div className="space-y-2">
              <Label>Target System Engine</Label>
              <Input value={step.system} onChange={e => updateField('system', e.target.value)} className="h-10" placeholder="e.g. AWS RDS" />
            </div>
          </div>
          
          <div className="grid grid-cols-3 gap-6 pt-4 border-t border-muted/30">
            <div className="space-y-2">
              <Label>Owner</Label>
              <Input value={step.owner} onChange={e => updateField('owner', e.target.value)} className="h-10" placeholder="e.g. DevOps" />
            </div>
            <div className="space-y-2">
              <Label>Complexity</Label>
              <Select value={step.complexity} onValueChange={(val: ComplexityLevel) => updateField('complexity', val)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>{(['High','Medium','Low'] as ComplexityLevel[]).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Effort</Label><Input value={step.effort} onChange={e => updateField('effort', e.target.value)} className="h-10 font-mono" placeholder="Fib" /></div>
          </div>

          <div className="space-y-2 pt-2 border-t border-muted/30">
            <Label>Phase Reference</Label>
            <ReferencePicker entityType="phases" value={Array.isArray(step.phase_ref_id) ? step.phase_ref_id[0] || '' : step.phase_ref_id} onChange={v => updateField('phase_ref_id', v)} placeholder="Select Phase..." className="max-w-md" />
          </div>

          <div className="space-y-2 pt-2 border-t border-muted/30">
            <Label className="flex items-center gap-2">Runtime Target Key <Badge variant="secondary" className="text-[9px]">Phase 3</Badge></Label>
            <Input 
              value={step.runtime_target || ''} 
              onChange={e => updateField('runtime_target', e.target.value)} 
              className="h-10 font-mono text-sm max-w-md" 
              placeholder="e.g. module:identity or flag:enable-crm" 
            />
            <p className="text-xs text-muted-foreground mt-1">Links this configuration intent to an actual Spoke runtime state.</p>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Environment Variables / Settings</CardTitle></CardHeader>
        <CardContent>
          <KeyValueListEditor 
            value={step.settings || {}} 
            onChange={v => updateField('settings', v)} 
            keyPlaceholder="Key (e.g. DB_HOST)" 
            valuePlaceholder="Value or secret reference..." 
            addLabel="Add Setting" 
          />
        </CardContent>
      </Card>

      {/* Acceptance Criteria */}
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">✅ Runbook Acceptance Criteria (AC)</CardTitle>
          <Button variant="outline" size="sm" onClick={addAC} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Runbook Check</Button>
        </CardHeader>
        <CardContent>
          {(step.acceptance_criteria?.length || 0) === 0 ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No validation checks defined.</p></div>
          ) : (
            <div className="space-y-4">
              {step.acceptance_criteria?.map((ac: AcceptanceCriteria) => (
                <div key={ac.ac_id} className="p-4 rounded-lg border bg-muted/5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-[10px] font-mono bg-background">{ac.ac_id}</Badge>
                      <Badge variant={ac.status === 'Pass' ? 'default' : 'outline'} className={`text-[10px] ${ac.status === 'Pass' ? 'bg-emerald-500' : ac.status === 'Fail' ? 'bg-red-500 text-white' : ''}`}>{ac.status}</Badge>
                    </div>
                    <ConfirmDeleteDialog onConfirm={() => store.deleteNestedChild('foundations', parentFound.capability_id, { funcKey: 'subsystems', funcId: parentSys.function_id, detKey: 'configurations', detId: id, acKey: 'acceptance_criteria' }, ac.ac_id)}><Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-red-500 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></Button></ConfirmDeleteDialog>
                  </div>
                  <div className="space-y-2">
                    <div className="flex gap-2 items-center"><span className="text-xs font-bold uppercase text-emerald-600 w-12 shrink-0">Given</span><Input value={ac.given} onChange={e => updateAC(ac.ac_id, { given: e.target.value })} className="h-8 text-sm shadow-none" placeholder="Environment state..." /></div>
                    <div className="flex gap-2 items-center"><span className="text-xs font-bold uppercase text-blue-600 w-12 shrink-0">When</span><Input value={ac.when} onChange={e => updateAC(ac.ac_id, { when: e.target.value })} className="h-8 text-sm shadow-none" placeholder="Command is run..." /></div>
                    <div className="flex gap-2 items-center"><span className="text-xs font-bold uppercase text-orange-600 w-12 shrink-0">Then</span><Input value={ac.then} onChange={e => updateAC(ac.ac_id, { then: e.target.value })} className="h-8 text-sm shadow-none" placeholder="Expected system availability..." /></div>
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
