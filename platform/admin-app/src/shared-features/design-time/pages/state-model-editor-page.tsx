
import { useParams, Link } from "react-router-dom";
import { useBlueprintStore } from "../store/blueprint-store";
import { Button, Input, Card, CardContent, CardHeader, CardTitle, Textarea } from '@appsimple/ui';
import { ArrowLeft, Save, Workflow, Plus, Trash2, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { ID_PREFIXES } from "../types/blueprint-v3";
import { generateId } from "../utils/id-generator";

export function StateModelEditorPage() {
  const { id } = useParams();
  const store = useBlueprintStore();
  const stateModel = store.project?.architecture?.state_models?.find(sm => sm.state_model_id === id);

  if (!stateModel) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        State Model not found. <Link to="/admin/design-time/architecture" className="text-primary underline">Return to Architecture</Link>
      </div>
    );
  }

  const handleSave = () => {
    toast.success("Blueprint saved!");
  };

  const addState = () => {
    const newState = {
      state_id: generateId(ID_PREFIXES.STATE),
      name: "New State",
      type: "Open" as any
    };
    store.updateStateModel(stateModel.state_model_id, {
      states: [...(stateModel.states || []), newState]
    });
  };

  const addTransition = () => {
    const newTransition = {
      transition_id: generateId(ID_PREFIXES.TRANSITION),
      trigger: "New Trigger",
      from_state_ref: "",
      to_state_ref: "",
      action_ref: ""
    };
    store.updateStateModel(stateModel.state_model_id, {
      transitions: [...(stateModel.transitions || []), newTransition as any]
    });
  };

  const getStateName = (stateId: string) => {
    const s = stateModel.states?.find(st => st.state_id === stateId);
    return s ? s.name : "Unknown";
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-4">
        <div className="flex items-center gap-4">
          <Link to="/admin/design-time/architecture">
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <Workflow className="w-6 h-6 text-amber-500" />
            <h1 className="text-2xl font-bold tracking-tight">State Model Planner</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="gap-2" onClick={handleSave}>
            <Save className="w-4 h-4" /> Save Draft
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="pb-3 border-b mb-4">
              <CardTitle className="text-base flex items-center gap-2">
                <Workflow className="w-4 h-4 text-amber-500" /> Definition
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Name</label>
                  <Input 
                    value={stateModel.name || ''} 
                    onChange={(e) => store.updateStateModel(stateModel.state_model_id, { name: e.target.value })} 
                    placeholder="e.g. Order Lifecycle" 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Applies To</label>
                  <select 
                    value={stateModel.applies_to_type || 'Business Object'} 
                    onChange={(e: any) => store.updateStateModel(stateModel.state_model_id, { applies_to_type: e.target.value })} 
                    className="w-full h-10 rounded-md border bg-transparent px-3 text-sm"
                  >
                    <option value="Business Object">Business Object</option>
                    <option value="Flow Item">Flow Item</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-muted-foreground">Target Reference ID</label>
                <Input 
                  value={stateModel.applies_to_ref || ''} 
                  onChange={(e) => store.updateStateModel(stateModel.state_model_id, { applies_to_ref: e.target.value })} 
                  placeholder="e.g. BO-123 or FI-456" 
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-muted-foreground">Description</label>
                <Textarea 
                  value={stateModel.description || ''} 
                  onChange={(e) => store.updateStateModel(stateModel.state_model_id, { description: e.target.value })}
                  placeholder="Describe the purpose of this state model..."
                  className="min-h-[80px]"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3 border-b mb-4 flex flex-row items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                States
              </CardTitle>
              <Button size="sm" variant="outline" onClick={addState} className="h-7 text-xs">
                <Plus className="w-3.5 h-3.5 mr-1" /> Add State
              </Button>
            </CardHeader>
            <CardContent>
              {(!stateModel.states || stateModel.states.length === 0) ? (
                <div className="p-8 text-center border border-dashed rounded-md text-muted-foreground text-sm">
                  No states defined. Click Add State to start.
                </div>
              ) : (
                <div className="space-y-3">
                  {stateModel.states.map((state, index) => (
                    <div key={state.state_id} className="flex items-center gap-3 p-3 rounded-md bg-muted/30 border border-transparent hover:border-border transition-colors">
                      <Input 
                        value={state.name || ''} 
                        onChange={(e) => {
                          const newStates = [...stateModel.states];
                          newStates[index] = { ...state, name: e.target.value };
                          store.updateStateModel(stateModel.state_model_id, { states: newStates });
                        }}
                        className="h-8 text-sm flex-1"
                        placeholder="State Name"
                      />
                      <select
                        value={state.type || 'Open'}
                        onChange={(e: any) => {
                          const newStates = [...stateModel.states];
                          newStates[index] = { ...state, type: e.target.value };
                          store.updateStateModel(stateModel.state_model_id, { states: newStates });
                        }}
                        className="h-8 rounded-md border bg-transparent px-2 text-xs w-[140px]"
                      >
                        <option value="Open">Open</option>
                        <option value="Closed">Closed</option>
                        <option value="Transient">Transient</option>
                        <option value="Terminal">Terminal</option>
                      </select>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive/60 hover:text-destructive shrink-0" onClick={() => {
                        const newStates = stateModel.states.filter((_, i) => i !== index);
                        store.updateStateModel(stateModel.state_model_id, { states: newStates });
                      }}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3 border-b mb-4 flex flex-row items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                Transitions
              </CardTitle>
              <Button size="sm" variant="outline" onClick={addTransition} className="h-7 text-xs">
                <Plus className="w-3.5 h-3.5 mr-1" /> Add Transition
              </Button>
            </CardHeader>
            <CardContent>
              {(!stateModel.transitions || stateModel.transitions.length === 0) ? (
                <div className="p-8 text-center border border-dashed rounded-md text-muted-foreground text-sm">
                  No transitions defined. Click Add Transition to start.
                </div>
              ) : (
                <div className="space-y-3">
                  {stateModel.transitions.map((transition, index) => (
                    <div key={transition.transition_id} className="flex items-center gap-3 p-3 rounded-md bg-muted/30 border border-transparent hover:border-border transition-colors">
                      <div className="flex-1 space-y-2">
                        <Input 
                          value={transition.trigger || ''} 
                          onChange={(e) => {
                            const newTrans = [...stateModel.transitions];
                            newTrans[index] = { ...transition, trigger: e.target.value };
                            store.updateStateModel(stateModel.state_model_id, { transitions: newTrans });
                          }}
                          className="h-8 text-sm"
                          placeholder="Trigger Name (e.g. Approve, Reject)"
                        />
                        <div className="flex items-center gap-2">
                          <select
                            value={transition.from_state_ref || ''}
                            onChange={(e) => {
                              const newTrans = [...stateModel.transitions];
                              newTrans[index] = { ...transition, from_state_ref: e.target.value, from_state_name: getStateName(e.target.value) } as any;
                              store.updateStateModel(stateModel.state_model_id, { transitions: newTrans });
                            }}
                            className="flex-1 h-8 rounded-md border bg-transparent px-2 text-xs"
                          >
                            <option value="">-- From State --</option>
                            {stateModel.states?.map(s => <option key={s.state_id} value={s.state_id}>{s.name}</option>)}
                          </select>
                          <ArrowRight className="w-4 h-4 text-muted-foreground" />
                          <select
                            value={transition.to_state_ref || ''}
                            onChange={(e) => {
                              const newTrans = [...stateModel.transitions];
                              newTrans[index] = { ...transition, to_state_ref: e.target.value, to_state_name: getStateName(e.target.value) } as any;
                              store.updateStateModel(stateModel.state_model_id, { transitions: newTrans });
                            }}
                            className="flex-1 h-8 rounded-md border bg-transparent px-2 text-xs"
                          >
                            <option value="">-- To State --</option>
                            {stateModel.states?.map(s => <option key={s.state_id} value={s.state_id}>{s.name}</option>)}
                          </select>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive/60 hover:text-destructive shrink-0" onClick={() => {
                        const newTrans = stateModel.transitions.filter((_, i) => i !== index);
                        store.updateStateModel(stateModel.state_model_id, { transitions: newTrans });
                      }}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-sm font-semibold">Meta Information</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase">State Model ID</span>
                <span className="font-mono text-xs">{stateModel.state_model_id}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
