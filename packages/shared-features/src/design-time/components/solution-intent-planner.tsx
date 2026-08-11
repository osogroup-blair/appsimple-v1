import { useMemo } from 'react';
import { useBlueprintStore } from '../store/blueprint-store';
import { Card, CardContent, CardHeader, CardTitle, Button, Badge } from '@appsimple/ui';
import { Plus, X, ArrowRight, Layers, Workflow, CheckSquare, Square } from 'lucide-react';
import { generateExecutionUnitsForPhase } from '../utils/unit-generator';

export function SolutionIntentPlanner({ phaseId, onPlanSaved }: { phaseId: string, onPlanSaved: () => void }) {
  const project = useBlueprintStore(s => s.project)!;
  const updatePhaseCapabilityMap = useBlueprintStore(s => s.updatePhaseCapabilityMap);
  const addPhaseCapabilityMap = useBlueprintStore(s => s.addPhaseCapabilityMap);
  const deletePhaseCapabilityMap = useBlueprintStore(s => s.deletePhaseCapabilityMap);
  const addExecutionUnit = useBlueprintStore(s => s.addExecutionUnit);

  const currentPlan = project.solution_intent.phase_capability_map.filter(m => m.phase_ref === phaseId);
  
  const allCapabilities = useMemo(() => [
    ...project.strategy.capabilities.experiences,
    ...project.strategy.capabilities.agents,
    ...project.strategy.capabilities.workflows,
    ...project.strategy.capabilities.integrations
  ], [project]);

  const allFunctions = useMemo(() => [
    ...project.strategy.functions.use_cases,
    ...project.strategy.functions.skills,
    ...project.strategy.functions.workflow_steps,
    ...project.strategy.functions.systems
  ], [project]);

  const allDetails = useMemo(() => [
    ...project.strategy.details.user_stories,
    ...project.strategy.details.agent_tools,
    ...project.strategy.details.workflow_actions,
    ...project.strategy.details.specs
  ], [project]);

  const availableCapabilities = allCapabilities.filter(c => 
    !currentPlan.some(p => p.capability_ref === c.capability_id)
  );

  const handleAddCapability = (capId: string) => {
    const fns = allFunctions.filter(f => f.capability_ref === capId);
    const details = allDetails.filter(d => fns.some(f => f.function_id === d.function_ref));
    
    addPhaseCapabilityMap({
      phase_ref: phaseId,
      capability_ref: capId,
      priority: 'P1',
      delivery_status: 'Planned',
      rationale: '',
      included_function_refs: fns.map(f => f.function_id),
      included_detail_refs: details.map(d => d.detail_id),
      dependencies: []
    });
  };

  const handleRemoveCapability = (capId: string) => {
    deletePhaseCapabilityMap(phaseId, capId);
  };

  const toggleFunction = (capId: string, funcId: string, includedRefs: string[], detailsRefs: string[]) => {
    const isIncluded = includedRefs.includes(funcId);
    let newRefs = isIncluded ? includedRefs.filter(id => id !== funcId) : [...includedRefs, funcId];
    
    // Auto-remove/add associated details
    const funcDetails = allDetails.filter(d => d.function_ref === funcId).map(d => d.detail_id);
    let newDetailsRefs = [...detailsRefs];
    if (isIncluded) {
      newDetailsRefs = newDetailsRefs.filter(id => !funcDetails.includes(id));
    } else {
      newDetailsRefs = [...new Set([...newDetailsRefs, ...funcDetails])];
    }
    
    updatePhaseCapabilityMap(phaseId, capId, { included_function_refs: newRefs, included_detail_refs: newDetailsRefs });
  };

  const toggleDetail = (capId: string, detailId: string, detailsRefs: string[]) => {
    const isIncluded = detailsRefs.includes(detailId);
    const newRefs = isIncluded ? detailsRefs.filter(id => id !== detailId) : [...detailsRefs, detailId];
    updatePhaseCapabilityMap(phaseId, capId, { included_detail_refs: newRefs });
  };

  const handleGenerateUnits = () => {
    const units = generateExecutionUnitsForPhase(project, phaseId);
    units.forEach(unit => addExecutionUnit(unit));
    onPlanSaved();
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 h-[calc(100vh-250px)]">
      {/* Left Panel: Available */}
      <Card className="col-span-1 md:col-span-4 h-full flex flex-col shadow-sm">
        <CardHeader className="pb-3 border-b">
          <CardTitle className="text-base flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-400" />
            Available Capabilities
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 overflow-auto p-0">
          <div className="divide-y">
            {availableCapabilities.map(cap => {
              const fns = allFunctions.filter(f => f.capability_ref === cap.capability_id);
              const details = allDetails.filter(d => fns.some(f => f.function_id === d.function_ref));
              return (
                <div key={cap.capability_id} className="p-4 hover:bg-slate-50/50 transition-colors group">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm text-foreground truncate">{cap.name}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-[10px] font-normal">{cap.domain}</Badge>
                        <span className="text-[10px] text-muted-foreground">{fns.length} Functions, {details.length} Details</span>
                      </div>
                    </div>
                    <Button size="sm" variant="secondary" className="opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleAddCapability(cap.capability_id)}>
                      <Plus className="w-3 h-3 mr-1" /> Add
                    </Button>
                  </div>
                </div>
              );
            })}
            {availableCapabilities.length === 0 && (
              <div className="text-center text-muted-foreground py-12 text-sm">All capabilities mapped.</div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Right Panel: Phase Scope */}
      <Card className="col-span-1 md:col-span-8 h-full flex flex-col shadow-sm border-emerald-500/20">
        <CardHeader className="pb-3 border-b bg-emerald-500/5 flex flex-row items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2 text-emerald-500">
            <Workflow className="w-4 h-4" />
            Phase Scope Definition
          </CardTitle>
          <Button onClick={handleGenerateUnits} size="sm" className="bg-emerald-600 hover:bg-emerald-700">
            Generate Units <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </CardHeader>
        <CardContent className="flex-1 overflow-auto p-4 space-y-4">
          {currentPlan.map(plan => {
            const cap = allCapabilities.find(c => c.capability_id === plan.capability_ref);
            if (!cap) return null;
            
            const capFns = allFunctions.filter(f => f.capability_ref === cap.capability_id);
            const includedFns = plan.included_function_refs || [];
            const includedDetails = plan.included_detail_refs || [];
            
            return (
              <div key={plan.capability_ref} className="border rounded-lg overflow-hidden bg-card">
                <div className="p-4 bg-slate-50/50 border-b flex flex-wrap gap-4 justify-between items-center">
                  <div className="flex-1">
                    <div className="font-semibold">{cap.name}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{cap.capability_id} · {cap.domain}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <select 
                      className="bg-background border rounded px-2 py-1 text-sm outline-none focus:border-emerald-500"
                      value={plan.priority}
                      onChange={(e) => updatePhaseCapabilityMap(phaseId, cap.capability_id, { priority: e.target.value as any })}
                    >
                      <option value="P0">P0 - Critical</option>
                      <option value="P1">P1 - High</option>
                      <option value="P2">P2 - Medium</option>
                    </select>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-red-500" onClick={() => handleRemoveCapability(cap.capability_id)}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                
                <div className="p-4 space-y-4">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5 block">Rationale</label>
                    <input 
                      type="text" 
                      placeholder="Why is this capability in this phase?" 
                      className="w-full bg-background border rounded px-3 py-1.5 text-sm outline-none focus:border-emerald-500"
                      value={plan.rationale}
                      onChange={(e) => updatePhaseCapabilityMap(phaseId, cap.capability_id, { rationale: e.target.value })}
                    />
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 block">Scope Decomposition</label>
                    <div className="border rounded-md divide-y">
                      {capFns.map(func => {
                        const isFuncIncluded = includedFns.includes(func.function_id);
                        const funcDetails = allDetails.filter(d => d.function_ref === func.function_id);
                        
                        return (
                          <div key={func.function_id} className="p-3">
                            <div className="flex items-start gap-2">
                              <button 
                                className="mt-0.5 text-muted-foreground hover:text-foreground"
                                onClick={() => toggleFunction(cap.capability_id, func.function_id, includedFns, includedDetails)}
                              >
                                {isFuncIncluded ? <CheckSquare className="w-4 h-4 text-emerald-500" /> : <Square className="w-4 h-4" />}
                              </button>
                              <div className="flex-1">
                                <div className={`text-sm font-medium ${isFuncIncluded ? '' : 'text-muted-foreground'}`}>{func.name}</div>
                                
                                {isFuncIncluded && funcDetails.length > 0 && (
                                  <div className="mt-3 ml-2 pl-3 border-l-2 space-y-2">
                                    {funcDetails.map(detail => {
                                      const isDetailIncluded = includedDetails.includes(detail.detail_id);
                                      return (
                                        <div key={detail.detail_id} className="flex items-start gap-2">
                                          <button 
                                            className="mt-0.5 text-muted-foreground hover:text-foreground"
                                            onClick={() => toggleDetail(cap.capability_id, detail.detail_id, includedDetails)}
                                          >
                                            {isDetailIncluded ? <CheckSquare className="w-3.5 h-3.5 text-emerald-500" /> : <Square className="w-3.5 h-3.5" />}
                                          </button>
                                          <div className={`text-xs ${isDetailIncluded ? 'text-foreground' : 'text-muted-foreground'}`}>
                                            <span className="font-mono text-[10px] bg-slate-100 px-1 rounded mr-1.5">{detail.detail_id}</span>
                                            {detail.name}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {capFns.length === 0 && <div className="p-3 text-sm text-muted-foreground">No functions defined for this capability.</div>}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {currentPlan.length === 0 && (
            <div className="text-center text-muted-foreground py-16 flex flex-col items-center">
              <Layers className="w-12 h-12 mb-4 text-slate-200" />
              <p>No capabilities planned for this phase yet.</p>
              <p className="text-sm mt-1">Select capabilities from the left panel to scope this phase.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
