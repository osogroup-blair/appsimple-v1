import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button, Badge, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@appsimple/ui';
import { User, Plus, Trash2 } from 'lucide-react';
import { generateId } from '../../utils/id-generator';
import { ID_PREFIXES } from '../../types/blueprint-v3';
import type { AcceptanceCriteria, PriorityLevel, RequirementStatus, ComplexityLevel, TestType, ValidationMethod, TestStatus } from '../../types/blueprint-v3';
import { ReferencePicker } from './reference-picker';

export function UserStoryEditor({ id }: { id: string }) {
  const store = useBlueprintStore();
  // Find the user story across experiences > use_cases > user_stories
  let parentExp: any = null;
  let parentUc: any = null;
  let story: any = null;
  for (const exp of store.blueprint?.requirements.experiences || []) {
    for (const uc of exp.use_cases || []) {
      const us = uc.user_stories?.find((u: any) => u.detail_id === id);
      if (us) { parentExp = exp; parentUc = uc; story = us; break; }
    }
    if (story) break;
  }
  if (!story) return <p className="p-8 text-center text-red-500">User Story not found.</p>;

  const updateField = (field: string, value: any) => {
    store.updateNestedChild('experiences', parentExp.capability_id, { funcKey: 'use_cases', funcId: parentUc.function_id, detKey: 'user_stories' }, id, { [field]: value });
  };

  const addAC = () => {
    const acId = generateId(ID_PREFIXES.ACCEPTANCE_CRITERIA);
    const newAC: AcceptanceCriteria = { ac_id: acId, given: '', when: '', then: '', test_type: 'E2E', validation_method: 'Manual', owner: 'QA', status: 'Not Tested' };
    store.addNestedChild('experiences', parentExp.capability_id, { funcKey: 'use_cases', funcId: parentUc.function_id, detKey: 'user_stories', detId: id, acKey: 'acceptance_criteria' }, newAC);
  };

  const updateAC = (acId: string, updates: Partial<AcceptanceCriteria>) => {
    store.updateNestedChild('experiences', parentExp.capability_id, { funcKey: 'use_cases', funcId: parentUc.function_id, detKey: 'user_stories', detId: id, acKey: 'acceptance_criteria' }, acId, updates);
  };

  const priorities: PriorityLevel[] = ['Must', 'Should', 'Could', 'High', 'Medium', 'Low'];
  const statuses: RequirementStatus[] = ['Planned', 'In Progress', 'Done', 'Deferred'];

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div>
        <Badge className="bg-rose-500 mb-2">User Story (DET)</Badge>
        <Input 
          value={story.name} 
          onChange={e => updateField('name', e.target.value)} 
          className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-rose-500/50 focus-visible:ring-0 focus-visible:border-rose-500 px-0 shadow-none rounded-none w-full min-w-[300px]" 
        />
        <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{story.detail_id} — under {parentUc.name}</p>
      </div>
      <Separator />

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><User className="w-5 h-5 text-rose-500" /> Story Definition</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>User Group / Persona</Label><Input value={story.user_group} onChange={e => updateField('user_group', e.target.value)} className="h-10" placeholder="e.g. Sales Representative" /></div>
          <div className="space-y-2"><Label>Description (As a / I want / So that)</Label><Textarea value={story.description} onChange={e => updateField('description', e.target.value)} className="min-h-[80px] resize-none" placeholder="As a <user>, I want <goal> so that <value>." /></div>
          <div className="grid grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select value={story.priority} onValueChange={(val: PriorityLevel) => updateField('priority', val)}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>{priorities.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={story.status} onValueChange={(val: RequirementStatus) => updateField('status', val)}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>{statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Complexity</Label>
              <Select value={story.complexity} onValueChange={(val: ComplexityLevel) => updateField('complexity', val)}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>{(['High','Medium','Low'] as ComplexityLevel[]).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2 max-w-[120px]"><Label>Effort</Label><Input value={story.effort} onChange={e => updateField('effort', e.target.value)} className="h-9 font-mono" placeholder="Fib" /></div>
          </div>
          <div className="space-y-2 pt-2 border-t border-muted/30">
            <Label>Phase Reference</Label>
            <ReferencePicker entityType="phases" value={Array.isArray(story.phase_ref_id) ? story.phase_ref_id[0] || '' : story.phase_ref_id} onChange={v => updateField('phase_ref_id', v)} placeholder="Select Phase..." className="max-w-md" />
          </div>
        </CardContent>
      </Card>

      {/* Acceptance Criteria */}
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">✅ Acceptance Criteria (AC)</CardTitle>
          <Button variant="outline" size="sm" onClick={addAC} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Criteria</Button>
        </CardHeader>
        <CardContent>
          {(story.acceptance_criteria?.length || 0) === 0 ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No acceptance criteria defined.</p></div>
          ) : (
            <div className="space-y-4">
              {story.acceptance_criteria?.map((ac: AcceptanceCriteria) => (
                <div key={ac.ac_id} className="p-4 rounded-lg border bg-muted/5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-[10px] font-mono bg-background">{ac.ac_id}</Badge>
                      <Badge variant={ac.status === 'Pass' ? 'default' : 'outline'} className={`text-[10px] ${ac.status === 'Pass' ? 'bg-emerald-500' : ac.status === 'Fail' ? 'bg-red-500 text-white' : ''}`}>{ac.status}</Badge>
                    </div>
                    <ConfirmDeleteDialog onConfirm={() => store.deleteNestedChild('experiences', parentExp.capability_id, { funcKey: 'use_cases', funcId: parentUc.function_id, detKey: 'user_stories', detId: id, acKey: 'acceptance_criteria' }, ac.ac_id)}><Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-red-500 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></Button></ConfirmDeleteDialog>
                  </div>
                  <div className="space-y-2">
                    <div className="flex gap-2 items-center"><span className="text-xs font-bold uppercase text-emerald-600 w-12 shrink-0">Given</span><Input value={ac.given} onChange={e => updateAC(ac.ac_id, { given: e.target.value })} className="h-8 text-sm shadow-none" placeholder="Precondition state..." /></div>
                    <div className="flex gap-2 items-center"><span className="text-xs font-bold uppercase text-blue-600 w-12 shrink-0">When</span><Input value={ac.when} onChange={e => updateAC(ac.ac_id, { when: e.target.value })} className="h-8 text-sm shadow-none" placeholder="Action or trigger..." /></div>
                    <div className="flex gap-2 items-center"><span className="text-xs font-bold uppercase text-orange-600 w-12 shrink-0">Then</span><Input value={ac.then} onChange={e => updateAC(ac.ac_id, { then: e.target.value })} className="h-8 text-sm shadow-none" placeholder="Observable outcome..." /></div>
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
