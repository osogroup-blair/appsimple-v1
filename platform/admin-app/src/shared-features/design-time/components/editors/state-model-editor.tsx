import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@appsimple/ui';
import { Badge } from '@appsimple/ui';
import { Trash2, Database, Plus, ArrowRight, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { generateId } from '../../utils/id-generator';
import { ID_PREFIXES } from '../../types/blueprint-v3';
import type { State, StateTransition, StateType, AppliesToType } from '../../types/blueprint-v3';
import { ReferencePicker } from './reference-picker';

export function StateModelEditor({ id }: { id: string }) {
  const store = useBlueprintStore();
  const sm = store.blueprint?.state_models.find(v => v.state_model_id === id);
  if (!sm) return <p className="p-8 text-center text-red-500">State Model not found.</p>;

  const update = (field: string, value: any) => store.updateStateModel(id, { [field]: value });

  const stateTypes: StateType[] = ['Open', 'Closed', 'Transient', 'Terminal'];
  const appliesToTypes: AppliesToType[] = ['Business Object', 'Flow Item'];

  const appliesToTypeToRefType = (t: AppliesToType) => {
    switch (t) {
      case 'Business Object': return 'business_objects';
      case 'Flow Item': return 'flow_items';
      default: return null;
    }
  };

  const addState = () => {
    const newState: State = { state_id: generateId(ID_PREFIXES.STATE), name: 'New_Status', type: 'Open' };
    update('states', [...sm.states, newState]);
  };

  const updateState = (stateId: string, updates: Partial<State>) => {
    update('states', sm.states.map(s => s.state_id === stateId ? { ...s, ...updates } : s));
  };

  const removeState = (stateId: string) => update('states', sm.states.filter(s => s.state_id !== stateId));

  const addTransition = () => {
    const newTr: StateTransition = { transition_id: generateId(ID_PREFIXES.TRANSITION), from_state_ref: '', to_state_ref: '', trigger: '', action_ref: '' };
    update('transitions', [...sm.transitions, newTr]);
  };

  const updateTransition = (trId: string, updates: Partial<StateTransition>) => {
    update('transitions', sm.transitions.map(t => t.transition_id === trId ? { ...t, ...updates } : t));
  };

  const removeTransition = (trId: string) => update('transitions', sm.transitions.filter(t => t.transition_id !== trId));

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div className="flex justify-between items-start">
        <div>
          <Badge className="bg-pink-500 mb-2">State Model</Badge>
          <Input 
            value={sm.name} 
            onChange={e => update('name', e.target.value)} 
            className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-pink-500/50 focus-visible:ring-0 focus-visible:border-pink-500 px-0 shadow-none rounded-none w-full min-w-[300px]" 
          />
          <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{sm.state_model_id}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs text-pink-500 border-pink-500/30 hover:bg-pink-500/10" asChild>
            <Link to={`/admin/design-time/flow-modeler?canvas=state-machine&model=${id}`}><ExternalLink className="w-3.5 h-3.5" /> View in State Machine</Link>
          </Button>
          <ConfirmDeleteDialog onConfirm={() => store.deleteStateModel(id)}><Button variant="destructive" size="icon"  className="shrink-0 h-9 w-9"><Trash2 className="w-4 h-4" /></Button></ConfirmDeleteDialog>
        </div>
      </div>
      <Separator />

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Database className="w-5 h-5 text-pink-500" /> Configuration</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Description</Label><Textarea value={sm.description} onChange={e => update('description', e.target.value)} className="min-h-[80px] resize-none" placeholder="Lifecycle or state machine description..." /></div>
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Applies To</Label>
              <Select value={sm.applies_to_type} onValueChange={(val: AppliesToType) => update('applies_to_type', val)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>{appliesToTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Applies To Ref</Label><ReferencePicker entityType={appliesToTypeToRefType(sm.applies_to_type)} value={sm.applies_to_ref} onChange={v => update('applies_to_ref', v)} className="h-10" /></div>
          </div>
        </CardContent>
      </Card>

      {/* States */}
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">Authorized States</CardTitle>
          <Button variant="outline" size="sm" onClick={addState} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add State</Button>
        </CardHeader>
        <CardContent>
          {sm.states.length === 0 ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No lifecycle states defined.</p></div>
          ) : (
            <div className="space-y-3">
              {sm.states.map(st => (
                <div key={st.state_id} className="grid grid-cols-12 gap-2 items-center bg-muted/5 p-3 rounded-lg border group">
                  <div className="col-span-1 text-xs font-mono text-muted-foreground opacity-50 truncate">{st.state_id}</div>
                  <div className="col-span-5"><Input value={st.name} onChange={e => updateState(st.state_id, { name: e.target.value })} className="h-8 text-sm font-mono shadow-none" /></div>
                  <div className="col-span-4">
                    <Select value={st.type} onValueChange={(val: StateType) => updateState(st.state_id, { type: val })}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>{stateTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2 flex justify-end">
                    <ConfirmDeleteDialog onConfirm={() => removeState(st.state_id)}><Button variant="ghost" size="icon"  className="h-8 w-8 text-muted-foreground hover:text-red-500 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></Button></ConfirmDeleteDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Transitions — UNLOCKED */}
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">Graph Transitions</CardTitle>
          <Button variant="outline" size="sm" onClick={addTransition} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Transition</Button>
        </CardHeader>
        <CardContent>
          {sm.transitions.length === 0 ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No transitions defined. Add one to define state flow.</p></div>
          ) : (
            <div className="space-y-3">
              {sm.transitions.map(tr => (
                <div key={tr.transition_id} className="grid grid-cols-12 gap-2 items-center bg-muted/5 p-3 rounded-lg border group">
                  <div className="col-span-3">
                    <Select value={tr.from_state_ref} onValueChange={(val: string) => updateTransition(tr.transition_id, { from_state_ref: val })}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="From..." /></SelectTrigger>
                      <SelectContent>{sm.states.map(s => <SelectItem key={s.state_id} value={s.state_id}>{s.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-1 flex items-center justify-center"><ArrowRight className="w-4 h-4 text-muted-foreground" /></div>
                  <div className="col-span-3">
                    <Select value={tr.to_state_ref} onValueChange={(val: string) => updateTransition(tr.transition_id, { to_state_ref: val })}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="To..." /></SelectTrigger>
                      <SelectContent>{sm.states.map(s => <SelectItem key={s.state_id} value={s.state_id}>{s.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-4"><Input value={tr.trigger} onChange={e => updateTransition(tr.transition_id, { trigger: e.target.value })} placeholder="What triggers this..." className="h-8 text-xs shadow-none" /></div>
                  <div className="col-span-1 flex justify-end">
                    <ConfirmDeleteDialog onConfirm={() => removeTransition(tr.transition_id)}><Button variant="ghost" size="icon"  className="h-8 w-8 text-muted-foreground hover:text-red-500 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></Button></ConfirmDeleteDialog>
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
