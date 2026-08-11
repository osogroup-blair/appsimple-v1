import { useState } from 'react';
import { useBlueprintStore } from '../store/blueprint-store';
import { Card, CardContent, CardHeader, CardTitle, Button, Badge } from '@appsimple/ui';
import { Sparkles, Clock, Play, FileText, ArrowRight, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { SolutionIntentAIGeneratorDialog } from './solution-intent-ai-generators';
import { SolutionIntentReviewDialog } from './solution-intent-review-dialog';
import type { ExecutionUnit } from '../types/design-time-project';

export function SolutionIntentDelegationQueue({ phaseId }: { phaseId: string }) {
  const project = useBlueprintStore(s => s.project)!;
  const si = project.solution_intent;
  
  const allUnits = (si.execution_units || []).filter(u => u.phase_ref === phaseId);
  
  const readyUnits = allUnits.filter(u => u.status === 'Ready');
  const delegatedUnits = allUnits.filter(u => u.status === 'Delegated');
  const inReviewUnits = allUnits.filter(u => u.status === 'In Review');
  const manualUnits = allUnits.filter(u => u.status === 'Human Override');
  
  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  const [selectedReviewIds, setSelectedReviewIds] = useState<string[]>([]);
  const [showGenerator, setShowGenerator] = useState(false);
  const [selectedReviewUnit, setSelectedReviewUnit] = useState<ExecutionUnit | null>(null);

  const toggleSelect = (unitId: string) => {
    setSelectedUnits(prev => prev.includes(unitId) ? prev.filter(id => id !== unitId) : [...prev, unitId]);
  };

  const toggleReviewSelect = (unitId: string) => {
    setSelectedReviewIds(prev => prev.includes(unitId) ? prev.filter(id => id !== unitId) : [...prev, unitId]);
  };

  const handleDelegateSelected = () => {
    setShowGenerator(true);
  };

  const handleDelegateAll = () => {
    setSelectedUnits(readyUnits.map(u => u.unit_id));
    setShowGenerator(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Ready': return 'bg-slate-500/10 text-slate-500 border-slate-500/20';
      case 'Delegated': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'In Review': return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'Approved': return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      case 'Human Override': return 'bg-red-500/10 text-red-500 border-red-500/20';
      default: return 'bg-slate-500/10 text-slate-500 border-slate-500/20';
    }
  };

  const updateExecutionUnit = useBlueprintStore(s => s.updateExecutionUnit);

  const handleBulkApprove = () => {
    selectedReviewIds.forEach(id => {
      const unit = inReviewUnits.find(u => u.unit_id === id);
      if (unit) {
        updateExecutionUnit(id, {
          status: 'Approved',
          validation: {
            validated_by: 'System (Bulk)',
            validated_at: new Date().toISOString(),
            result: 'Approved',
            criteria_results: unit.agent_context?.validation_criteria.map(c => ({ criterion: c, passed: true })) || [],
            action_mode: 'Bulk'
          }
        });
      }
    });
    setSelectedReviewIds([]);
  };

  const handleBulkReject = () => {
    const note = prompt("Enter a rejection note for these units:");
    if (!note) return;

    selectedReviewIds.forEach(id => {
      const unit = inReviewUnits.find(u => u.unit_id === id);
      if (unit) {
        const currentCorrections = unit.agent_context?.phase_corrections || [];
        updateExecutionUnit(id, {
          status: 'Ready',
          agent_context: unit.agent_context ? {
            ...unit.agent_context,
            phase_corrections: [...currentCorrections, note]
          } : null,
          validation: {
            validated_by: 'System (Bulk)',
            validated_at: new Date().toISOString(),
            result: 'Rejected',
            rejection_note: note,
            criteria_results: unit.agent_context?.validation_criteria.map(c => ({ criterion: c, passed: false })) || [],
            action_mode: 'Bulk'
          }
        });
      }
    });
    setSelectedReviewIds([]);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold font-mono tracking-tight flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-500" /> DELEGATION QUEUE
          </h2>
          <p className="text-sm text-muted-foreground mt-1">Manage AI execution units and review generated outputs.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleDelegateSelected} disabled={selectedUnits.length === 0}>
            Delegate Selected ({selectedUnits.length})
          </Button>
          <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white" onClick={handleDelegateAll} disabled={readyUnits.length === 0}>
            Delegate All Ready ({readyUnits.length})
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Queue Column */}
        <Card className="col-span-1 shadow-sm border-slate-200">
          <CardHeader className="bg-slate-50/50 pb-3 border-b">
            <CardTitle className="text-sm flex items-center justify-between">
              <span className="flex items-center gap-2"><Clock className="w-4 h-4 text-slate-500" /> Queue ({readyUnits.length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-auto max-h-[600px]">
            <div className="divide-y">
              {readyUnits.map(unit => (
                <div key={unit.unit_id} className="p-3 hover:bg-slate-50 flex items-start gap-3">
                  <input type="checkbox" className="mt-1" checked={selectedUnits.includes(unit.unit_id)} onChange={() => toggleSelect(unit.unit_id)} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-[10px] text-muted-foreground">{unit.unit_id}</span>
                      <Badge variant="outline" className={`text-[9px] ${getStatusColor(unit.status)}`}>{unit.status}</Badge>
                    </div>
                    <div className="text-sm font-medium truncate">{unit.agent_context?.blueprint_snapshot.detail.name}</div>
                    <div className="text-[10px] text-muted-foreground mt-1 flex gap-2">
                      <span>{unit.domain}</span>
                      <span>Rev: {unit.agent_output?.revision_number || 0}</span>
                    </div>
                  </div>
                </div>
              ))}
              {readyUnits.length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">Queue is empty.</div>}
            </div>
          </CardContent>
        </Card>

        {/* Processing Column */}
        <Card className="col-span-1 shadow-sm border-blue-500/20">
          <CardHeader className="bg-blue-500/5 pb-3 border-b border-blue-500/10">
            <CardTitle className="text-sm flex items-center justify-between text-blue-600">
              <span className="flex items-center gap-2"><Play className="w-4 h-4" /> Delegated ({delegatedUnits.length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-auto max-h-[600px]">
            <div className="divide-y divide-blue-500/10">
              {delegatedUnits.map(unit => (
                <div key={unit.unit_id} className="p-3 bg-blue-50/30">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-[10px] text-blue-400">{unit.unit_id}</span>
                    <Badge variant="outline" className={`text-[9px] ${getStatusColor(unit.status)}`}>{unit.status}</Badge>
                  </div>
                  <div className="text-sm font-medium text-blue-900 truncate">{unit.agent_context?.blueprint_snapshot.detail.name}</div>
                  <div className="text-[10px] text-blue-600/70 mt-1 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Processing...
                  </div>
                </div>
              ))}
              {delegatedUnits.length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No active delegations.</div>}
            </div>
          </CardContent>
        </Card>

        {/* Review Column */}
        <Card className="col-span-1 shadow-sm border-amber-500/20">
          <CardHeader className="bg-amber-500/5 pb-3 border-b border-amber-500/10">
            <CardTitle className="text-sm flex items-center justify-between text-amber-600">
              <span className="flex items-center gap-2"><FileText className="w-4 h-4" /> In Review ({inReviewUnits.length})</span>
              {selectedReviewIds.length > 0 && (
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-emerald-600 hover:bg-emerald-100" onClick={handleBulkApprove}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-red-600 hover:bg-red-100" onClick={handleBulkReject}>
                    <XCircle className="w-3.5 h-3.5" />
                  </Button>
                </div>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-auto max-h-[600px]">
            <div className="divide-y divide-amber-500/10">
              {inReviewUnits.map(unit => (
                <div key={unit.unit_id} className="p-3 hover:bg-amber-50/50 group cursor-pointer flex items-start gap-3">
                  <input type="checkbox" className="mt-1" checked={selectedReviewIds.includes(unit.unit_id)} onChange={() => toggleReviewSelect(unit.unit_id)} />
                  <div className="flex-1 min-w-0" onClick={() => setSelectedReviewUnit(unit)}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-[10px] text-amber-500/70">{unit.unit_id}</span>
                    <Badge variant="outline" className={`text-[9px] ${getStatusColor(unit.status)}`}>{unit.status}</Badge>
                  </div>
                  <div className="text-sm font-medium text-amber-900 truncate group-hover:text-amber-700">{unit.agent_context?.blueprint_snapshot.detail.name}</div>
                  <div className="text-[10px] text-amber-600/70 mt-1 flex items-center justify-between">
                    <span>{unit.domain}</span>
                    <span className="flex items-center gap-1">Review <ArrowRight className="w-3 h-3" /></span>
                  </div>
                </div>
                </div>
              ))}
              {inReviewUnits.length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">Nothing to review.</div>}
            </div>
          </CardContent>
        </Card>
      </div>

      {manualUnits.length > 0 && (
        <Card className="border-red-500/20 shadow-sm">
          <CardHeader className="bg-red-500/5 pb-3 border-b border-red-500/10">
            <CardTitle className="text-sm flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-4 h-4" /> Requires Human Override ({manualUnits.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <p className="text-xs text-red-600/80 mb-3">These units have failed 3 revision attempts and require manual developer intervention.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {manualUnits.map(unit => (
                <div key={unit.unit_id} className="p-3 border border-red-500/20 rounded-md bg-white">
                  <div className="font-mono text-[10px] text-red-500 mb-1">{unit.unit_id}</div>
                  <div className="text-sm font-medium">{unit.agent_context?.blueprint_snapshot.detail.name}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {showGenerator && (
        <SolutionIntentAIGeneratorDialog 
          open={showGenerator} 
          onOpenChange={setShowGenerator} 
          units={allUnits.filter(u => selectedUnits.includes(u.unit_id))} 
          onComplete={() => {
            setShowGenerator(false);
            setSelectedUnits([]);
          }} 
        />
      )}

      {selectedReviewUnit && (
        <SolutionIntentReviewDialog
          open={!!selectedReviewUnit}
          onOpenChange={(val) => !val && setSelectedReviewUnit(null)}
          unit={selectedReviewUnit}
          onComplete={() => setSelectedReviewUnit(null)}
        />
      )}
    </div>
  );
}
