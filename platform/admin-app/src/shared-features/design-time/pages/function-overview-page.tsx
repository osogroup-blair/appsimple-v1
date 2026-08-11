import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useBlueprintStore } from '../store/blueprint-store';
import { Card, CardContent, CardHeader, CardTitle, Button, Badge, Input, Textarea } from '@appsimple/ui';
import {
  ChevronLeft, ChevronDown, ChevronRight, Plus, Trash2,
  Target, Users, Zap, Workflow, Shield, Box, FileText,
  CheckCircle2, XCircle, Clock, ExternalLink, Globe,
  Activity, Layers, Sparkles
} from 'lucide-react';
import type { L1Capability, L2Function } from '../types/design-time-project';
import { useRegisterChatContext } from '../../core/chat/chat-context';
import { L2DetailsGeneratorDialog, L3ListGeneratorDialog, TestCasesGeneratorDialog, AcceptanceCriteriaGeneratorDialog } from '../components/capability-ai-generators';

// ─── Domain styling maps ─────────────────────────────────────

const DOMAIN_ICONS: Record<string, React.ElementType> = {
  Experience: Users, Agent: Zap, Workflow: Workflow,
  Integration: Shield, Foundation: Box,
};

const DOMAIN_COLORS: Record<string, { text: string; bg: string; border: string }> = {
  Experience: { text: 'text-violet-500', bg: 'bg-violet-500/10', border: 'border-violet-500' },
  Agent: { text: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500' },
  Workflow: { text: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500' },
  Integration: { text: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500' },
  Foundation: { text: 'text-orange-500', bg: 'bg-orange-500/10', border: 'border-orange-500' },
};

// ─── L3 domain key lookup ──────────────────────────────────
const L3_DOMAIN_KEY: Record<string, string> = {
  Experience: 'user_stories',
  Agent: 'agent_tools',
  Workflow: 'workflow_actions',
  Integration: 'specs',
  Foundation: 'configurations',
};

// ─── Updater lookup by domain ──────────────────────────────
function useL2Updater(domain: string) {
  const store = useBlueprintStore();
  const map: Record<string, { update: any; del: any }> = {
    Experience: { update: store.updateL2UseCase, del: store.deleteL2UseCase },
    Agent: { update: store.updateL2Skill, del: store.deleteL2Skill },
    Workflow: { update: store.updateL2WorkflowStep, del: store.deleteL2WorkflowStep },
    Integration: { update: store.updateL2System, del: store.deleteL2System },
    Foundation: { update: store.updateL2Subsystem, del: store.deleteL2Subsystem },
  };
  return map[domain] || { update: () => {}, del: () => {} };
}

function useL3Updater(domain: string) {
  const store = useBlueprintStore();
  const map: Record<string, { add: any; update: any; del: any }> = {
    Experience: { add: store.addL3UserStory, update: store.updateL3UserStory, del: store.deleteL3UserStory },
    Agent: { add: store.addL3AgentTool, update: store.updateL3AgentTool, del: store.deleteL3AgentTool },
    Workflow: { add: store.addL3WorkflowAction, update: store.updateL3WorkflowAction, del: store.deleteL3WorkflowAction },
    Integration: { add: store.addL3Endpoint, update: store.updateL3Endpoint, del: store.deleteL3Endpoint },
    Foundation: { add: store.addL3ConfigStep, update: store.updateL3ConfigStep, del: store.deleteL3ConfigStep },
  };
  return map[domain] || { add: () => {}, update: () => {}, del: () => {} };
}

// ═══════════════════════════════════════════════════════════════
// FunctionOverviewPage — the L2 authoring surface
// ═══════════════════════════════════════════════════════════════

export function FunctionOverviewPage() {
  const { functionId } = useParams<{ functionId: string }>();
  const project = useBlueprintStore(state => state.project);

  if (!project || !functionId) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-muted-foreground">Function not found. <Link to="/admin/design-time/architecture" className="text-indigo-500 underline">Return to Architecture</Link></p>
      </div>
    );
  }

  // Find the L2 Function across all domain arrays
  const allL2: L2Function[] = [
    ...project.strategy.functions.use_cases,
    ...project.strategy.functions.skills,
    ...project.strategy.functions.workflow_steps,
    ...project.strategy.functions.systems,
    ...project.strategy.functions.subsystems,
  ];
  const l2 = allL2.find(f => f.function_id === functionId);

  if (!l2) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-muted-foreground">Function {functionId} not found.</p>
      </div>
    );
  }

  // Find parent L1 capability
  let parentL1: L1Capability | undefined;
  for (const arr of Object.values(project.strategy.capabilities)) {
    const found = arr.find((c: L1Capability) => c.capability_id === l2.capability_ref);
    if (found) { parentL1 = found; break; }
  }

  const dc = DOMAIN_COLORS[l2.domain] || DOMAIN_COLORS.Foundation;
  const DomainIcon = DOMAIN_ICONS[l2.domain] || Target;

  useRegisterChatContext({
    pageId: `function-overview-${functionId}`,
    platformObjects: [{ id: l2.function_id, type: 'Function', ...l2 }],
    uiState: {}
  });

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-8 pb-24 px-4 md:px-8" data-testid={`page-function-${functionId}`}>
      {/* ── Breadcrumb ── */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Link to="/admin/design-time/strategy" className="hover:text-foreground transition-colors">Strategy</Link>
        <span>/</span>
        {parentL1 && (
          <>
            <Link to={`/admin/design-time/capability/${parentL1.capability_id}`} className="hover:text-foreground transition-colors">{parentL1.name}</Link>
            <span>/</span>
          </>
        )}
        <span className="text-foreground font-medium">{l2.name}</span>
      </div>

      {/* ── Header ── */}
      <L2Header l2={l2} dc={dc} DomainIcon={DomainIcon} />

      {/* ── Editable L2 Fields ── */}
      <L2EditableFields l2={l2} domain={l2.domain} />

      {/* ── Pages (Experience only) ── */}
      {'pages' in l2 && (
        <PagesSection l2={l2 as any} />
      )}

      {/* ── L3 Stories / Details ── */}
      <L3StoriesSection functionId={functionId} domain={l2.domain} project={project} />

      {/* ── Test Cases ── */}
      <TestCasesSection functionId={functionId} project={project} />
    </div>
  );
}

