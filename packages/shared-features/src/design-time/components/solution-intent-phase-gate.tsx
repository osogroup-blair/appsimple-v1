import { useEffect, useState } from 'react';
import { useBlueprintStore } from '../store/blueprint-store';
import {
  Card, CardContent, CardHeader, CardTitle, Button, Badge, Textarea,
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle
} from '@appsimple/ui';
import {
  Lock, Unlock, CheckCircle2, ShieldAlert, Rocket, Cloud, Loader2,
  Database, LayoutTemplate, Zap, GitBranch, XCircle, Clock,
  Brain, ChevronDown, ChevronUp, Eye
} from 'lucide-react';
import { useAuth } from '../../core/providers/auth-provider';
import { toast } from 'sonner';
import { useRealtime } from '../../core/realtime/use-realtime';
import { PushRunViewer } from './push-run-viewer';
import * as BlueprintApi from '../api/blueprint-api';
import type { DeploymentPlanResult, PhasePushResult } from '../api/blueprint-api';

// ─── Types ────────────────────────────────────────────────────

interface LiveUnit {
  unitId: string;
  unitType: string;
  artifactName: string;
  status: 'running' | 'complete' | 'failed' | 'skipped';
  runtimeId?: string;
  error?: string;
  llmCalls: Array<{ purpose: string; model: string; durationMs?: number; done: boolean }>;
}

// ─── Unit status icon ─────────────────────────────────────────

function UnitStatusIcon({ status }: { status: LiveUnit['status'] }) {
  if (status === 'complete') return <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />;
  if (status === 'failed')   return <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />;
  if (status === 'skipped')  return <Clock className="w-4 h-4 text-slate-400 flex-shrink-0" />;
  return <Loader2 className="w-4 h-4 text-blue-400 animate-spin flex-shrink-0" />;
}

function UnitTypeIcon({ type }: { type: string }) {
  if (type === 'business_object') return <Database className="w-3.5 h-3.5 text-emerald-400" />;
  if (type === 'page')            return <LayoutTemplate className="w-3.5 h-3.5 text-indigo-400" />;
  if (type === 'flow_item')       return <GitBranch className="w-3.5 h-3.5 text-amber-400" />;
  return <Zap className="w-3.5 h-3.5 text-slate-400" />;
}

// ─── Main Component ───────────────────────────────────────────

