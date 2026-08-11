import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button, Badge, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@appsimple/ui';
import { Zap, Plus, ChevronRight, Trash2 } from 'lucide-react';
import { generateId } from '../../utils/id-generator';
import { ID_PREFIXES } from '../../types/blueprint-v3';
import type { ComplexityLevel, WorkflowAction, BusinessObjectOperation, ErrorHandlingConfig } from '../../types/blueprint-v3';
import type { TreeNodeAddress } from '../blueprint-tree';
import { MultiReferencePicker } from './multi-reference-picker';
import { ReferencePicker } from './reference-picker';
import { StringListEditor } from './string-list-editor';

export function WorkflowStepEditor({ id, node, onNavigate }: { id: string, node?: TreeNodeAddress, onNavigate: (node: TreeNodeAddress) => void }) {
  const store = useBlueprintStore();
  
  // Find the step
  let parentWf: any = null;
  let step: any = null;
  for (const wf of store.blueprint?.requirements.workflows || []) {
    const s = wf.steps?.find((req: any) => req.function_id === id);
    if (s) { parentWf = wf; step = s; break; }
  }
  if (!parentWf || !step) return <p className="p-8 text-center text-red-500">Workflow Step not found.</p>;

  const updateField = (field: string, value: any) => {
    store.updateNestedChild('workflows', parentWf.capability_id, { funcKey: 'steps' }, id, { [field]: value });
  };

  const addAction = () => {
    const actionId = generateId(ID_PREFIXES.DETAIL);
    const newAction: WorkflowAction = { detail_id: actionId, phase_ref_id: '', type: 'Action', name: 'New Action', description: 'Action logic here...', complexity: 'Medium', effort: '', owner: '', acceptance_criteria: [], inputs: [], outputs: [], state_transition_ref: '' };
    store.addNestedChild('workflows', parentWf.capability_id, { funcKey: 'steps', funcId: id, detKey: 'actions' }, newAction);
  };

  const addBOOp = () => {
    const ops = step.business_object_operations ? [...step.business_object_operations] : [];
    ops.push({ object_ref_id: '', operation: 'read' });
    updateField('business_object_operations', ops);
  };

  const updateBOOp = (idx: number, updates: Partial<BusinessObjectOperation>) => {
    const ops = [...(step.business_object_operations || [])];
    ops[idx] = { ...ops[idx], ...updates };
    updateField('business_object_operations', ops);
  };

  const removeBOOp = (idx: number) => {
    const ops = [...(step.business_object_operations || [])];
    ops.splice(idx, 1);
    updateField('business_object_operations', ops);
  };

  const getActorEntityType = (type: string) => {
    switch(type) {
        case 'Human': return 'user_groups';
        case 'Agent': return 'agents';
        case 'System': return 'integrations';
        default: return null;
    }
  };

  const addErrorHandling = () => {
    const errs = step.error_handling ? [...step.error_handling] : [];
    errs.push({ error_type: '', action: '', message: '' });
    updateField('error_handling', errs);
  };

  const updateErrorHandling = (idx: number, field: string, val: string) => {
    const errs = [...(step.error_handling || [])];
    errs[idx] = { ...errs[idx], [field]: val };
    updateField('error_handling', errs);
  };

  const removeErrorHandling = (idx: number) => {
    const errs = [...(step.error_handling || [])];
    errs.splice(idx, 1);
    updateField('error_handling', errs);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div className="flex justify-between items-start">
        <div>
          <Badge className="bg-amber-500 mb-2">Workflow Step (FUNC)</Badge>
          <div className="flex gap-4 items-center">
            <div className="flex-none">
              <Input 
                type="number"
                value={step.sequence || 1} 
                onChange={e => updateField('sequence', parseInt(e.target.value) || 1)} 
                className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-amber-500/50 focus-visible:ring-0 focus-visible:border-amber-500 px-0 shadow-none rounded-none w-16 text-center" 
                title="Sequence Number"
              />
            </div>
            <Input 
              value={step.name} 
              onChange={e => updateField('name', e.target.value)} 
              className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-amber-500/50 focus-visible:ring-0 focus-visible:border-amber-500 px-0 shadow-none rounded-none w-full min-w-[300px]" 
            />
          </div>
          <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{step.function_id} — inside {parentWf.name}</p>
        </div>
        <ConfirmDeleteDialog onConfirm={() => store.deleteNestedChild('workflows', parentWf.capability_id, { funcKey: 'steps' }, id)}><Button variant="destructive" size="icon"  className="shrink-0 h-9 w-9"><Trash2 className="w-4 h-4" /></Button></ConfirmDeleteDialog>
      </div>
      <Separator />

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Zap className="w-5 h-5 text-amber-500" /> Step Definition</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Description</Label><Textarea value={step.description} onChange={e => updateField('description', e.target.value)} className="min-h-[80px] resize-none" placeholder="What happens during this step..." /></div>
          
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2"><Label>Trigger Condition</Label><Input value={step.trigger_condition || ''} onChange={e => updateField('trigger_condition', e.target.value)} className="h-10" placeholder="e.g. Deal.stage changes" /></div>
            <div className="space-y-2">
              <Label>Automation Level</Label>
              <Select value={step.automation_level || 'Fully Automated'} onValueChange={(val: any) => updateField('automation_level', val)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>{['Fully Automated','Semi-Automated','Manual'].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Actor Type</Label>
              <Select value={step.actor_type} onValueChange={(val: any) => { updateField('actor_type', val); updateField('actor_ref_id', ''); }}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>{(['Human','Agent','System']).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Actor Reference</Label>
              <ReferencePicker entityType={getActorEntityType(step.actor_type)} value={step.actor_ref_id} onChange={v => updateField('actor_ref_id', v)} placeholder={`Select ${step.actor_type}...`} className="h-10" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 pt-4 border-t">
            <div className="space-y-2">
              <Label>Complexity</Label>
              <Select value={step.complexity} onValueChange={(val: ComplexityLevel) => updateField('complexity', val)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>{(['High','Medium','Low'] as ComplexityLevel[]).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Effort</Label><Input value={step.effort} onChange={e => updateField('effort', e.target.value)} className="h-10 font-mono" placeholder="Fibonacci" /></div>
          </div>
          
          <div className="space-y-2 pt-2 border-t border-muted/30">
            <Label>Phase Reference</Label>
            <MultiReferencePicker entityType="phases" values={Array.isArray(step.phase_ref_id) ? step.phase_ref_id : [step.phase_ref_id].filter(Boolean)} onChange={v => updateField('phase_ref_id', v)} addLabel="Add Phase Ref" className="max-w-md" />
          </div>
          
          <div className="space-y-2 pt-2 border-t border-muted/30">
            <Label>Audit Event</Label>
            <Input value={step.audit_event || ''} onChange={e => updateField('audit_event', e.target.value)} className="h-10 font-mono text-xs" placeholder="e.g. DEAL_STAGE_CHANGE_DETECTED" />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-8">
          <Card className="shadow-none border-muted/50 border bg-background">
            <CardHeader><CardTitle className="text-lg">Inputs (Items)</CardTitle></CardHeader>
            <CardContent><StringListEditor items={step.inputs || []} onChange={v => updateField('inputs', v)} placeholder="Input name..." addLabel="Add Input" /></CardContent>
          </Card>
          <Card className="shadow-none border-muted/50 border bg-background">
            <CardHeader><CardTitle className="text-lg">Outputs (Items)</CardTitle></CardHeader>
            <CardContent><StringListEditor items={step.outputs || []} onChange={v => updateField('outputs', v)} placeholder="Output name..." addLabel="Add Output" /></CardContent>
          </Card>
      </div>

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Flow Cross-References</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-6">
          <div className="space-y-2"><Label>Input Flow Items</Label><MultiReferencePicker entityType="flow_items" values={step.input_flow_item_refs} onChange={v => updateField('input_flow_item_refs', v)} addLabel="Add Input FI" /></div>
          <div className="space-y-2"><Label>Output Flow Items</Label><MultiReferencePicker entityType="flow_items" values={step.output_flow_item_refs} onChange={v => updateField('output_flow_item_refs', v)} addLabel="Add Output FI" /></div>
          <div className="space-y-2"><Label>Input Data Objects</Label><MultiReferencePicker entityType="business_objects" values={step.input_object_refs || []} onChange={v => updateField('input_object_refs', v)} addLabel="Add Input Object" /></div>
          <div className="space-y-2"><Label>Output Data Objects</Label><MultiReferencePicker entityType="business_objects" values={step.output_object_refs || []} onChange={v => updateField('output_object_refs', v)} addLabel="Add Output Object" /></div>
        </CardContent>
      </Card>

      {/* BO Ops */}
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">Database Operations</CardTitle>
          <Button variant="outline" size="sm" onClick={addBOOp} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Operation</Button>
        </CardHeader>
        <CardContent>
          {(!step.business_object_operations || step.business_object_operations.length === 0) ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No BO operations defined.</p></div>
          ) : (
            <div className="space-y-3">
              {step.business_object_operations.map((op: BusinessObjectOperation, idx: number) => (
                <div key={idx} className="flex items-center gap-3">
                  <Select value={op.operation} onValueChange={(val: any) => updateBOOp(idx, { operation: val })}>
                    <SelectTrigger className="w-[120px] h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>{['create','read','update','delete','evaluate','route'].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                  <div className="flex-1">
                    <ReferencePicker entityType="business_objects" value={op.object_ref_id} onChange={v => updateBOOp(idx, { object_ref_id: v })} placeholder="Select Target..." className="h-9" />
                  </div>
                  <ConfirmDeleteDialog onConfirm={() => removeBOOp(idx)}><Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-500 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></Button></ConfirmDeleteDialog>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Actions */}
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">⚙️ Sub-actions (DET)</CardTitle>
          <Button variant="outline" size="sm" onClick={addAction} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Action</Button>
        </CardHeader>
        <CardContent>
          {(step.actions?.length || 0) === 0 ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No actions defined for this step.</p></div>
          ) : (
            <div className="space-y-2">
              {step.actions?.map((action: WorkflowAction) => (
                <div 
                  key={action.detail_id} 
                  className="flex items-center justify-between p-3 rounded-lg border bg-muted/5 hover:bg-muted/10 transition-colors cursor-pointer group" 
                  onClick={() => onNavigate({ 
                    type: 'workflow_action', id: action.detail_id,
                    breadcrumb: node?.breadcrumb ? [...node.breadcrumb, { label: step.name, type: 'workflow_step', id: step.function_id }] : undefined
                  })}
                >
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-[10px] font-mono shrink-0 bg-background">{action.detail_id}</Badge>
                    <span className="font-medium text-sm">{action.name}</span>
                    <span className="text-xs text-muted-foreground">{action.owner || 'No Owner'}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Error Handling */}
      <Card className="shadow-none border-red-500/20 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-red-500/20 bg-red-500/5">
          <CardTitle className="text-lg text-red-600">Error Handling Options</CardTitle>
          <Button variant="outline" size="sm" onClick={addErrorHandling} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Error Trap</Button>
        </CardHeader>
        <CardContent>
          {(!step.error_handling || step.error_handling.length === 0) ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No error handling defined.</p></div>
          ) : (
            <div className="space-y-4">
              {step.error_handling.map((err: ErrorHandlingConfig, idx: number) => (
                <div key={idx} className="flex items-start gap-3 p-3 border rounded-md relative bg-muted/5">
                  <div className="grid grid-cols-[1fr_1fr] gap-3 flex-1">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Error Type</Label>
                      <Input value={err.error_type} onChange={(e) => updateErrorHandling(idx, 'error_type', e.target.value)} placeholder="e.g. Validation Failure" className="h-8 text-sm" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Action Taken</Label>
                      <Input value={err.action} onChange={(e) => updateErrorHandling(idx, 'action', e.target.value)} placeholder="e.g. Reject transition" className="h-8 text-sm" />
                    </div>
                    <div className="space-y-1 col-span-2">
                      <Label className="text-xs text-muted-foreground">User Message</Label>
                      <Input value={err.message} onChange={(e) => updateErrorHandling(idx, 'message', e.target.value)} placeholder="e.g. Invalid state transition" className="h-8 text-sm" />
                    </div>
                  </div>
                  <ConfirmDeleteDialog onConfirm={() => removeErrorHandling(idx)}>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 mt-6"><Trash2 className="w-3.5 h-3.5" /></Button>
                  </ConfirmDeleteDialog>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  );
}
