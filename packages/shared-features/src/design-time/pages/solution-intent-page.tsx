import { useState, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useBlueprintStore } from '../store/blueprint-store';
import { Card, CardContent, CardHeader, CardTitle, Button, Badge } from '@appsimple/ui';
import {
  Wrench, ChevronLeft, ChevronRight, Users, Zap, Workflow, Shield,
  CheckCircle2, Play, FileText, ChevronDown,
  TestTube, Clock, XCircle, Globe,
  LayoutDashboard, Wand2,
} from 'lucide-react';
import { SolutionIntentPhaseWizard } from '../components/solution-intent-phase-wizard';
import type {
  L3UserStory, L3AgentTool, L3WorkflowAction,
  L3Spec, L3TestCase, L3Detail,
} from '../types/design-time-project';
import type { AcceptanceCriteria, Phase } from '../types/design-time-project';
import { useAnchorScroll, getEntityAnchorId } from '../utils/anchor-utils';
import { ContextHeader } from '../components/context-header';
import { analyzeSolutionIntentReadiness } from '../utils/solution-intent-analyzer';
import { SolutionIntentPlanner } from '../components/solution-intent-planner';
import { SolutionIntentDelegationQueue } from '../components/solution-intent-delegation-queue';
import { SolutionIntentPhaseGate } from '../components/solution-intent-phase-gate';
import { SolutionIntentRuntimeIssues } from '../components/solution-intent-runtime-issues';


// ═══════════════════════════════════════════════════════════════
// Constants
// ═══════════════════════════════════════════════════════════════

const STATUS_COLORS: Record<string, string> = {
  'Planned':     'bg-slate-500/15 text-slate-400 border-slate-500/30',
  'In Progress': 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  'Done':        'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  'Blocked':     'bg-red-500/15 text-red-400 border-red-500/30',
  'Deprecated':  'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
};

const PRIORITY_COLORS: Record<string, string> = {
  'Must':   'bg-red-500/15 text-red-400',
  'Should': 'bg-amber-500/15 text-amber-400',
  'Could':  'bg-blue-500/15 text-blue-400',
  'Wont':   'bg-zinc-500/15 text-zinc-400',
};

const TEST_STATUS_ICON: Record<string, React.ReactNode> = {
  'Pass':       <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />,
  'Fail':       <XCircle className="w-3.5 h-3.5 text-red-400" />,
  'Not Tested': <Clock className="w-3.5 h-3.5 text-amber-400" />,
};

const TEST_STATUS_COLORS: Record<string, string> = {
  'Pass':       'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  'Fail':       'bg-red-500/15 text-red-400 border-red-500/30',
  'Not Tested': 'bg-amber-500/15 text-amber-400 border-amber-500/30',
};


// ═══════════════════════════════════════════════════════════════
// Shared Hooks
// ═══════════════════════════════════════════════════════════════

function useFunctionLookup() {
  const project = useBlueprintStore(s => s.project);
  return useMemo(() => {
    if (!project) return new Map<string, string>();
    const map = new Map<string, string>();
    const fns = project.strategy.functions;
    for (const uc of fns.use_cases) map.set(uc.function_id, uc.name);
    for (const sk of fns.skills) map.set(sk.function_id, sk.name);
    for (const ws of fns.workflow_steps) map.set(ws.function_id, ws.name);
    for (const sys of fns.systems) map.set(sys.function_id, sys.name);
    return map;
  }, [project]);
}


// ═══════════════════════════════════════════════════════════════
// Phase stats helpers
// ═══════════════════════════════════════════════════════════════

interface PhaseStats {
  stories: L3UserStory[];
  agentTools: L3AgentTool[];
  workflowActions: L3WorkflowAction[];
  specs: L3Spec[];
  testCases: L3TestCase[];
  pages: Array<{ page_id: string; name: string; purpose: string; dev_link: string; qa_link: string; prod_link: string; linked_user_stories: Array<{ detail_ref_id: string }> }>;
  storiesDone: number;
  storiesTotal: number;
  acPassed: number;
  acTotal: number;
  testsPassed: number;
  testsTotal: number;
  pagesCount: number;
  progressPct: number;
}

