import { useState } from 'react';
import { useBlueprintStore } from '../store/blueprint-store';
import { Card, CardContent, Button, Badge, Textarea, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@appsimple/ui';
import { AlertCircle, Plus, Wrench, CheckCircle2 } from 'lucide-react';

export function SolutionIntentRuntimeIssues({ phaseId }: { phaseId: string }) {
  const project = useBlueprintStore(s => s.project)!;
  const si = project.solution_intent;
  const addRuntimeIssue = useBlueprintStore(s => s.addRuntimeIssue);
  const resolveRuntimeIssue = useBlueprintStore(s => s.resolveRuntimeIssue);
  const addExecutionUnit = useBlueprintStore(s => s.addExecutionUnit);
  
  const issues = (si.runtime_issues || []).filter(i => i.phase_ref === phaseId);
  const phaseUnits = (si.execution_units || []).filter(u => u.phase_ref === phaseId);

  const [showAdd, setShowAdd] = useState(false);
  const [newDesc, setNewDesc] = useState('');
  const [selectedUnitRef, setSelectedUnitRef] = useState('');

  const handleAddIssue = () => {
    if (!newDesc.trim() || !selectedUnitRef) {
      alert("Please provide an issue description and select the failing Execution Unit.");
      return;
    }
    
    const targetUnit = phaseUnits.find(u => u.unit_id === selectedUnitRef);
    if (!targetUnit) return;

    addRuntimeIssue({
      phase_ref: phaseId,
      unit_ref: selectedUnitRef,
      detail_ref: targetUnit.detail_ref,
      description: newDesc,
    });
    
    setNewDesc('');
    setSelectedUnitRef('');
    setShowAdd(false);
  };

  const handleCreateCorrectiveUnit = (issue: import('../types/design-time-project').RuntimeIssue) => {
    const originalUnit = phaseUnits.find(u => u.unit_id === issue.unit_ref);
    if (!originalUnit) return;

    // Create a new Execution Unit that corrects this issue
    const correctiveUnitId = addExecutionUnit({
      phase_ref: phaseId,
      capability_ref: originalUnit.capability_ref,
      function_ref: originalUnit.function_ref,
      detail_ref: originalUnit.detail_ref,
      domain: originalUnit.domain,
      sequence: originalUnit.sequence + 0.1, // Insert right after
      status: 'Ready',
      agent_context: originalUnit.agent_context ? {
        ...originalUnit.agent_context,
        instruction: `CORRECTIVE MAINTENANCE: The previous implementation caused a runtime issue. Please fix the following bug:\n\n${issue.description}\n\nOriginal Instruction: ${originalUnit.agent_context.instruction}`,
        phase_corrections: [`Runtime Issue: ${issue.description}`]
      } : null
    });

    resolveRuntimeIssue(issue.issue_id, correctiveUnitId);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold font-mono tracking-tight flex items-center gap-2 text-rose-500">
          <AlertCircle className="w-5 h-5" /> RUNTIME ISSUES
        </h2>
        <Button size="sm" variant="outline" className="gap-2 text-rose-600 border-rose-200 hover:bg-rose-50" onClick={() => setShowAdd(true)}>
          <Plus className="w-4 h-4" /> Report Issue
        </Button>
      </div>

      {showAdd && (
        <Card className="border-rose-200 shadow-sm bg-rose-50/30">
          <CardContent className="p-4 space-y-4">
            <div>
              <label className="text-xs font-semibold text-rose-900 uppercase tracking-wider block mb-1">Target Execution Unit (Failing Component)</label>
              <Select value={selectedUnitRef} onValueChange={setSelectedUnitRef}>
                <SelectTrigger className="w-full bg-white">
                  <SelectValue placeholder="Select the unit that is causing the issue..." />
                </SelectTrigger>
                <SelectContent>
                  {phaseUnits.filter(u => u.status === 'Approved').map(u => (
                    <SelectItem key={u.unit_id} value={u.unit_id}>
                      {u.unit_id} - {u.agent_context?.blueprint_snapshot.detail.name || 'Unknown Detail'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-semibold text-rose-900 uppercase tracking-wider block mb-1">Issue Description / Bug Report</label>
              <Textarea 
                value={newDesc} 
                onChange={e => setNewDesc(e.target.value)} 
                placeholder="Describe what is failing in the runtime environment..."
                className="bg-white min-h-[100px]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button onClick={handleAddIssue} className="bg-rose-600 hover:bg-rose-700 text-white">Save Issue</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {issues.length === 0 && !showAdd && (
        <div className="p-8 text-center border border-dashed rounded-lg text-muted-foreground bg-slate-50 text-sm">
          No runtime issues reported for this phase.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {issues.map(issue => (
          <Card key={issue.issue_id} className={`shadow-sm ${issue.corrective_unit_id ? 'border-emerald-200 bg-emerald-50/10' : 'border-rose-200'}`}>
            <CardContent className="p-4 flex gap-4">
              <div className={`mt-1 flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${issue.corrective_unit_id ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                {issue.corrective_unit_id ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
              </div>
              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-500">{issue.issue_id}</span>
                    <Badge variant="outline" className="text-[10px] font-mono">{issue.unit_ref}</Badge>
                    {issue.corrective_unit_id && (
                      <Badge className="bg-emerald-500 text-white text-[10px]">FIX DELEGATED: {issue.corrective_unit_id}</Badge>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">{new Date(issue.reported_at).toLocaleString()}</span>
                </div>
                <p className="text-sm text-foreground">{issue.description}</p>
                
                {!issue.corrective_unit_id && (
                  <div className="pt-2">
                    <Button size="sm" onClick={() => handleCreateCorrectiveUnit(issue)} className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2">
                      <Wrench className="w-4 h-4" /> Generate Corrective Unit
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