// ─── L2 Header ───────────────────────────────────────────────

function L2Header({ l2, dc, DomainIcon }: { l2: L2Function; dc: any; DomainIcon: React.ElementType }) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
          <Link to={`/admin/design-time/capability/${l2.capability_ref}`}><ChevronLeft className="w-4 h-4" /></Link>
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className={`font-mono text-[10px] border-l-2 ${dc.border}`}>{l2.function_id}</Badge>
            <Badge variant="secondary" className="text-[9px] font-mono">{l2.domain}</Badge>
            <Badge variant="outline" className="text-[9px] font-mono">{l2.capability_ref}</Badge>
          </div>
          <h1 className={`text-2xl font-bold tracking-tight flex items-center gap-3 ${dc.text}`}>
            <DomainIcon className="w-7 h-7" /> {l2.name}
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-3xl leading-relaxed">{l2.description}</p>
        </div>
      </div>
      <div className={`h-1.5 rounded-full mt-4 ${dc.bg.replace('/10', '/30')}`} />
    </div>
  );
}

// ─── L2 Editable Fields ──────────────────────────────────────

function L2EditableFields({ l2, domain }: { l2: L2Function; domain: string }) {
  const { update } = useL2Updater(domain);
  const [isOpen, setIsOpen] = useState(false);
  const [showL2AI, setShowL2AI] = useState(false);

  return (
    <Card className="shadow-sm">
      <div
        className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/30 transition-colors"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
        <Layers className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm font-semibold">L2 Function Details</span>
        <Button size="sm" variant="outline" className="h-7 text-xs ml-2 gap-1.5 text-violet-600 hover:text-violet-700 hover:bg-violet-50" onClick={(e) => { e.stopPropagation(); setShowL2AI(true); }}>
          <Sparkles className="w-3.5 h-3.5" /> AI Assist
        </Button>
        <div className="flex-1" />
        <Badge variant="secondary" className="text-[9px] font-mono">{l2.complexity}</Badge>
        <Badge variant="secondary" className="text-[9px] font-mono">{l2.effort} pts</Badge>
      </div>
      {isOpen && (
        <CardContent className="border-t space-y-3 pt-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Name</label>
            <Input value={l2.name || ''} onChange={(e: any) => update(l2.function_id, { name: e.target.value })} className="text-sm" />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</label>
            <Textarea value={l2.description || ''} onChange={(e: any) => update(l2.function_id, { description: e.target.value })} className="min-h-[60px] text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Complexity</label>
              <select
                value={l2.complexity || 'Medium'}
                onChange={(e: any) => update(l2.function_id, { complexity: e.target.value })}
                className="w-full h-9 rounded-md border bg-transparent px-3 text-sm"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Effort</label>
              <Input value={l2.effort || ''} onChange={(e: any) => update(l2.function_id, { effort: e.target.value })} className="text-sm font-mono" placeholder="Story points" />
            </div>
          </div>
        </CardContent>
      )}

      <L2DetailsGeneratorDialog
        open={showL2AI}
        onOpenChange={setShowL2AI}
        onApply={(draft) => update(l2.function_id, draft)}
        domain={l2.domain}
        functionName={l2.name}
      />
    </Card>
  );
}