function usePhaseStats(phaseId: string): PhaseStats | null {
  const project = useBlueprintStore(s => s.project);
  return useMemo(() => {
    if (!project) return null;
    const si = project.solution_intent;

    const stories = project.strategy.details.user_stories.filter(s => s.phase_ref === phaseId);
    const agentTools = project.strategy.details.agent_tools.filter(t => t.phase_ref === phaseId);
    const workflowActions = project.strategy.details.workflow_actions.filter(w => w.phase_ref === phaseId);
    const specs = project.strategy.details.specs.filter(e => e.phase_ref === phaseId);

    // All L3 details for this phase
    const allDetails: L3Detail[] = [...stories, ...agentTools, ...workflowActions, ...specs];
    const functionRefs = new Set(allDetails.map(d => d.function_ref));

    // Test cases whose parent function is in this phase
    const testCases = si.test_cases.filter(tc => functionRefs.has(tc.function_ref));

    // Pages from L2 use cases that have stories in this phase
    const storyFuncRefs = new Set(stories.map(s => s.function_ref));
    const funcArr = [
      ...project.strategy.functions.use_cases,
      ...project.strategy.functions.skills,
      ...project.strategy.functions.workflow_steps,
      ...project.strategy.functions.systems,
    ];
    const pages = funcArr
      .filter(f => storyFuncRefs.has(f.function_id))
      .flatMap(f => (f as any).pages || []);

    const storiesDone = stories.filter(s => s.status === 'Done').length;
    const acTotal = allDetails.reduce((sum, d) => sum + d.acceptance_criteria.length, 0);
    const acPassed = allDetails.reduce((sum, d) => sum + d.acceptance_criteria.filter(ac => ac.status === 'Pass').length, 0);
    const testsPassed = testCases.filter(t => t.status === 'Pass').length;

    // Progress = weighted: 40% story completion, 30% AC pass, 30% test pass
    const storyPct = stories.length > 0 ? (storiesDone / stories.length) * 100 : 100;
    const acPct = acTotal > 0 ? (acPassed / acTotal) * 100 : 100;
    const testPct = testCases.length > 0 ? (testsPassed / testCases.length) * 100 : 100;
    const progressPct = allDetails.length === 0 ? 0 : Math.round(storyPct * 0.4 + acPct * 0.3 + testPct * 0.3);

    return {
      stories, agentTools, workflowActions, specs, testCases, pages,
      storiesDone, storiesTotal: stories.length,
      acPassed, acTotal, testsPassed, testsTotal: testCases.length,
      pagesCount: pages.length, progressPct,
    };
  }, [project, phaseId]);
}


// ═══════════════════════════════════════════════════════════════
// MAIN PAGE — Route-based mode switching
// ═══════════════════════════════════════════════════════════════

export function SolutionIntentPage() {
  const { phaseId } = useParams<{ phaseId?: string }>();
  const project = useBlueprintStore(state => state.project);
  const activeVersionStatus = useBlueprintStore(state => state.activeVersionStatus);

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-muted-foreground">No project loaded. <Link to="/admin/design-time" className="text-indigo-500 underline">Return to Hub</Link></p>
      </div>
    );
  }

  const readiness = analyzeSolutionIntentReadiness(project);
  if (!readiness.isReady) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] p-6">
        <Card className="max-w-lg border-red-500/30 shadow-md">
          <CardHeader className="bg-red-500/5 pb-4 border-b">
            <CardTitle className="text-red-500 flex items-center gap-2">
              <Shield className="w-5 h-5" /> Solution Intent Blocked
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <p className="text-sm text-foreground">The Solution Intent layer is locked until the upstream design phases meet completeness requirements.</p>
            <ul className="space-y-2 list-disc pl-5 text-sm text-muted-foreground">
              {readiness.blockers.map((b, i) => <li key={i}>{b}</li>)}
            </ul>
            <div className="flex gap-3 pt-4">
              <Button variant="outline" asChild><Link to="/admin/design-time/strategy">Go to Strategy</Link></Button>
              <Button variant="outline" asChild><Link to="/admin/design-time/architecture">Go to Architecture</Link></Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (activeVersionStatus === 'DRAFT') {
    return (
      <div className="flex items-center justify-center min-h-[60vh] p-6">
        <Card className="max-w-lg border-indigo-500/30 shadow-md">
          <CardHeader className="bg-indigo-500/5 pb-4 border-b">
            <CardTitle className="text-indigo-600 flex items-center gap-2">
              <Shield className="w-5 h-5" /> Activation Required
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <p className="text-sm text-foreground">You must activate the foundation before planning or building phases.</p>
            <p className="text-sm text-muted-foreground">Activation implements data objects and state behavior, then locks the active foundation contract for phase builds.</p>
            <div className="flex pt-4">
              <Button asChild><Link to="/admin/design-time">Return to Overview to Activate Foundation</Link></Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (phaseId) {
    return <PhaseDashboard phaseId={phaseId} />;
  }

  return <PhaseIndexGrid />;
}


// ═══════════════════════════════════════════════════════════════
// MODE A: Phase Index Grid
// ═══════════════════════════════════════════════════════════════

function PhaseIndexGrid() {
  const project = useBlueprintStore(s => s.project)!;
  const si = project.solution_intent;
  const [wizardOpen, setWizardOpen] = useState(false);

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-24 px-4 md:px-8" data-testid="page-solution-intent-index">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
          <Link to="/admin/design-time"><ChevronLeft className="w-4 h-4" /></Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight font-mono text-emerald-500 flex items-center gap-3">
            <Wrench className="w-7 h-7" /> SOLUTION INTENTS
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Delivery tracking by phase — click a phase to view its implementation status</p>
        </div>
        <div className="flex items-center gap-2">
          {si.phases.length > 0 && (
            <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => setWizardOpen(true)}>
              <Wand2 className="w-3.5 h-3.5" /> Rebuild Phases
            </Button>
          )}
          <Button size="sm" className="gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => setWizardOpen(true)}>
            <Wand2 className="w-3.5 h-3.5" /> Generate Phase Plan
          </Button>
        </div>
      </div>
      <div className="h-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600" />

      {/* Phase Cards Grid or Empty State */}
      {si.phases.length === 0 ? (
        <Card className="border-2 border-dashed border-emerald-500/30 bg-emerald-500/5">
          <CardContent className="p-10 flex flex-col items-center gap-4 text-center">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center">
              <Wand2 className="w-7 h-7 text-emerald-500" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-emerald-600">No phases defined yet</h2>
              <p className="text-sm text-muted-foreground mt-1 max-w-md">
                Use the AI Phase Wizard to analyse your blueprint and generate a complete delivery plan with all phases, capability mappings, and L3 detail assignments.
              </p>
            </div>
            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2" onClick={() => setWizardOpen(true)}>
              <Wand2 className="w-4 h-4" /> Launch Phase Wizard
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {si.phases.map((phase) => (
            <PhaseCard key={phase.phase_id} phase={phase} isActive={si.active_phase_id === phase.phase_id} />
          ))}
        </div>
      )}

      {/* Quick Links */}
      <div className="flex items-center gap-3 pt-4">
        <Button variant="outline" size="sm" asChild>
          <Link to="/admin/design-time" className="flex items-center gap-2 text-xs font-semibold">
            <ChevronLeft className="w-3.5 h-3.5" /> Hub
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link to="/admin/design-time/strategy" className="flex items-center gap-2 text-xs font-semibold">
            Strategy
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link to="/admin/design-time/architecture" className="flex items-center gap-2 text-xs font-semibold">
            Architecture
          </Link>
        </Button>
      </div>

      <SolutionIntentPhaseWizard open={wizardOpen} onClose={() => setWizardOpen(false)} />
    </div>
  );
}