export function SolutionIntentPhaseGate({ phaseId }: { phaseId: string }) {
  const { token, user } = useAuth();
  const project = useBlueprintStore(s => s.project)!;
  const activeBlueprintId = useBlueprintStore(s => s.activeBlueprintId);
  const setDemoValidation = useBlueprintStore(s => s.setDemoValidation);
  const setPhaseCompletionStatus = useBlueprintStore(s => s.setPhaseCompletionStatus);
  const setActivePhase = useBlueprintStore(s => s.setActivePhase);
  const pushPhaseToRuntime = useBlueprintStore(s => s.pushPhaseToRuntime);

  const si = project.solution_intent;
  const phase = si.phases.find(p => p.phase_id === phaseId);
  const allUnits = (si.execution_units || []).filter(u => u.phase_ref === phaseId);

  const totalUnits = allUnits.length;
  const approvedUnits = allUnits.filter(u => u.status === 'Approved').length;
  const isAllApproved = totalUnits > 0 && approvedUnits === totalUnits;

  const [demoNotes, setDemoNotes] = useState('');

  // Progress State
  const [publishing, setPublishing] = useState(false);
  const [progressLog, setProgressLog] = useState<Array<{ message: string; percent: number }>>([]);
  const [liveUnits, setLiveUnits] = useState<LiveUnit[]>([]);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [pushResult, setPushResult] = useState<PhasePushResult | null>(null);
  const [buildPlan, setBuildPlan] = useState<DeploymentPlanResult | null>(null);
  const [buildPlanLoading, setBuildPlanLoading] = useState(false);
  const [showRunViewer, setShowRunViewer] = useState(false);
  const [logExpanded, setLogExpanded] = useState(false);

  useEffect(() => {
    if (!token || !activeBlueprintId || !phaseId) return;
    let cancelled = false;
    setBuildPlanLoading(true);
    BlueprintApi.getPhasePushPlan(token, activeBlueprintId, phaseId)
      .then(plan => {
        if (!cancelled) setBuildPlan(plan);
      })
      .catch(() => {
        if (!cancelled) setBuildPlan(null);
      })
      .finally(() => {
        if (!cancelled) setBuildPlanLoading(false);
      });
    return () => { cancelled = true; };
  }, [token, activeBlueprintId, phaseId]);

  // ── WS Event Subscriptions ────────────────────────────────
  useRealtime({
    PUBLISH_PROGRESS: (data: { message: string; percent: number }) => {
      setProgressLog(prev => {
        if (prev.length > 0 && prev[prev.length - 1].message === data.message) return prev;
        return [...prev, data];
      });
    },
    PHASE_UNIT_START: (data: { unitId: string; unitType: string; artifactName: string; status?: string }) => {
      const isSkipped = data.status === 'SKIPPED';
      setLiveUnits(prev => {
        const exists = prev.find(u => u.unitId === data.unitId);
        if (exists) return prev;
        return [...prev, {
          unitId: data.unitId,
          unitType: data.unitType,
          artifactName: data.artifactName,
          status: isSkipped ? 'skipped' : 'running',
          llmCalls: [],
        }];
      });
    },
    PHASE_UNIT_COMPLETE: (data: { unitId: string; runtimeId?: string }) => {
      setLiveUnits(prev => prev.map(u =>
        u.unitId === data.unitId ? { ...u, status: 'complete', runtimeId: data.runtimeId } : u
      ));
    },
    PHASE_UNIT_FAILED: (data: { unitId: string; error?: string }) => {
      setLiveUnits(prev => prev.map(u =>
        u.unitId === data.unitId ? { ...u, status: 'failed', error: data.error } : u
      ));
    },
    PHASE_LLM_CALL: (data: { unitId: string; purpose: string; model: string; durationMs?: number; done: boolean }) => {
      setLiveUnits(prev => prev.map(u => {
        if (u.unitId !== data.unitId) return u;
        const existing = u.llmCalls.find(c => c.purpose === data.purpose && !c.done);
        if (existing) {
          return { ...u, llmCalls: u.llmCalls.map(c =>
            c === existing ? { ...c, durationMs: data.durationMs, done: data.done } : c
          )};
        }
        return { ...u, llmCalls: [...u.llmCalls, { purpose: data.purpose, model: data.model, done: data.done }] };
      }));
    },
  });

  if (!phase) return null;

  const handleValidateDemo = (passed: boolean) => {
    if (!passed && !demoNotes.trim()) {
      alert('Please provide demo failure notes.');
      return;
    }
    setDemoValidation(phaseId, passed, user?.email || 'System', demoNotes);
    if (!passed) setPhaseCompletionStatus(phaseId, 'Blocked');
  };

  const handleCompletePhase = () => {
    setPhaseCompletionStatus(phaseId, 'Complete');
    const currentIdx = si.phases.findIndex(p => p.phase_id === phaseId);
    if (currentIdx < si.phases.length - 1) {
      setActivePhase(si.phases[currentIdx + 1].phase_id);
      setPhaseCompletionStatus(si.phases[currentIdx + 1].phase_id, 'In Progress');
    }
  };

  const handlePushPhase = async () => {
    setPublishing(true);
    setProgressLog([]);
    setLiveUnits([]);
    setShowProgressModal(true);
    setPushResult(null);
    try {
      const res = await pushPhaseToRuntime(phaseId);
      if (res?.success && res.status !== 'NOOP') {
        setPushResult(res);
        toast.success('Phase Built', {
          description: `${res.pagesCreated} pages and ${res.workflowsCreated} workflow items were built.`
        });
        handleCompletePhase();
      } else if (res) {
        setPushResult(res);
        toast.warning(res.status === 'NOOP' ? 'No Buildable Phase Assets' : 'Phase Build Incomplete', {
          description: res.message || 'Review the build run before completing this phase.'
        });
      }
    } catch (err: any) {
      toast.error('Failed to Build Phase', { description: err.message || 'An error occurred during provisioning.' });
    } finally {
      setPublishing(false);
    }
  };

  const isDemoPassed = phase.demo_passed === true;
  const currentPercent = progressLog.length > 0 ? progressLog[progressLog.length - 1].percent : 0;
  const currentMessage = progressLog.length > 0 ? progressLog[progressLog.length - 1].message : 'Initializing...';

  return (
    <Card className={`border shadow-sm mb-6 ${phase.completion_status === 'Complete' ? 'border-emerald-500/50 bg-emerald-50/10' : 'border-indigo-500/20'}`}>
      <CardHeader className="pb-3 border-b bg-slate-50/50">
        <CardTitle className="text-sm flex items-center justify-between">
          <span className="flex items-center gap-2">
            {phase.completion_status === 'Complete'
              ? <Unlock className="w-4 h-4 text-emerald-500" />
              : <Lock className="w-4 h-4 text-indigo-500" />}
            Phase Gate &amp; Demo Validation
          </span>
          <Badge variant="outline" className={phase.completion_status === 'Complete' ? 'text-emerald-600 bg-emerald-100/50' : ''}>
            {phase.completion_status || 'In Progress'}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-5 space-y-4">

        {/* Step 1: Unit Approval */}
        <div className="flex items-start gap-4">
          <div className={`mt-1 flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${isAllApproved ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-semibold">1. Execution Unit Sign-off</h4>
            <p className="text-xs text-muted-foreground mt-0.5">All delegated AI execution units must be approved by an architect.</p>
            <div className="mt-2 text-xs font-mono">
              <span className={isAllApproved ? 'text-emerald-600' : 'text-amber-600'}>{approvedUnits} / {totalUnits}</span> Units Approved
            </div>
          </div>
        </div>

        {/* Step 2: Demo Validation */}
        <div className={`flex items-start gap-4 pt-4 border-t ${!isAllApproved ? 'opacity-50 pointer-events-none' : ''}`}>
          <div className={`mt-1 flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${isDemoPassed ? 'bg-emerald-100 text-emerald-600' : 'bg-indigo-100 text-indigo-600'}`}>
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div className="flex-1 space-y-3">
            <div>
              <h4 className="text-sm font-semibold">2. Demo Validation</h4>
              <p className="text-xs text-muted-foreground mt-0.5">Record the outcome of the phase completion demo.</p>
            </div>
            {phase.completion_status !== 'Complete' && (
              <div className="space-y-3">
                <Textarea
                  placeholder="Demo feedback or failure notes..."
                  value={demoNotes}
                  onChange={e => setDemoNotes(e.target.value)}
                  className="min-h-[80px] text-sm"
                />
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleValidateDemo(false)} className="text-red-600 hover:text-red-700 hover:bg-red-50">
                    Fail Demo
                  </Button>
                  <Button size="sm" onClick={() => handleValidateDemo(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                    Approve Demo
                  </Button>
                </div>
              </div>
            )}
            {phase.demo_validated_at && (
              <div className="text-xs bg-slate-50 p-3 rounded-md border space-y-1">
                <div><span className="font-semibold">Result:</span> <span className={phase.demo_passed ? 'text-emerald-600' : 'text-red-600'}>{phase.demo_passed ? 'Passed' : 'Failed'}</span></div>
                <div><span className="font-semibold">Validated By:</span> {phase.demo_validated_by}</div>
                {phase.demo_notes && <div><span className="font-semibold">Notes:</span> {phase.demo_notes}</div>}
              </div>
            )}
          </div>
        </div>

        {/* Step 3: Phase Push */}
        <div className={`flex items-start gap-4 pt-4 border-t ${!isDemoPassed ? 'opacity-50 pointer-events-none' : ''}`}>
          <div className={`mt-1 flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${phase.completion_status === 'Complete' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
            <Rocket className="w-4 h-4" />
          </div>
          <div className="flex-1 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold">3. Build Phase Assets</h4>
                <p className="text-xs text-muted-foreground mt-0.5">Build this phase's pages and non-state workflow items from the active foundation.</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {buildPlanLoading ? (
                    <Badge variant="outline" className="gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Loading build plan</Badge>
                  ) : buildPlan ? (
                    <>
                      <Badge variant="secondary">{buildPlan.counts.pages || 0} Pages</Badge>
                      <Badge variant="secondary">{buildPlan.counts.flowItems || 0} Workflow Items</Badge>
                      {!buildPlan.canBuild && <Badge variant="outline">No buildable assets</Badge>}
                    </>
                  ) : null}
                </div>
              </div>
              {phase.completion_status !== 'Complete' && (
                <Button size="sm" onClick={handlePushPhase} disabled={publishing || buildPlanLoading || buildPlan?.canBuild === false} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
                  <Rocket className="w-4 h-4" /> Build Phase
                </Button>
              )}
            </div>

            {/* Post-Push Summary */}
            {phase.completion_status === 'Complete' && pushResult && (
              <div className="bg-emerald-50 border border-emerald-100 rounded-md p-3">
                <div className="text-xs font-semibold text-emerald-800 mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Phase Built Successfully
                  </div>
                  {pushResult.runId && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-6 text-xs gap-1"
                      onClick={() => setShowRunViewer(true)}
                    >
                      <Eye className="w-3 h-3" /> View Push Run
                    </Button>
                  )}
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <div className="bg-white rounded p-2 flex items-center gap-2 border">
                    <Database className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-mono">{pushResult.schemasCreated} Objects</span>
                  </div>
                  <div className="bg-white rounded p-2 flex items-center gap-2 border">
                    <LayoutTemplate className="w-4 h-4 text-indigo-600" />
                    <span className="text-xs font-mono">{pushResult.pagesCreated} Pages</span>
                  </div>
                  <div className="bg-white rounded p-2 flex items-center gap-2 border">
                    <Zap className="w-4 h-4 text-amber-600" />
                    <span className="text-xs font-mono">{pushResult.workflowsCreated} Workflows</span>
                  </div>
                  <div className="bg-white rounded p-2 flex items-center gap-2 border">
                    <Brain className="w-4 h-4 text-blue-600" />
                    <span className="text-xs font-mono">{pushResult.seedTemplates} Seeded</span>
                  </div>
                </div>
              </div>
            )}

            {/* Push Run Viewer */}
            {showRunViewer && pushResult?.runId && (
              <PushRunViewer
                blueprintId={project.project_id}
                runId={pushResult.runId}
                onClose={() => setShowRunViewer(false)}
              />
            )}
          </div>
        </div>
      </CardContent>

      {/* ── PUSH PROGRESS MODAL ─────────────────────────────── */}
      <Dialog open={showProgressModal} onOpenChange={(open) => {
        if (!publishing) setShowProgressModal(open);
      }}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Cloud className="w-5 h-5 text-indigo-500" />
              Building Phase {phaseId}
            </DialogTitle>
            <DialogDescription>
              Materializing approved pages and workflow items into the active environment — unit by unit.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto py-4 space-y-4">
            {/* Progress bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm font-medium">
                <span className="text-indigo-600 text-xs">{currentMessage}</span>
                <span className="text-muted-foreground text-xs">{currentPercent}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border">
                <div
                  className="bg-indigo-600 h-2 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${currentPercent}%` }}
                />
              </div>
            </div>

            {/* Live unit list */}
            {liveUnits.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Units</div>
                {liveUnits.map(unit => (
                  <div key={unit.unitId} className="flex items-start gap-2.5 bg-slate-50 border border-slate-100 rounded-md px-3 py-2">
                    <UnitStatusIcon status={unit.status} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <UnitTypeIcon type={unit.unitType} />
                        <span className="text-xs font-medium text-slate-700 truncate">{unit.artifactName}</span>
                      </div>
                      {/* LLM calls */}
                      {unit.llmCalls.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {unit.llmCalls.map((call, i) => (
                            <div key={i} className={`flex items-center gap-1 text-xs px-1.5 py-0.5 rounded border ${call.done ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-blue-50 border-blue-200 text-blue-600'}`}>
                              <Brain className="w-2.5 h-2.5" />
                              {call.purpose}
                              {call.done && call.durationMs && <span className="text-slate-400">{(call.durationMs / 1000).toFixed(1)}s</span>}
                              {!call.done && <Loader2 className="w-2.5 h-2.5 animate-spin" />}
                            </div>
                          ))}
                        </div>
                      )}
                      {unit.error && (
                        <div className="mt-1 text-xs text-red-500 truncate">{unit.error}</div>
                      )}
                    </div>
                    <div className="flex-shrink-0">
                      {unit.status === 'complete' && unit.runtimeId && (
                        <span className="text-xs font-mono text-slate-400">{unit.runtimeId.substring(0, 8)}…</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Terminal log */}
            <div>
              <button
                className="flex items-center gap-1 text-xs text-slate-500 mb-1 hover:text-slate-700"
                onClick={() => setLogExpanded(v => !v)}
              >
                {logExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                Terminal Log ({progressLog.length} entries)
              </button>
              {logExpanded && (
                <div className="bg-slate-900 rounded-md p-3 max-h-36 overflow-y-auto space-y-1.5 font-mono text-xs">
                  {progressLog.length === 0 && (
                    <div className="text-slate-500 flex items-center gap-2">
                      <Loader2 className="w-3 h-3 animate-spin" /> Waiting for server...
                    </div>
                  )}
                  {progressLog.map((log, i) => (
                    <div key={i} className="flex items-start gap-2 animate-in slide-in-from-bottom-2">
                      <span className="text-emerald-400 mt-0.5">❯</span>
                      <span className={i === progressLog.length - 1 && publishing ? 'text-white' : 'text-slate-400'}>
                        {log.message}
                      </span>
                    </div>
                  ))}
                  {publishing && progressLog.length > 0 && (
                    <div className="flex items-center gap-2 text-slate-500 pl-4 pt-1">
                      <Loader2 className="w-3 h-3 animate-spin" /> Processing...
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Completion */}
            {!publishing && currentPercent === 100 && (
              <div className="flex items-center gap-2 text-emerald-600 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4" /> Build Complete!
              </div>
            )}
          </div>

          <div className="flex justify-end pt-2 border-t">
            <Button variant="outline" onClick={() => setShowProgressModal(false)} disabled={publishing}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