// ─── Pages Section (Experience Use Cases) ────────────────────

function PagesSection({ l2 }: { l2: { function_id: string; pages: any[] } }) {
  const pages = l2.pages || [];

  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-3 border-b">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Globe className="w-4 h-4 text-blue-500" /> Live Pages
          </CardTitle>
          <Badge variant="outline" className="font-mono text-[9px]">{pages.length} pages</Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-4 space-y-3">
        {pages.length === 0 ? (
          <p className="text-xs text-muted-foreground italic bg-muted/20 p-3 rounded border border-dashed">No UI pages linked to this use case.</p>
        ) : (
          <div className="space-y-2">
            {pages.map((p: any) => (
              <div key={p.page_id} className="flex items-center gap-3 p-3 rounded-lg border bg-muted/10 hover:bg-muted/20 transition-colors group">
                <Globe className="w-4 h-4 text-blue-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{p.name || p.page_id}</p>
                  <p className="text-[11px] font-mono text-muted-foreground truncate">{p.route_path}</p>
                  </div>
                  <a href={p.route_path} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:text-blue-400 shrink-0">
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── L3 Stories / Details Section ────────────────────────────

function L3StoriesSection({ functionId, domain, project }: { functionId: string; domain: string; project: any }) {
  const { add, update, del } = useL3Updater(domain);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showL3AI, setShowL3AI] = useState(false);
  const [activeACGenerator, setActiveACGenerator] = useState<any | null>(null);

  const domainKey = L3_DOMAIN_KEY[domain];
  if (!domainKey) return null;

  const stories: any[] = (project.strategy.details?.[domainKey] || []).filter(
    (s: any) => s.function_ref === functionId
  );

  const domainLabel: Record<string, string> = {
    Experience: 'User Stories', Agent: 'Agent Tools', Workflow: 'Workflow Actions',
    Integration: 'Specs', Foundation: 'Configurations',
  };

  const singularLabel = domainLabel[domain] ? domainLabel[domain].replace(/ies$/, 'y').replace(/s$/, '') : 'Detail';

  const addAC = (storyId: string, currentACs: any[]) => {
    update(storyId, { 
      acceptance_criteria: [...(currentACs || []), { ac_id: `AC-${Math.random().toString(36).substr(2, 6)}`, given: '', when: '', then: '', status: 'Not Tested', test_type: 'UAT' as any, validation_method: 'Manual' as any, owner: 'PO' as any }] 
    });
  };

  const updateAC = (storyId: string, currentACs: any[], acId: string, acUpdates: any) => {
    update(storyId, { 
      acceptance_criteria: (currentACs || []).map(ac => ac.ac_id === acId ? { ...ac, ...acUpdates } : ac) 
    });
  };

  const delAC = (storyId: string, currentACs: any[], acId: string) => {
    update(storyId, { 
      acceptance_criteria: (currentACs || []).filter(ac => ac.ac_id !== acId) 
    });
  };

  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-3 border-b">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <FileText className="w-4 h-4 text-violet-500" /> {domainLabel[domain] || 'L3 Details'}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-[9px]">{stories.length} items</Badge>
            <Button variant="outline" size="sm" className="gap-1 text-xs h-7 text-violet-600 hover:text-violet-700 hover:bg-violet-50" onClick={() => setShowL3AI(true)}>
              <Sparkles className="w-3 h-3" /> AI Assist
            </Button>
            <Button variant="outline" size="sm" className="gap-1 text-xs h-7" onClick={() => add({ function_ref: functionId, name: `New ${singularLabel}`, description: '' })}>
              <Plus className="w-3 h-3" /> Add
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-4 space-y-2">
        {stories.length === 0 ? (
          <p className="text-xs text-muted-foreground italic bg-muted/20 p-3 rounded border border-dashed">No {(domainLabel[domain] || 'details').toLowerCase()} linked. Click Add to create one.</p>
        ) : (
          stories.map((story: any) => {
            const id = story.detail_id;
            const isOpen = expandedId === id;
            return (
              <div key={id} className="border rounded-lg overflow-hidden bg-card">
                <div
                  className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => setExpandedId(isOpen ? null : id)}
                >
                  {isOpen ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
                  <Badge variant="outline" className="font-mono text-[9px] shrink-0">{id}</Badge>
                  <p className="text-sm font-medium flex-1 truncate">{story.name || 'Untitled'}</p>
                  {story.status && <Badge variant="secondary" className="text-[9px]">{story.status}</Badge>}
                  {story.priority && <Badge variant="outline" className="text-[9px]">{story.priority}</Badge>}
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive/60 hover:text-destructive shrink-0" onClick={(e: any) => { e.stopPropagation(); del(id); }}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
                {isOpen && (
                  <div className="px-4 pb-4 space-y-3 border-t pt-3 bg-muted/5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Name</label>
                      <Input value={story.name || ''} onChange={(e: any) => update(id, { name: e.target.value })} className="text-sm h-8" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</label>
                      <Textarea value={story.description || ''} onChange={(e: any) => update(id, { description: e.target.value })} className="min-h-[50px] text-xs" />
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {story.status !== undefined && (
                        <div className="space-y-1">
                          <label className="text-[10px] font-semibold uppercase text-muted-foreground">Status</label>
                          <select value={story.status || 'Planned'} onChange={(e: any) => update(id, { status: e.target.value })} className="w-full h-8 rounded-md border bg-transparent px-2 text-xs">
                            <option value="Planned">Planned</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Done">Done</option>
                            <option value="Blocked">Blocked</option>
                          </select>
                        </div>
                      )}
                      {story.priority !== undefined && (
                        <div className="space-y-1">
                          <label className="text-[10px] font-semibold uppercase text-muted-foreground">Priority</label>
                          <select value={story.priority || 'Medium'} onChange={(e: any) => update(id, { priority: e.target.value })} className="w-full h-8 rounded-md border bg-transparent px-2 text-xs">
                            <option value="Critical">Critical</option>
                            <option value="High">High</option>
                            <option value="Medium">Medium</option>
                            <option value="Low">Low</option>
                          </select>
                        </div>
                      )}
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold uppercase text-muted-foreground">Complexity</label>
                        <select value={story.complexity || 'Medium'} onChange={(e: any) => update(id, { complexity: e.target.value })} className="w-full h-8 rounded-md border bg-transparent px-2 text-xs">
                          <option value="Low">Low</option>
                          <option value="Medium">Medium</option>
                          <option value="High">High</option>
                        </select>
                      </div>
                    </div>
                    {/* Acceptance Criteria */}
                    <div className="space-y-2 pt-2 border-t mt-4">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-semibold uppercase text-muted-foreground">Acceptance Criteria</label>
                        <div className="flex items-center gap-2">
                          <Button variant="outline" size="sm" className="h-6 text-[10px] gap-1 px-2 text-violet-600 hover:text-violet-700 hover:bg-violet-50" onClick={() => setActiveACGenerator(story)}>
                            <Sparkles className="w-3 h-3" /> AI Assist
                          </Button>
                          <Button variant="outline" size="sm" className="h-6 text-[10px] gap-1 px-2" onClick={() => addAC(id, story.acceptance_criteria)}>
                            <Plus className="w-3 h-3" /> Add AC
                          </Button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        {(!story.acceptance_criteria || story.acceptance_criteria.length === 0) ? (
                          <p className="text-[10px] text-muted-foreground italic">No acceptance criteria defined.</p>
                        ) : (
                          story.acceptance_criteria.map((ac: any) => (
                            <div key={ac.ac_id} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 items-start bg-background p-2 rounded border">
                              <Input placeholder="Given..." value={ac.given || ''} onChange={(e: any) => updateAC(id, story.acceptance_criteria, ac.ac_id, { given: e.target.value })} className="h-7 text-xs" />
                              <Input placeholder="When..." value={ac.when || ''} onChange={(e: any) => updateAC(id, story.acceptance_criteria, ac.ac_id, { when: e.target.value })} className="h-7 text-xs" />
                              <Input placeholder="Then..." value={ac.then || ''} onChange={(e: any) => updateAC(id, story.acceptance_criteria, ac.ac_id, { then: e.target.value })} className="h-7 text-xs" />
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive/60 hover:text-destructive" onClick={() => delAC(id, story.acceptance_criteria, ac.ac_id)}>
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </CardContent>

      <L3ListGeneratorDialog
        open={showL3AI}
        onOpenChange={setShowL3AI}
        onApply={(drafts) => {
          drafts.forEach(draft => add({
            function_ref: functionId,
            name: draft.name,
            description: draft.description
          }));
        }}
        domain={domain}
        functionName={project.strategy.functions[domain.toLowerCase() + 's']?.find((f: any) => f.function_id === functionId)?.name || 'Function'}
        itemLabel={domainLabel[domain] || 'L3 Details'}
      />

      <AcceptanceCriteriaGeneratorDialog
        open={!!activeACGenerator}
        onOpenChange={(open) => !open && setActiveACGenerator(null)}
        itemName={activeACGenerator?.name || 'Untitled'}
        itemDescription={activeACGenerator?.description || ''}
        onApply={(drafts) => {
          if (activeACGenerator) {
            const newACs = drafts.map(d => ({ ac_id: `AC-${Math.random().toString(36).substr(2, 6)}`, given: d.given, when: d.when, then: d.then, status: 'Not Tested', test_type: 'UAT' as any, validation_method: 'Manual' as any, owner: 'PO' as any }));
            update(activeACGenerator.detail_id, {
              acceptance_criteria: [...(activeACGenerator.acceptance_criteria || []), ...newACs]
            });
          }
        }}
      />
    </Card>
  );
}

  // ━━━ Test Cases Section

  function TestCasesSection({ functionId, project }: { functionId: string; project: any }) {
  const store = useBlueprintStore();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showTestAI, setShowTestAI] = useState(false);

  const testCases: any[] = (project.solution_intent?.test_cases || []).filter(
    (tc: any) => tc.function_ref === functionId
  );

  const tcPass = testCases.filter((tc: any) => tc.status === 'Pass').length;
  const tcFail = testCases.filter((tc: any) => tc.status === 'Fail').length;
  const tcUntested = testCases.filter((tc: any) => tc.status === 'Not Tested').length;

  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-3 border-b">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-500" /> Test Cases
          </CardTitle>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="flex items-center gap-1 text-emerald-600"><CheckCircle2 className="w-3 h-3" />{tcPass}</span>
              <span className="flex items-center gap-1 text-red-500"><XCircle className="w-3 h-3" />{tcFail}</span>
              <span className="flex items-center gap-1 text-amber-500"><Clock className="w-3 h-3" />{tcUntested}</span>
            </div>
            <Button variant="outline" size="sm" className="gap-1 text-xs h-7 text-violet-600 hover:text-violet-700 hover:bg-violet-50" onClick={() => setShowTestAI(true)}>
              <Sparkles className="w-3 h-3" /> AI Assist
            </Button>
            <Button variant="outline" size="sm" className="gap-1 text-xs h-7" onClick={() => store.addTestCase({ function_ref: functionId, test_case: 'New test case', expected_result: '', actual_result: '', status: 'Not Tested' as any })}>
              <Plus className="w-3 h-3" /> Add
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-4 space-y-2">
        {testCases.length === 0 ? (
          <p className="text-xs text-muted-foreground italic bg-muted/20 p-3 rounded border border-dashed">No test cases linked. Click Add to create one.</p>
        ) : (
          testCases.map((tc: any) => {
            const isOpen = expandedId === tc.test_case_id;
            const statusColor = tc.status === 'Pass' ? 'text-emerald-500 bg-emerald-500/10' : tc.status === 'Fail' ? 'text-red-500 bg-red-500/10' : 'text-amber-500 bg-amber-500/10';
            return (
              <div key={tc.test_case_id} className="border rounded-lg overflow-hidden bg-card">
                <div
                  className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => setExpandedId(isOpen ? null : tc.test_case_id)}
                >
                  {isOpen ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
                  <Badge variant="outline" className="font-mono text-[9px] shrink-0">{tc.test_case_id}</Badge>
                  <p className="text-sm flex-1 truncate">{tc.test_case || 'Untitled test'}</p>
                  <Badge className={`text-[9px] ${statusColor} border-0`}>{tc.status}</Badge>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive/60 hover:text-destructive shrink-0" onClick={(e: any) => { e.stopPropagation(); store.deleteTestCase(tc.test_case_id); }}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
                {isOpen && (
                  <div className="px-4 pb-4 space-y-3 border-t pt-3 bg-muted/5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Test Case</label>
                      <Textarea value={tc.test_case || ''} onChange={(e: any) => store.updateTestCase(tc.test_case_id, { test_case: e.target.value })} className="min-h-[40px] text-xs" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Expected Result</label>
                      <Textarea value={tc.expected_result || ''} onChange={(e: any) => store.updateTestCase(tc.test_case_id, { expected_result: e.target.value })} className="min-h-[40px] text-xs" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actual Result</label>
                      <Textarea value={tc.actual_result || ''} onChange={(e: any) => store.updateTestCase(tc.test_case_id, { actual_result: e.target.value })} className="min-h-[40px] text-xs" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Status</label>
                      <select value={tc.status || 'Not Tested'} onChange={(e: any) => store.updateTestCase(tc.test_case_id, { status: e.target.value })} className="w-full h-8 rounded-md border bg-transparent px-2 text-xs">
                        <option value="Not Tested">Not Tested</option>
                        <option value="Pass">Pass</option>
                        <option value="Fail">Fail</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </CardContent>

      <TestCasesGeneratorDialog
        open={showTestAI}
        onOpenChange={setShowTestAI}
        onApply={(drafts) => {
          drafts.forEach(draft => store.addTestCase({
            function_ref: functionId,
            test_case: draft.test_case,
            expected_result: draft.expected_result,
            actual_result: '',
            status: 'Not Tested'
          }));
        }}
        functionName={project.strategy.functions.use_cases?.find((f: any) => f.function_id === functionId)?.name 
          || project.strategy.functions.skills?.find((f: any) => f.function_id === functionId)?.name
          || project.strategy.functions.workflow_steps?.find((f: any) => f.function_id === functionId)?.name
          || project.strategy.functions.systems?.find((f: any) => f.function_id === functionId)?.name
          || 'Function'}
      />
    </Card>
  );
}
