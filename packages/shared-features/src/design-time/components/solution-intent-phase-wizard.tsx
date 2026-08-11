import { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, Button, Badge, Card, CardContent } from '@appsimple/ui';
import { Wand2, Loader2, CheckCircle2, ChevronRight, AlertTriangle, Rocket } from 'lucide-react';
import { useBlueprintStore } from '../store/blueprint-store';
import { useAuth } from '../../core/providers/auth-provider';

type WizardStep = 1 | 2 | 3 | 4;

interface GeneratedPhase {
  phase_id: string;
  name: string;
  summary: string;
  goals: string[];
  objectives: string[];
  capability_refs: string[];
}

interface DetailMap {
  [detail_id: string]: string; // → phase_id
}

interface FunctionMap {
  [function_id: string]: string; // → phase_id
}

export function SolutionIntentPhaseWizard({ open, onClose }: { open: boolean; onClose: () => void }) {
  const project = useBlueprintStore(s => s.project);
  const store = useBlueprintStore();
  const { token } = useAuth();
  const [step, setStep] = useState<WizardStep>(1);
  const [phaseHint, setPhaseHint] = useState(4);
  const [phases, setPhases] = useState<GeneratedPhase[]>([]);
  const [detailMap, setDetailMap] = useState<DetailMap>({});
  const [funcMap, setFuncMap] = useState<FunctionMap>({});
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const addLog = (msg: string) => setLog(p => [...p, msg]);

  const stats = useMemo(() => {
    if (!project) return null;
    const s = project.strategy;
    const l1 = Object.values(s.capabilities).flat().length;
    const l2 = Object.values(s.functions).flat().length;
    const l3 = Object.values(s.details).flat().length;
    const phases = project.solution_intent.phases.length;
    return { l1, l2, l3, phases };
  }, [project]);

  const handleClose = () => {
    setStep(1); setPhases([]); setDetailMap({}); setFuncMap({});
    setLog([]); setBusy(false); setError('');
    onClose();
  };

  async function callAi(prompt: string): Promise<string> {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ agentId: 'blueprint-architect', message: prompt }),
    });
    const data = await res.json();
    return data.text?.trim() ?? '';
  }

  function parseJson<T>(raw: string): T {
    const clean = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/g, '').trim();
    return JSON.parse(clean) as T;
  }

  async function handleGeneratePhases() {
    if (!project) return;
    setBusy(true); setError(''); setLog([]);
    try {
      addLog('Analysing strategy context…');
      const s = project.strategy;
      const caps = Object.values(s.capabilities).flat().map((c: any) => ({ id: c.capability_id, name: c.name, domain: c.domain }));
      const prompt = `You are a solution architect. Given this blueprint strategy, generate exactly ${phaseHint} delivery phases.
Strategy caps: ${JSON.stringify(caps)}
Problem: ${s.problem_statement}
Solution: ${s.solution_statement}

Return ONLY a JSON array (no markdown) where each item has:
{ "phase_id": "PH-0N", "name": string, "summary": string, "goals": string[], "objectives": string[], "capability_refs": string[] }

Assign every capability_id to exactly one phase. Use PH-01, PH-02, etc.`;
      addLog('Calling AI to generate phases…');
      const raw = await callAi(prompt);
      const generated = parseJson<GeneratedPhase[]>(raw);
      setPhases(generated);
      addLog(`✓ Generated ${generated.length} phases.`);
      setStep(2);
    } catch (e: any) {
      setError(e.message || 'Failed to generate phases');
    } finally { setBusy(false); }
  }

  async function handleMapDetails() {
    if (!project) return;
    setBusy(true); setError('');
    try {
      addLog('Building detail + function lists…');
      const s = project.strategy;
      const allDetails = [
        ...s.details.user_stories.map((d: any) => ({ id: d.detail_id, name: d.name, fn: d.function_ref })),
        ...s.details.agent_tools.map((d: any) => ({ id: d.detail_id, name: d.name, fn: d.function_ref })),
        ...s.details.workflow_actions.map((d: any) => ({ id: d.detail_id, name: d.name, fn: d.function_ref })),
        ...s.details.specs.map((d: any) => ({ id: d.detail_id, name: d.name, fn: d.function_ref })),
        ...((s.details as any).configurations ?? []).map((d: any) => ({ id: d.detail_id, name: d.name, fn: d.function_ref })),
      ];
      const allFuncs = [
        ...s.functions.use_cases.map((f: any) => ({ id: f.function_id, name: f.name, cap: f.capability_ref })),
        ...s.functions.skills.map((f: any) => ({ id: f.function_id, name: f.name, cap: f.capability_ref })),
        ...s.functions.workflow_steps.map((f: any) => ({ id: f.function_id, name: f.name, cap: f.capability_ref })),
        ...s.functions.systems.map((f: any) => ({ id: f.function_id, name: f.name, cap: f.capability_ref })),
        ...((s.functions as any).subsystems ?? []).map((f: any) => ({ id: f.function_id, name: f.name, cap: f.capability_ref })),
      ];

      const phaseNames = phases.map(p => ({ id: p.phase_id, name: p.name, caps: p.capability_refs }));

      const fPrompt = `Assign each L2 function to its best-fit phase based on its parent capability.
Phases (id, name, capability_refs): ${JSON.stringify(phaseNames)}
Functions (id, name, capability_ref): ${JSON.stringify(allFuncs)}
Return ONLY a JSON object mapping function_id → phase_id. No markdown.`;

      addLog('Mapping L2 functions to phases…');
      const fRaw = await callAi(fPrompt);
      const fm = parseJson<FunctionMap>(fRaw);
      setFuncMap(fm);
      addLog(`✓ Mapped ${Object.keys(fm).length} functions.`);

      const dPrompt = `Assign each L3 detail to its best-fit phase based on its parent function's phase.
Function→Phase map: ${JSON.stringify(fm)}
Details (id, name, function_ref): ${JSON.stringify(allDetails)}
Return ONLY a JSON object mapping detail_id → phase_id. No markdown.`;

      addLog('Mapping L3 details to phases…');
      const dRaw = await callAi(dPrompt);
      const dm = parseJson<DetailMap>(dRaw);
      setDetailMap(dm);
      addLog(`✓ Mapped ${Object.keys(dm).length} details.`);
      setStep(3);
    } catch (e: any) {
      setError(e.message || 'Failed to map details');
    } finally { setBusy(false); }
  }

  function handleCommit() {
    if (!project) return;
    const s = project.strategy;

    // 1. Replace phases in solution_intent atomically
    const builtPhases = phases.map(p => ({
      phase_id: p.phase_id,
      name: p.name,
      summary: p.summary,
      goals: p.goals,
      objectives: p.objectives,
      demo_refs: [] as string[],
      capability_refs: p.capability_refs,
      flow_item_refs: [] as string[],
      dependency_refs: [] as string[],
      completion_status: 'Planned' as const,
    }));
    store.replacePhasePlan(builtPhases, builtPhases[0]?.phase_id ?? '');

    // 2. Update L1 capabilities
    const capPhaseMap: Record<string, string> = {};
    phases.forEach(ph => ph.capability_refs.forEach(cid => { capPhaseMap[cid] = ph.phase_id; }));

    s.capabilities.experiences.forEach((c: any) => { if (capPhaseMap[c.capability_id]) store.updateL1Experience(c.capability_id, { phase_ref_id: [capPhaseMap[c.capability_id]] }); });
    s.capabilities.agents.forEach((c: any) => { if (capPhaseMap[c.capability_id]) store.updateL1Agent(c.capability_id, { phase_ref_id: [capPhaseMap[c.capability_id]] }); });
    s.capabilities.workflows.forEach((c: any) => { if (capPhaseMap[c.capability_id]) store.updateL1Workflow(c.capability_id, { phase_ref_id: [capPhaseMap[c.capability_id]] }); });
    s.capabilities.integrations.forEach((c: any) => { if (capPhaseMap[c.capability_id]) store.updateL1Integration(c.capability_id, { phase_ref_id: [capPhaseMap[c.capability_id]] }); });
    ((s.capabilities as any).foundations ?? []).forEach((c: any) => { if (capPhaseMap[c.capability_id]) (store as any).updateL1Foundation?.(c.capability_id, { phase_ref_id: [capPhaseMap[c.capability_id]] }); });

    // 3. Update L2 functions
    s.functions.use_cases.forEach((f: any) => { if (funcMap[f.function_id]) store.updateL2UseCase(f.function_id, { phase_ref_id: [funcMap[f.function_id]] }); });
    s.functions.skills.forEach((f: any) => { if (funcMap[f.function_id]) store.updateL2Skill(f.function_id, { phase_ref_id: [funcMap[f.function_id]] }); });
    s.functions.workflow_steps.forEach((f: any) => { if (funcMap[f.function_id]) store.updateL2WorkflowStep(f.function_id, { phase_ref_id: [funcMap[f.function_id]] }); });
    s.functions.systems.forEach((f: any) => { if (funcMap[f.function_id]) store.updateL2System(f.function_id, { phase_ref_id: [funcMap[f.function_id]] }); });
    ((s.functions as any).subsystems ?? []).forEach((f: any) => { if (funcMap[f.function_id]) (store as any).updateL2Subsystem?.(f.function_id, { phase_ref_id: [funcMap[f.function_id]] }); });

    // 4. Update L3 details
    s.details.user_stories.forEach((d: any) => { if (detailMap[d.detail_id]) store.updateL3UserStory(d.detail_id, { phase_ref: detailMap[d.detail_id] }); });
    s.details.agent_tools.forEach((d: any) => { if (detailMap[d.detail_id]) store.updateL3AgentTool(d.detail_id, { phase_ref: detailMap[d.detail_id] }); });
    s.details.workflow_actions.forEach((d: any) => { if (detailMap[d.detail_id]) store.updateL3WorkflowAction(d.detail_id, { phase_ref: detailMap[d.detail_id] }); });
    s.details.specs.forEach((d: any) => { if (detailMap[d.detail_id]) store.updateL3Endpoint(d.detail_id, { phase_ref: detailMap[d.detail_id] }); });
    ((s.details as any).configurations ?? []).forEach((d: any) => { if (detailMap[d.detail_id]) (store as any).updateL3ConfigStep?.(d.detail_id, { phase_ref: detailMap[d.detail_id] }); });

    setStep(4);
  }

  if (!project) return null;

  return (
    <Dialog open={open} onOpenChange={o => { if (!o) handleClose(); }}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 px-6 py-5 rounded-t-lg">
          <DialogHeader>
            <DialogTitle className="text-white text-xl font-bold flex items-center gap-2">
              <Wand2 className="w-5 h-5" /> Solution Intent Phase Wizard
            </DialogTitle>
            <DialogDescription className="text-emerald-100 text-sm">
              AI-orchestrated phase generation — creates all phases and maps every detail to its phase.
            </DialogDescription>
          </DialogHeader>
          {/* Step pills */}
          <div className="flex items-center gap-2 mt-4">
            {(['Analyse', 'Phases', 'Map', 'Done'] as const).map((label, i) => (
              <div key={label} className="flex items-center gap-1">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border-2 ${step > i + 1 ? 'bg-white text-emerald-700 border-white' : step === i + 1 ? 'bg-emerald-500 text-white border-white' : 'bg-transparent text-emerald-200 border-emerald-400'}`}>
                  {step > i + 1 ? '✓' : i + 1}
                </div>
                <span className={`text-xs font-medium ${step === i + 1 ? 'text-white' : 'text-emerald-300'}`}>{label}</span>
                {i < 3 && <ChevronRight className="w-3 h-3 text-emerald-400" />}
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> {error}
            </div>
          )}

          {/* STEP 1 — Analyse */}
          {step === 1 && stats && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Review the blueprint readiness then confirm how many phases to generate.</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'L1 Capabilities', value: stats.l1, color: 'text-violet-600' },
                  { label: 'L2 Functions', value: stats.l2, color: 'text-blue-600' },
                  { label: 'L3 Details', value: stats.l3, color: 'text-emerald-600' },
                  { label: 'Existing Phases', value: stats.phases, color: stats.phases > 0 ? 'text-amber-600' : 'text-muted-foreground' },
                ].map(s => (
                  <Card key={s.label} className="border shadow-sm">
                    <CardContent className="p-4 text-center">
                      <p className={`text-2xl font-bold font-mono ${s.color}`}>{s.value}</p>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5">{s.label}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
              {stats.phases > 0 && (
                <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span><strong>{stats.phases} existing phases</strong> will be replaced. All L1/L2/L3 phase assignments will be rebuilt.</span>
                </div>
              )}
              <div className="flex items-center gap-3 p-4 bg-muted/30 rounded-lg border">
                <label className="text-sm font-semibold text-muted-foreground whitespace-nowrap">Target Phase Count:</label>
                <input
                  type="number" min={2} max={12} value={phaseHint}
                  onChange={e => setPhaseHint(Number(e.target.value))}
                  className="w-20 h-9 rounded-md border bg-background px-3 text-sm font-mono text-center focus:ring-1 focus:ring-emerald-500 outline-none"
                />
                <p className="text-xs text-muted-foreground">The AI will generate this many delivery phases.</p>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={handleClose}>Cancel</Button>
                <Button onClick={handleGeneratePhases} disabled={busy} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white">
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                  Confirm &amp; Generate Phases
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2 — Show generated phases, then map details */}
          {step === 2 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Phases generated. Review them, then proceed to map all L2 functions and L3 details.</p>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {phases.map(ph => (
                  <Card key={ph.phase_id} className="border shadow-sm">
                    <CardContent className="p-4 space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-emerald-500 text-white text-xs font-mono">{ph.phase_id}</Badge>
                        <span className="font-semibold text-sm">{ph.name}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{ph.summary}</p>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {ph.capability_refs.map(c => (
                          <Badge key={c} variant="outline" className="text-[9px] font-mono">{c}</Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              {log.length > 0 && (
                <div className="bg-slate-900 rounded-md p-3 font-mono text-xs space-y-1 max-h-28 overflow-y-auto">
                  {log.map((l, i) => <div key={i} className="text-emerald-400">{l}</div>)}
                </div>
              )}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setStep(1)}>← Back</Button>
                <Button onClick={handleMapDetails} disabled={busy} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white">
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ChevronRight className="w-4 h-4" />}
                  Map Details to Phases
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3 — Preview & Commit */}
          {step === 3 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">All details have been mapped. Review the phase summary then commit to the blueprint store.</p>
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {phases.map(ph => {
                  const fnCount = Object.values(funcMap).filter(v => v === ph.phase_id).length;
                  const dtCount = Object.values(detailMap).filter(v => v === ph.phase_id).length;
                  return (
                    <Card key={ph.phase_id} className="border shadow-sm">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge className="bg-emerald-500 text-white text-xs font-mono">{ph.phase_id}</Badge>
                            <span className="font-semibold text-sm">{ph.name}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
                            <span>{ph.capability_refs.length} L1</span>
                            <span>{fnCount} L2</span>
                            <span>{dtCount} L3</span>
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{ph.summary}</p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
              {log.length > 0 && (
                <div className="bg-slate-900 rounded-md p-3 font-mono text-xs space-y-1 max-h-28 overflow-y-auto">
                  {log.map((l, i) => <div key={i} className="text-emerald-400">{l}</div>)}
                </div>
              )}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setStep(2)}>← Back</Button>
                <Button onClick={handleCommit} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white">
                  <Rocket className="w-4 h-4" /> Commit Solution Intent
                </Button>
              </div>
            </div>
          )}

          {/* STEP 4 — Done */}
          {step === 4 && (
            <div className="flex flex-col items-center gap-4 py-6 text-center">
              <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-emerald-600">Solution Intent Ready!</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {phases.length} phases created · {Object.keys(funcMap).length} functions mapped · {Object.keys(detailMap).length} details assigned.
                </p>
              </div>
              <Button onClick={handleClose} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
                <ChevronRight className="w-4 h-4" /> View Solution Intent
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