function PhaseCard({ phase, isActive }: { phase: Phase; isActive: boolean }) {
  const stats = usePhaseStats(phase.phase_id);
  if (!stats) return null;

  return (
    <Link to={`/admin/design-time/solution-intent/${phase.phase_id}`} className="group block">
      <Card className={`relative overflow-hidden border shadow-sm hover:shadow-xl transition-all duration-300 h-full group-hover:border-emerald-500/30 ${isActive ? 'ring-1 ring-emerald-500/30 border-emerald-500/40' : ''}`}>
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-emerald-500 to-teal-600" />
        <CardHeader className="pb-2 pt-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="font-mono text-[10px] uppercase tracking-widest">{phase.phase_id}</Badge>
              {isActive && <Badge className="bg-emerald-500 text-white text-[9px] uppercase">Active</Badge>}
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <CardTitle className="text-lg font-bold mt-2">{phase.name}</CardTitle>
          <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{phase.summary}</p>
        </CardHeader>
        <CardContent className="space-y-3 pt-0">
          {/* Progress bar */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-muted-foreground font-medium">Progress</span>
              <span className="font-mono font-bold text-emerald-400">{stats.progressPct}%</span>
            </div>
            <div className="w-full bg-muted/50 rounded-full h-2 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all duration-500"
                style={{ width: `${stats.progressPct}%` }}
              />
            </div>
          </div>
          {/* Stats row */}
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              { label: 'Stories', value: `${stats.storiesDone}/${stats.storiesTotal}` },
              { label: 'AC', value: `${stats.acPassed}/${stats.acTotal}` },
              { label: 'Tests', value: `${stats.testsPassed}/${stats.testsTotal}` },
              { label: 'Pages', value: stats.pagesCount },
            ].map(s => (
              <div key={s.label} className="bg-muted/30 rounded px-1 py-1.5">
                <p className="text-sm font-bold font-mono">{s.value}</p>
                <p className="text-[9px] text-muted-foreground uppercase">{s.label}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}


// ═══════════════════════════════════════════════════════════════
// MODE B: Phase Delivery Dashboard
// ═══════════════════════════════════════════════════════════════

function PhaseDashboard({ phaseId }: { phaseId: string }) {
  const project = useBlueprintStore(s => s.project)!;
  const navigate = useNavigate();
  const si = project.solution_intent;
  const phase = si.phases.find(p => p.phase_id === phaseId);
  const phaseIdx = si.phases.findIndex(p => p.phase_id === phaseId);
  const stats = usePhaseStats(phaseId);
  const store = useBlueprintStore();
  
  const [mode, setMode] = useState<'Plan' | 'Track' | 'Delegate'>('Track');
  
  const handleAcUpdate = (detail: any, updateFn: any, acId: string, newStatus: string) => {
    const newAcs = [...(detail.acceptance_criteria || [])];
    const acIdx = newAcs.findIndex((a: any) => a.ac_id === acId);
    if (acIdx === -1) return;

    newAcs[acIdx] = { ...newAcs[acIdx], status: newStatus };
    const allPass = newAcs.length > 0 && newAcs.every((a: any) => a.status === 'Pass');
    
    const updates: any = { acceptance_criteria: newAcs };
    if (allPass && detail.status !== 'Done') {
      updates.status = 'Done';
    } else if (!allPass && detail.status === 'Done') {
      updates.status = 'In Progress';
    }
    
    updateFn(detail.detail_id, updates);
  };
  const funcLookup = useFunctionLookup();
  const [expandedStories, setExpandedStories] = useState<Set<string>>(new Set());
  const [otherExpanded, setOtherExpanded] = useState<Record<string, boolean>>({});
  
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  const capLookup = useMemo(() => {
    const s = project.strategy;
    const map = new Map<string, any>();
    for (const domain of ['experiences', 'agents', 'workflows', 'integrations'] as const) {
      for (const cap of s.capabilities[domain] || []) {
        map.set(cap.capability_id, cap);
      }
    }
    return map;
  }, [project]);

  const funcLookupFull = useMemo(() => {
    const s = project.strategy;
    const map = new Map<string, any>();
    for (const d of ['use_cases', 'skills', 'workflow_steps', 'systems'] as const) {
      for (const f of s.functions[d] || []) {
        map.set(f.function_id, f);
      }
    }
    return map;
  }, [project]);

  const groupedStories = useMemo(() => {
    if (!stats) return {};
    const groups: Record<string, Record<string, typeof stats.stories>> = {};
    for (const us of stats.stories) {
      const fn = funcLookupFull.get(us.function_ref);
      const capId = fn?.capability_ref || 'UNMAPPED_CAP';
      const funcId = us.function_ref || 'UNMAPPED_FUNC';
      if (!groups[capId]) groups[capId] = {};
      if (!groups[capId][funcId]) groups[capId][funcId] = [];
      groups[capId][funcId].push(us);
    }
    return groups;
  }, [stats, funcLookupFull]);

  import('react').then(React => {
    React.useEffect(() => {
      if (window.location.hash) {
         const hash = window.location.hash.substring(1).toLowerCase();
         if (stats) {
           const story = stats.stories.find(s => getEntityAnchorId(s.detail_id) === hash);
           if (story) {
             const fn = funcLookupFull.get(story.function_ref);
             const capId = fn?.capability_ref || 'UNMAPPED_CAP';
             const funcId = story.function_ref || 'UNMAPPED_FUNC';
             
             setCollapsedGroups(p => {
               const next = new Set(p);
               next.delete(capId);
               next.delete(funcId);
               return next;
             });
             setExpandedStories(p => new Set(p).add(story.detail_id));
           }
         }
      }
    }, [window.location.hash, stats]);
  });
  
  useAnchorScroll([expandedStories, collapsedGroups, stats]);

  const toggleGroup = (id: string) => setCollapsedGroups(prev => {
     const next = new Set(prev);
     if (next.has(id)) next.delete(id); else next.add(id);
     return next;
  });

  if (!phase || !stats) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-muted-foreground">Phase not found. <Link to="/admin/design-time/solution-intent" className="text-indigo-500 underline">Return to Overview</Link></p>
      </div>
    );
  }

  const prevPhase = phaseIdx > 0 ? si.phases[phaseIdx - 1] : null;
  const nextPhase = phaseIdx < si.phases.length - 1 ? si.phases[phaseIdx + 1] : null;

  const toggleStory = (id: string) => setExpandedStories(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  const toggleOther = (key: string) => setOtherExpanded(prev => ({ ...prev, [key]: !prev[key] }));

  // Resolve pages with status
  const pagesWithStatus = stats.pages.map(p => ({
    ...p,
    status: p.prod_link ? 'Live' : p.qa_link ? 'QA' : p.dev_link ? 'Dev' : 'Planned',
  }));

  const pageStatusColors: Record<string, string> = {
    'Live': 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    'QA': 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    'Dev': 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    'Planned': 'bg-slate-500/15 text-slate-400 border-slate-500/30',
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-24 px-4 md:px-8" data-testid="page-solution-intent-phase">
      {/* ── Header ────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
          <Link to="/admin/design-time/solution-intent"><ChevronLeft className="w-4 h-4" /></Link>
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge className="bg-emerald-500 text-white text-xs font-mono uppercase">{phaseId}</Badge>
            {si.active_phase_id === phaseId && <Badge className="bg-emerald-500/20 text-emerald-400 text-[9px] border border-emerald-500/30">ACTIVE</Badge>}
          </div>
          <h1 className="text-2xl font-bold tracking-tight font-mono text-emerald-500">
            {phase.name}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">{phase.summary}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-muted rounded-md p-0.5 mr-4 border">
            <button 
              className={`px-3 py-1 rounded text-xs font-medium transition-colors ${mode === 'Plan' ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              onClick={() => setMode('Plan')}
            >
              Plan
            </button>
            <button 
              className={`px-3 py-1 rounded text-xs font-medium transition-colors ${mode === 'Track' ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              onClick={() => setMode('Track')}
            >
              Track
            </button>
            <button 
              className={`px-3 py-1 rounded text-xs font-medium transition-colors ${mode === 'Delegate' ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              onClick={() => setMode('Delegate')}
            >
              Delegate
            </button>
          </div>
          {prevPhase && (
            <Button variant="outline" size="sm" onClick={() => navigate(`/admin/design-time/solution-intent/${prevPhase.phase_id}`)}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
          )}
          <span className="text-xs text-muted-foreground font-mono">{phaseIdx + 1}/{si.phases.length}</span>
          {nextPhase && (
            <Button variant="outline" size="sm" onClick={() => navigate(`/admin/design-time/solution-intent/${nextPhase.phase_id}`)}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
      <div className="h-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600" />

      {mode === 'Plan' ? (
        <SolutionIntentPlanner phaseId={phaseId} onPlanSaved={() => setMode('Track')} />
      ) : mode === 'Delegate' ? (
        <SolutionIntentDelegationQueue phaseId={phaseId} />
      ) : (
        <>
          {/* ── Progress Summary ──────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="border shadow-sm col-span-2 lg:col-span-1">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Progress</p>
                <p className="text-3xl font-bold font-mono mt-1 text-emerald-500">{stats.progressPct}%</p>
              </div>
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-emerald-500/10 text-emerald-500">
                <Play className="w-5 h-5" />
              </div>
            </div>
            <div className="w-full bg-muted/50 rounded-full h-2 mt-2 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all" style={{ width: `${stats.progressPct}%` }} />
            </div>
          </CardContent>
        </Card>
        {[
          { label: 'User Stories', count: `${stats.storiesDone}/${stats.storiesTotal}`, sub: 'Done', icon: Users, color: 'text-violet-500', bg: 'bg-violet-500/10' },
          { label: 'Acceptance', count: `${stats.acPassed}/${stats.acTotal}`, sub: 'Passing', icon: Shield, color: 'text-blue-500', bg: 'bg-blue-500/10' },
          { label: 'Test Cases', count: `${stats.testsPassed}/${stats.testsTotal}`, sub: 'Passing', icon: TestTube, color: 'text-green-500', bg: 'bg-green-500/10' },
          { label: 'Pages', count: stats.pagesCount, sub: 'Implemented', icon: LayoutDashboard, color: 'text-amber-500', bg: 'bg-amber-500/10' },
        ].map(stat => (
          <Card key={stat.label} className="border shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                  <p className="text-2xl font-bold font-mono mt-1">{stat.count}</p>
                  <p className="text-[10px] text-muted-foreground">{stat.sub}</p>
                </div>
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${stat.bg} ${stat.color}`}>
                  <stat.icon className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <SolutionIntentPhaseGate phaseId={phaseId} />
      
      {phase.completion_status === 'Complete' && (
        <SolutionIntentRuntimeIssues phaseId={phaseId} />
      )}

      {/* ── User Stories ──────────────────────────────── */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold font-mono tracking-tight flex items-center gap-2">
          <Users className="w-5 h-5 text-violet-500" /> USER STORIES
          <Badge variant="secondary" className="text-[10px] font-mono">{stats.storiesTotal}</Badge>
        </h2>

        {stats.stories.length === 0 ? (
          <Card className="border border-dashed"><CardContent className="p-8 text-center text-muted-foreground text-sm">No user stories in this phase.</CardContent></Card>
        ) : (
          Object.entries(groupedStories).map(([capId, funcGroup]) => {
             const isCapOpen = !collapsedGroups.has(capId);
             const cap = capLookup.get(capId);
             const capName = capId === 'UNMAPPED_CAP' ? 'Unmapped Capability' : cap?.name || 'Unknown Capability';
             
             return (
               <div key={capId} className="space-y-3">
                 <ContextHeader
                   id={getEntityAnchorId(capId)}
                   badge={capId}
                   name={capName}
                   color="violet"
                   collapsed={!isCapOpen}
                   onToggle={() => toggleGroup(capId)}
                   childCount={Object.values(funcGroup).flat().length}
                 />
                 {isCapOpen && (
                   <div className="pl-6 ml-4 border-l-2 border-muted/30 space-y-4 py-2">
                     {Object.entries(funcGroup).map(([funcId, stories]) => {
                        const isFuncOpen = !collapsedGroups.has(funcId);
                        const func = funcLookupFull.get(funcId);
                        const funcName = funcId === 'UNMAPPED_FUNC' ? 'Unmapped Function' : func?.name || 'Unknown Function';
                        
                        return (
                          <div key={funcId} className="space-y-2">
                             <ContextHeader
                               id={getEntityAnchorId(funcId)}
                               badge={funcId}
                               name={funcName}
                               color="slate"
                               collapsed={!isFuncOpen}
                               onToggle={() => toggleGroup(funcId)}
                               childCount={stories.length}
                               className="bg-transparent border-none hover:bg-muted/20"
                             />
                             {isFuncOpen && (
                               <div className="pl-6 space-y-2">
                                  {stories.map(us => {
            const isOpen = expandedStories.has(us.detail_id);
            // Find linked test cases and pages
            const linkedTCs = stats.testCases.filter(tc => tc.function_ref === us.function_ref);
            const linkedPages = pagesWithStatus.filter(p =>
              p.linked_user_stories?.some(ls => ls.detail_ref_id === us.detail_id)
            );

            return (
              <Card key={us.detail_id} id={getEntityAnchorId(us.detail_id)} className={`border shadow-sm transition-all ${us.status === 'Done' ? 'border-l-emerald-500 border-l-2' : us.status === 'In Progress' ? 'border-l-blue-500 border-l-2' : ''}`}>
                <CardHeader className="pb-2 cursor-pointer group" onClick={() => toggleStory(us.detail_id)}>
                  <div className="flex items-center gap-3">
                    {isOpen ? <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs text-muted-foreground">{us.detail_id}</span>
                        <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${STATUS_COLORS[us.status] || ''}`}>
                          {us.status}
                        </Badge>
                        <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${PRIORITY_COLORS[us.priority] || ''}`}>
                          {us.priority}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                          <Users className="w-3 h-3 mr-1 inline" />{us.user_group}
                        </Badge>
                      </div>
                      <CardTitle className="text-base font-semibold mt-1 flex items-center justify-between">
                        {us.name}
                        {isOpen && (
                          <Button variant="outline" size="sm" className="h-7 text-xs bg-muted/20" asChild onClick={e => e.stopPropagation()}>
                            <Link to={`/admin/design-time/detail/${us.detail_id}`}>Edit Detail</Link>
                          </Button>
                        )}
                      </CardTitle>
                    </div>
                    <div className="shrink-0 flex items-center gap-3 text-xs">
                      {linkedTCs.length > 0 && (
                        <div className="flex items-center gap-1">
                          <TestTube className="w-3.5 h-3.5 text-muted-foreground" />
                          <span className="font-mono">{linkedTCs.filter(t => t.status === 'Pass').length}/{linkedTCs.length}</span>
                        </div>
                      )}
                      <div className="font-mono text-muted-foreground">
                        {us.acceptance_criteria.filter(ac => ac.status === 'Pass').length}/{us.acceptance_criteria.length} AC
                      </div>
                    </div>
                  </div>
                </CardHeader>
                {isOpen && (
                  <CardContent className="pt-0 space-y-4">
                    <p className="text-sm text-muted-foreground italic">{us.description}</p>

                    {/* Traceability */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="text-[10px] font-mono bg-blue-500/10 text-blue-400 border-blue-500/30">
                        L2: {funcLookup.get(us.function_ref) || us.function_ref}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px] font-mono">{us.complexity}</Badge>
                      <Badge variant="secondary" className="text-[10px] font-mono">{us.effort}pts</Badge>
                    </div>

                    {/* Acceptance Criteria */}
                    <ACList criteria={us.acceptance_criteria} onStatusChange={(acId, newStatus) => handleAcUpdate(us, store.updateL3UserStory, acId, newStatus)} />

                    {/* Linked Test Cases */}
                    {linkedTCs.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Test Cases ({linkedTCs.length})</p>
                        <div className="flex flex-wrap gap-2">
                          {linkedTCs.map(tc => (
                            <div key={tc.test_case_id} className="flex items-center gap-2 bg-muted/30 rounded-md px-3 py-2 border border-border/50 text-xs">
                              {TEST_STATUS_ICON[tc.status] || <Clock className="w-3.5 h-3.5 text-zinc-400" />}
                              <span className="font-mono text-[10px]">{tc.test_case_id}</span>
                              <span className="text-foreground/80 truncate max-w-[200px]">{tc.test_case}</span>
                              <Badge variant="outline" className={`text-[9px] px-1 py-0 ${TEST_STATUS_COLORS[tc.status] || ''}`}>
                                {tc.status}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Linked Pages */}
                    {linkedPages.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Implemented Pages ({linkedPages.length})</p>
                        <div className="flex flex-wrap gap-2">
                          {linkedPages.map(pg => (
                            <div key={pg.page_id} className="flex items-center gap-2 bg-muted/30 rounded-md px-3 py-2 border border-border/50 text-xs">
                              <LayoutDashboard className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                              <span className="font-mono text-[10px]">{pg.page_id}</span>
                              <span className="font-medium">{pg.name}</span>
                              <Badge variant="outline" className={`text-[9px] px-1.5 py-0 ${pageStatusColors[pg.status]}`}>
                                {pg.status}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                )}
              </Card>
            );
          })}
                               </div>
                             )}
                          </div>
                        )
                     })}
                   </div>
                 )}
               </div>
             )
          })
        )}
      </div>

      {/* ── Implemented Pages ─────────────────────────── */}
      {pagesWithStatus.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold font-mono tracking-tight flex items-center gap-2">
            <LayoutDashboard className="w-5 h-5 text-amber-500" /> IMPLEMENTED PAGES
            <Badge variant="secondary" className="text-[10px] font-mono">{pagesWithStatus.length}</Badge>
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pagesWithStatus.map(pg => (
              <Card key={pg.page_id} className="border shadow-sm">
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-muted-foreground">{pg.page_id}</span>
                    <Badge variant="outline" className={`text-[9px] px-1.5 py-0 ${pageStatusColors[pg.status]}`}>
                      {pg.status}
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold">{pg.name}</p>
                  <p className="text-xs text-muted-foreground line-clamp-2">{pg.purpose}</p>
                  {pg.linked_user_stories?.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {pg.linked_user_stories.map(ls => (
                        <Badge key={ls.detail_ref_id} variant="outline" className="text-[9px] font-mono">{ls.detail_ref_id}</Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ── Other Details (collapsible) ───────────────── */}
      {[
        { key: 'agent_tools', label: 'Agent Tools', icon: Zap, items: stats.agentTools, color: 'text-blue-500' },
        { key: 'workflow_actions', label: 'Workflow Actions', icon: Workflow, items: stats.workflowActions, color: 'text-emerald-500' },
        { key: 'specs', label: 'Specs', icon: Globe, items: stats.specs, color: 'text-amber-500' },
      ].filter(section => section.items.length > 0).map(section => (
        <div key={section.key} className="space-y-2">
          <button
            onClick={() => toggleOther(section.key)}
            className="w-full flex items-center gap-2 text-lg font-semibold font-mono tracking-tight hover:text-foreground transition-colors"
          >
            {otherExpanded[section.key] ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            <section.icon className={`w-5 h-5 ${section.color}`} />
            {section.label.toUpperCase()}
            <Badge variant="secondary" className="text-[10px] font-mono">{section.items.length}</Badge>
          </button>
          {otherExpanded[section.key] && (
            <div className="space-y-2 ml-6">

              {section.items.map((item: any) => (
                <Card key={item.detail_id} className="border shadow-sm">
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs text-muted-foreground">{item.detail_id}</span>
                      <span className="text-sm font-semibold flex-1">{item.name}</span>
                      {item.owner && <Badge variant="secondary" className="text-[10px]">{item.owner}</Badge>}
                      <Badge variant="secondary" className="text-[10px] font-mono">{item.complexity}</Badge>
                      <Button variant="outline" size="sm" className="h-7 text-xs bg-muted/20 ml-2" asChild>
                        <Link to={`/admin/design-time/detail/${item.detail_id}`}>Edit Detail</Link>
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    <div className="flex items-center gap-1 text-[10px] flex-wrap">
                      <Badge variant="outline" className="font-mono bg-blue-500/10 text-blue-400 border-blue-500/30 text-[10px]">
                        L2: {funcLookup.get(item.function_ref) || item.function_ref}
                      </Badge>

                    </div>
                    {item.acceptance_criteria?.length > 0 && (
                      <ACList 
                        criteria={item.acceptance_criteria} 
                        onStatusChange={(acId, newStatus) => {
                          let fn = null;
                          if (section.key === 'agent_tools') fn = store.updateL3AgentTool;
                          if (section.key === 'workflow_actions') fn = store.updateL3WorkflowAction;
                          if (section.key === 'specs') fn = store.updateL3Endpoint;
                          if (fn) handleAcUpdate(item, fn, acId, newStatus);
                        }} 
                      />
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      ))}

      {/* ── Phase Goals & Objectives ──────────────────── */}
      {(phase.goals?.length > 0 || phase.objectives?.length > 0) && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold font-mono tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-500" /> PHASE SCOPE
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {phase.goals?.length > 0 && (
              <Card className="border shadow-sm">
                <CardHeader className="pb-1"><CardTitle className="text-sm uppercase tracking-wider text-muted-foreground">Goals</CardTitle></CardHeader>
                <CardContent className="space-y-1.5">
                  {phase.goals.map((g: string, i: number) => (
                    <div key={i} className="flex items-start gap-2 text-sm"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 mt-2" />{g}</div>
                  ))}
                </CardContent>
              </Card>
            )}
            {phase.objectives?.length > 0 && (
              <Card className="border shadow-sm">
                <CardHeader className="pb-1"><CardTitle className="text-sm uppercase tracking-wider text-muted-foreground">Objectives</CardTitle></CardHeader>
                <CardContent className="space-y-1.5">
                  {phase.objectives.map((o: string, i: number) => (
                    <div key={i} className="flex items-start gap-2 text-sm"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />{o}</div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* ── Phase Nav Footer ──────────────────────────── */}
      <div className="flex items-center justify-between pt-4 border-t">
        <div>
          {prevPhase ? (
            <Button variant="outline" size="sm" onClick={() => navigate(`/admin/design-time/solution-intent/${prevPhase.phase_id}`)} className="gap-2 text-xs font-semibold">
              <ChevronLeft className="w-3.5 h-3.5" /> {prevPhase.phase_id}: {prevPhase.name.replace(/^Phase \d+:\s*/, '')}
            </Button>
          ) : (
            <Button variant="outline" size="sm" asChild>
              <Link to="/admin/design-time/solution-intent" className="flex items-center gap-2 text-xs font-semibold">
                <ChevronLeft className="w-3.5 h-3.5" /> All Phases
              </Link>
            </Button>
          )}
        </div>
        <div>
          {nextPhase && (
            <Button variant="outline" size="sm" onClick={() => navigate(`/admin/design-time/solution-intent/${nextPhase.phase_id}`)} className="gap-2 text-xs font-semibold">
              {nextPhase.phase_id}: {nextPhase.name.replace(/^Phase \d+:\s*/, '')} <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      </div>
        </>
      )}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// Shared: AC List
// ═══════════════════════════════════════════════════════════════

function ACList({ criteria, onStatusChange }: { criteria: AcceptanceCriteria[], onStatusChange?: (acId: string, newStatus: string) => void }) {
  if (!criteria.length) return null;
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Acceptance Criteria ({criteria.length})</p>
      {criteria.map(ac => (
        <div key={ac.ac_id} className="flex items-start gap-2 text-xs bg-muted/30 rounded-md p-2.5 border border-border/50">
          <div className="shrink-0 mt-0.5">
            {TEST_STATUS_ICON[ac.status] || <Clock className="w-3.5 h-3.5 text-zinc-400" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="font-mono text-[10px] text-muted-foreground">{ac.ac_id}</span>
              {onStatusChange ? (
                <select
                  className={`h-5 text-[9px] uppercase tracking-wider rounded border border-input px-1 font-semibold outline-none focus:ring-1 focus:ring-ring ${TEST_STATUS_COLORS[ac.status] || ''}`}
                  value={ac.status}
                  onChange={(e) => onStatusChange(ac.ac_id, e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                >
                  <option value="Not Tested">Not Tested</option>
                  <option value="Pass">Pass</option>
                  <option value="Fail">Fail</option>
                  <option value="Blocked">Blocked</option>
                </select>
              ) : (
                <Badge variant="outline" className={`text-[9px] px-1 py-0 ${TEST_STATUS_COLORS[ac.status] || 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30'}`}>
                  {ac.status}
                </Badge>
              )}
              <Badge variant="outline" className="text-[9px] px-1 py-0 bg-slate-500/10 text-slate-400 border-slate-500/20">
                {ac.test_type}
              </Badge>
            </div>
            <div className="space-y-0.5 text-foreground/80">
              <div><span className="text-emerald-400 font-semibold">Given</span> {ac.given}</div>
              <div><span className="text-blue-400 font-semibold">When</span> {ac.when}</div>
              <div><span className="text-amber-400 font-semibold">Then</span> {ac.then}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
