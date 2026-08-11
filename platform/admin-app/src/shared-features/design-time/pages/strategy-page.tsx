import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useBlueprintStore } from '../store/blueprint-store';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, Button, Badge, Input, Textarea, Tabs, TabsList, TabsTrigger, TabsContent, Progress, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@appsimple/ui';
const color = 'indigo';
import {
  Target, ChevronLeft, Users, Shield,
  Plus, Trash2, ChevronDown, ChevronRight,
  Zap, Workflow, Box, FileText, CheckCircle2, X, TrendingUp, Sparkles
} from 'lucide-react';

import { useAnchorScroll } from '../utils/anchor-utils';
import { useRegisterChatContext } from '../../core/chat/chat-context';
import { ContextGeneratorDialog, MetricsGeneratorDialog, UserGroupsGeneratorDialog } from '../components/strategy-ai-generators';

type Tab = 'context' | 'users' | 'capabilities';

export function StrategyPage() {
  const project = useBlueprintStore(state => state.project);
  const updateStrategyContext = useBlueprintStore(state => state.updateStrategyContext);
  const addUserGroup = useBlueprintStore(state => state.addUserGroup);
  const deleteUserGroup = useBlueprintStore(state => state.deleteUserGroup);
  const updateUserGroup = useBlueprintStore(state => state.updateUserGroup);
  
  const [showUsersAI, setShowUsersAI] = useState(false);
  const [searchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as Tab) || 'context';
  const [activeTab, setActiveTab] = useState<Tab>(initialTab);
  
  useRegisterChatContext({
    pageId: 'strategy-page',
    platformObjects: project ? [{ id: 'strategy', type: 'Strategy', ...project.strategy }] : [],
    uiState: { activeTab }
  });

  useAnchorScroll([activeTab]);
  const navigate = useNavigate();

  const [showIncompleteDialog, setShowIncompleteDialog] = useState(false);
  const store = useBlueprintStore();

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-muted-foreground">No project loaded. <Link to="/admin/design-time" className="text-indigo-500 underline">Return to Hub</Link></p>
      </div>
    );
  }

  const s = project.strategy;
  const totalL1 = s.capabilities.experiences.length + s.capabilities.agents.length + s.capabilities.workflows.length + s.capabilities.integrations.length + s.capabilities.foundations.length;

  const tabs: { key: Tab; label: string; count?: number; icon: React.ElementType }[] = [
    { key: 'context', label: 'Context', icon: FileText },
    { key: 'users', label: 'User Groups', count: s.user_groups.length, icon: Users },
    { key: 'capabilities', label: 'Capability Domain Model', count: totalL1, icon: Target },
  ];

  const completeness = store.getStrategyCompleteness();

  const handleNavigation = (path: string) => {
    if (completeness.score < 100) {
      setShowIncompleteDialog(true);
    } else {
      navigate(path);
    }
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-24 px-4 md:px-8" data-testid="page-strategy">
      {/* ── Header ────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
          <Link to="/admin/design-time"><ChevronLeft className="w-4 h-4" /></Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight font-mono text-violet-500 flex items-center gap-3">
            <Target className="w-7 h-7" /> STRATEGY
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Capability Domain Model — Problem context, user groups, value streams, and high-level capability definitions</p>
        </div>
      </div>
      <div className="h-1.5 rounded-full bg-gradient-to-r from-violet-500 to-purple-600" />

      {/* ── Completeness Progress ──────────────────────── */}
      <div className="bg-card border rounded-lg p-4 shadow-sm">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            Strategy Completeness
          </h3>
          <span className={`text-xs font-bold ${completeness.score === 100 ? 'text-emerald-500' : 'text-violet-500'}`}>
            {completeness.score}%
          </span>
        </div>
        <Progress value={completeness.score} className="h-2 w-full" />
        {completeness.score < 100 && (
          <div className="mt-3 flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              {completeness.missingItems.length} missing items. You must complete the Strategy to proceed.
            </p>
            <Button size="sm" variant="outline" className="h-7 text-xs" asChild>
              <Link to="/admin/design-time/strategy-completeness">Review Completeness</Link>
            </Button>
          </div>
        )}
      </div>

      {/* ── Tabs ──────────────────────────────────────── */}
      <div className="flex items-center gap-1 border-b overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors border-b-2 whitespace-nowrap ${
              activeTab === tab.key
                ? 'border-violet-500 text-violet-600'
                : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
            {tab.count !== undefined && (
              <Badge variant="secondary" className="text-[10px] font-mono px-1.5 py-0">{tab.count}</Badge>
            )}
          </button>
        ))}
      </div>

      {/* ── Tab Content ───────────────────────────────── */}
      {activeTab === 'context' && <ContextEditor strategy={s} onUpdate={updateStrategyContext} />}
      {activeTab === 'users' && (
        <>
          <ListSection
            items={s.user_groups}
            idKey="user_group_id"
            nameKey="name"
            descKey="description"
            title="User Groups"
            icon={Users}
            onAdd={() => addUserGroup()}
            onDelete={deleteUserGroup}
            onUpdate={(id, updates) => updateUserGroup(id, updates)}
            onAiAssist={() => setShowUsersAI(true)}
            extraFields={[
              { key: 'objectives', label: 'Objectives', type: 'tags' },
              { key: 'challenges', label: 'Challenges', type: 'tags' },
              { key: 'benefits', label: 'Benefits', type: 'tags' },
            ]}
          />
          <UserGroupsGeneratorDialog 
            open={showUsersAI} 
            onOpenChange={setShowUsersAI} 
            onApply={(draft) => draft.forEach(u => addUserGroup(u))} 
          />
        </>
      )}
      {activeTab === 'capabilities' && <CapabilitiesPanel strategy={s} />}

      {/* Quick Links */}
      <div className="flex items-center gap-3 pt-4">
        <Button variant="outline" size="sm" asChild>
          <Link to="/admin/design-time" className="flex items-center gap-2 text-xs font-semibold">
            <ChevronLeft className="w-3.5 h-3.5" /> Hub
          </Link>
        </Button>
        <Button variant="outline" size="sm" onClick={() => handleNavigation('/admin/design-time/architecture')} className="flex items-center gap-2 text-xs font-semibold">
          Architecture →
        </Button>
        <Button variant="outline" size="sm" onClick={() => handleNavigation('/admin/design-time/solution-intent')} className="flex items-center gap-2 text-xs font-semibold">
          Solution Intent →
        </Button>
      </div>

      {/* Incomplete Strategy Dialog */}
      <Dialog open={showIncompleteDialog} onOpenChange={setShowIncompleteDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Shield className="w-5 h-5" /> Strategy Incomplete
            </DialogTitle>
            <DialogDescription>
              You must completely fill out the Strategy section before proceeding. You are currently at {completeness.score}% completeness.
            </DialogDescription>
          </DialogHeader>
          <div className="p-4 text-sm text-muted-foreground">
            You are missing {completeness.missingItems.length} items. Please review the completeness report to see what's missing.
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowIncompleteDialog(false)}>Continue Editing</Button>
            <Button asChild><Link to="/admin/design-time/strategy-completeness">Review Completeness</Link></Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}


// ─── Context Editor ──────────────────────────────────────────

function ContextEditor({ strategy, onUpdate }: { strategy: any; onUpdate: (u: any) => void }) {
  const store = useBlueprintStore();
  const successMeasures = strategy.success_measures || [];
  const [showContextAI, setShowContextAI] = useState(false);
  const [showMetricsAI, setShowMetricsAI] = useState(false);

  return (
    <div className="space-y-6">
      <Tabs defaultValue="context" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="context" className="flex items-center gap-2"><Target className="w-4 h-4" /> Business Context</TabsTrigger>
          <TabsTrigger value="metrics" className="flex items-center gap-2"><TrendingUp className="w-4 h-4" /> Success Metrics</TabsTrigger>
        </TabsList>
        
        <TabsContent value="context">
          <Card className="border shadow-sm">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <FileText className="w-5 h-5 text-violet-500" /> Problem / Solution Analysis
              </CardTitle>
              <Button size="sm" variant="outline" className="gap-2 text-violet-600 hover:text-violet-700 hover:bg-violet-50" onClick={() => setShowContextAI(true)}>
                <Sparkles className="w-4 h-4" /> AI Assist
              </Button>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Introduction</label>
                <Textarea
                  value={strategy.introduction || ''}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => onUpdate({ introduction: e.target.value })}
                  className="min-h-[100px] text-sm"
                  placeholder="Brief introduction to the solution context..."
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Problem Statement</label>
                <Textarea
                  value={strategy.problem_statement || ''}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => onUpdate({ problem_statement: e.target.value })}
                  className="min-h-[100px] text-sm"
                  placeholder="What problem does this solution address..."
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Solution Statement</label>
                <Textarea
                  value={strategy.solution_statement || ''}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => onUpdate({ solution_statement: e.target.value })}
                  className="min-h-[100px] text-sm"
                  placeholder="How the solution addresses the problem..."
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="metrics" className="space-y-6">
          <div className="flex justify-between items-center bg-card p-4 rounded-lg border shadow-sm">
            <div>
              <h3 className="text-lg font-semibold text-violet-500 flex items-center gap-2">
                <TrendingUp className="w-5 h-5" /> Key Performance Indicators
              </h3>
              <p className="text-sm text-muted-foreground">Define success metrics to measure the outcome of this solution.</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="gap-2 text-violet-600 hover:text-violet-700 hover:bg-violet-50" onClick={() => setShowMetricsAI(true)}>
                <Sparkles className="w-4 h-4" /> AI Assist
              </Button>
              <Button onClick={() => store.addSuccessMeasure()} size="sm" className="gap-2 bg-violet-600 hover:bg-violet-700 text-white">
                <Plus className="w-4 h-4" /> Add Metric
              </Button>
            </div>
          </div>
          
          {successMeasures.length === 0 ? (
            <div className="text-center p-8 border rounded-lg border-dashed bg-muted/20 text-muted-foreground">
              No success metrics defined yet. Add metrics to measure the outcome of this solution.
            </div>
          ) : (
            <div className="space-y-4">
              {successMeasures.map((measure: any) => (
                <Card key={measure.measure_id} className="shadow-sm border-muted/50 bg-card hover:border-violet-500/30 transition-colors">
                  <CardContent className="p-5 flex gap-6 items-start">
                    <div className="flex-1 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="space-y-2">
                          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Metric Name</label>
                          <Input 
                            value={measure.name || ''} 
                            onChange={(e) => store.updateSuccessMeasure(measure.measure_id, { name: e.target.value })} 
                            placeholder="e.g. Conversion Rate" 
                            className="bg-muted/30 focus:bg-background"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Measurement Method</label>
                          <Input 
                            value={measure.measurement || ''} 
                            onChange={(e) => store.updateSuccessMeasure(measure.measure_id, { measurement: e.target.value })} 
                            placeholder="e.g. Analytics Dashboard" 
                            className="bg-muted/30 focus:bg-background"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Baseline</label>
                          <Input 
                            value={measure.baseline || ''} 
                            onChange={(e) => store.updateSuccessMeasure(measure.measure_id, { baseline: e.target.value })} 
                            placeholder="e.g. 2.5%" 
                            className="bg-muted/30 focus:bg-background"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Target</label>
                          <Input 
                            value={measure.target || ''} 
                            onChange={(e) => store.updateSuccessMeasure(measure.measure_id, { target: e.target.value })} 
                            placeholder="e.g. 5.0%" 
                            className="bg-muted/30 focus:bg-background"
                          />
                        </div>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-destructive/70 shrink-0 hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => store.deleteSuccessMeasure(measure.measure_id)}
                    >
                      <Trash2 className="w-5 h-5" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <ContextGeneratorDialog 
        open={showContextAI} 
        onOpenChange={setShowContextAI} 
        onApply={(draft) => onUpdate(draft)} 
      />
      <MetricsGeneratorDialog 
        open={showMetricsAI} 
        onOpenChange={setShowMetricsAI} 
        onApply={(draft) => { draft.forEach(m => store.addSuccessMeasure(m)); }} 
      />
    </div>
  );
}


// ─── Capabilities Panel ──────────────────────────────────────

function CapabilitiesPanel({ strategy }: { strategy: any }) {
  const store = useBlueprintStore();
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-2">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Target className="w-5 h-5 text-violet-500" /> Platform Strategy Domain
        </h3>
      </div>

      <div className="grid grid-cols-12 gap-6 min-h-[600px]">
        {/* LEFT COLUMN: Foundations */}
        <div className="col-span-12 lg:col-span-3 border-2 border-dashed border-orange-500/30 rounded-xl p-4 bg-orange-500/5 relative">
          <div className="absolute -top-3 left-6 px-3 bg-card text-xs font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400 border border-border rounded-full flex items-center gap-1.5">
            <Box className="w-3.5 h-3.5" /> Foundations
          </div>
          <div className="mt-4 flex flex-col gap-4">
            {strategy.capabilities.foundations?.map((cap: any) => (
              <CapabilityCard key={cap.capability_id} cap={cap} icon={Box} color="orange" onDelete={store.deleteL1Foundation} editingId={editingId} setEditingId={setEditingId} />
            ))}
            <Button variant="outline" size="sm" className="w-full border-dashed text-muted-foreground hover:text-orange-500 hover:border-orange-500 transition-colors" onClick={() => store.addL1Foundation()}>
              <Plus className="w-4 h-4 mr-2" /> Add Foundation
            </Button>
          </div>
        </div>

        {/* RIGHT COLUMN: Stack of Experiences, Agents, Workflows, Integrations */}
        <div className="col-span-12 lg:col-span-9 flex flex-col gap-6">
          {/* Experiences */}
          <div className="border-2 border-dashed border-violet-500/30 rounded-xl p-4 bg-violet-500/5 relative min-h-[140px]">
            <div className="absolute -top-3 left-6 px-3 bg-card text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400 border border-border rounded-full flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" /> Experiences
            </div>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {strategy.capabilities.experiences?.map((cap: any) => (
                <CapabilityCard key={cap.capability_id} cap={cap} icon={Users} color="violet" onDelete={store.deleteL1Experience} editingId={editingId} setEditingId={setEditingId} />
              ))}
              <Button variant="outline" size="sm" className="h-[90px] border-dashed text-muted-foreground hover:text-violet-500 hover:border-violet-500 transition-colors" onClick={() => store.addL1Experience()}>
                <Plus className="w-4 h-4 mr-2" /> Add Experience
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Agents */}
            <div className="border-2 border-dashed border-blue-500/30 rounded-xl p-4 bg-blue-500/5 relative min-h-[140px]">
              <div className="absolute -top-3 left-6 px-3 bg-card text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 border border-border rounded-full flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" /> Agents
              </div>
              <div className="mt-4 grid grid-cols-1 xl:grid-cols-2 gap-4">
                {strategy.capabilities.agents?.map((cap: any) => (
                  <CapabilityCard key={cap.capability_id} cap={cap} icon={Zap} color="blue" onDelete={store.deleteL1Agent} editingId={editingId} setEditingId={setEditingId} />
                ))}
                <Button variant="outline" size="sm" className="h-[90px] border-dashed text-muted-foreground hover:text-blue-500 hover:border-blue-500 transition-colors" onClick={() => store.addL1Agent()}>
                  <Plus className="w-4 h-4 mr-2" /> Add Agent
                </Button>
              </div>
            </div>

            {/* Workflows */}
            <div className="border-2 border-dashed border-emerald-500/30 rounded-xl p-4 bg-emerald-500/5 relative min-h-[140px]">
              <div className="absolute -top-3 left-6 px-3 bg-card text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 border border-border rounded-full flex items-center gap-1.5">
                <Workflow className="w-3.5 h-3.5" /> Workflows
              </div>
              <div className="mt-4 grid grid-cols-1 xl:grid-cols-2 gap-4">
                {strategy.capabilities.workflows?.map((cap: any) => (
                  <CapabilityCard key={cap.capability_id} cap={cap} icon={Workflow} color="emerald" onDelete={store.deleteL1Workflow} editingId={editingId} setEditingId={setEditingId} />
                ))}
                <Button variant="outline" size="sm" className="h-[90px] border-dashed text-muted-foreground hover:text-emerald-500 hover:border-emerald-500 transition-colors" onClick={() => store.addL1Workflow()}>
                  <Plus className="w-4 h-4 mr-2" /> Add Workflow
                </Button>
              </div>
            </div>
          </div>

          {/* Integrations */}
          <div className="border-2 border-dashed border-amber-500/30 rounded-xl p-4 bg-amber-500/5 relative flex-1 min-h-[140px]">
            <div className="absolute -top-3 left-6 px-3 bg-card text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 border border-border rounded-full flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" /> Integrations
            </div>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {strategy.capabilities.integrations?.map((cap: any) => (
                <CapabilityCard key={cap.capability_id} cap={cap} icon={Shield} color="amber" onDelete={store.deleteL1Integration} editingId={editingId} setEditingId={setEditingId} />
              ))}
              <Button variant="outline" size="sm" className="h-[90px] border-dashed text-muted-foreground hover:text-amber-500 hover:border-amber-500 transition-colors" onClick={() => store.addL1Integration()}>
                <Plus className="w-4 h-4 mr-2" /> Add Integration
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CapabilityCard({ cap, icon: Icon, color, onDelete, editingId, setEditingId }: {
  cap: any; icon: React.ElementType; color: string;
  onDelete: (id: string) => void;
  editingId: string | null; setEditingId: (id: string | null) => void;
}) {
  const isEditing = editingId === cap.capability_id;

  if (isEditing) {
    return <HierarchicalCapabilityEditor cap={cap} color={color} setEditingId={setEditingId} />;
  }

  return (
    <div className={`relative group border shadow-sm rounded-lg bg-card hover:border-${color}-500/50 hover:shadow-md transition-all`}>
      <Link to={`/admin/design-time/capability/${cap.capability_id}`} className="block p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1 min-w-0">
            <Badge variant="outline" className={`font-mono text-[9px] w-fit border-l-2 border-${color}-500/50`}>
              {cap.capability_id}
            </Badge>
            <h4 className="font-semibold text-sm truncate pr-2 mt-1" title={cap.name}>{cap.name || 'Untitled Capability'}</h4>
          </div>
          <Icon className={`w-4 h-4 text-${color}-500 opacity-70 shrink-0 mt-1`} />
        </div>
        <p className="text-xs text-muted-foreground line-clamp-2 mt-2" title={cap.description}>{cap.description || 'No description provided.'}</p>
        
        <div className="flex items-center gap-2 mt-3 pt-3 border-t">
          <Badge variant="secondary" className="text-[9px] font-mono">{cap.complexity}</Badge>
          <Badge variant="secondary" className="text-[9px] font-mono">{cap.effort} pts</Badge>
        </div>
      </Link>
      
      {/* Edit button */}
      <Button
        variant="secondary"
        size="icon"
        className="absolute -top-2 -left-2 h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setEditingId(cap.capability_id); }}
      >
        <FileText className="w-3 h-3" />
      </Button>
      
      {/* Delete button */}
      <Button 
        variant="destructive" 
        size="icon" 
        className="absolute -top-2 -right-2 h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDelete(cap.capability_id); }}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </Button>
    </div>
  );
}


// ─── Generic List Section ────────────────────────────────────

function ListSection<T extends Record<string, any>>({ items, idKey, nameKey, descKey, title, icon: Icon, onAdd, onDelete, onUpdate, extraFields, onAiAssist }: {
  items: T[]; idKey: string; nameKey: string; descKey: string;
  title: string; icon: React.ElementType;
  onAdd: () => void; onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<T>) => void;
  extraFields?: { key: string; label: string; type: 'text' | 'tags' }[];
  onAiAssist?: () => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Icon className="w-5 h-5 text-violet-500" /> {title}
        </h3>
        <div className="flex gap-2">
          {onAiAssist && (
            <Button size="sm" variant="outline" className="gap-2 text-violet-600 hover:text-violet-700 hover:bg-violet-50" onClick={onAiAssist}>
              <Sparkles className="w-4 h-4" /> AI Assist
            </Button>
          )}
          <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={onAdd}>
            <Plus className="w-3.5 h-3.5" /> Add
          </Button>
        </div>
      </div>

      {items.length === 0 ? (
        <Card className="border border-dashed">
          <CardContent className="p-8 text-center text-muted-foreground text-sm">
            No {title.toLowerCase()} defined yet. Click Add to create one.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {items.map(item => {
            const id = item[idKey];
            const isOpen = expanded === id;
            return (
              <Card key={id} className="border shadow-sm">
                <div
                  className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => setExpanded(isOpen ? null : id)}
                >
                  {isOpen ? <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />}
                  <Badge variant="outline" className="font-mono text-[10px] shrink-0">{id}</Badge>
                  <p className="text-sm font-medium flex-1 truncate">{item[nameKey] || 'Untitled'}</p>
                  <Button
                    variant="ghost" size="icon" className="h-7 w-7 text-destructive/60 hover:text-destructive shrink-0"
                    onClick={(e: React.MouseEvent) => { e.stopPropagation(); onDelete(id); }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
                {isOpen && (
                  <div className="px-4 pb-4 space-y-3 border-t pt-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Name</label>
                      <Input
                        value={item[nameKey] || ''}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => onUpdate(id, { [nameKey]: e.target.value } as any)}
                        className="text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</label>
                      <Textarea
                        value={item[descKey] || ''}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => onUpdate(id, { [descKey]: e.target.value } as any)}
                        className="min-h-[80px] text-sm"
                      />
                    </div>
                    {extraFields?.map(field => (
                      <div key={field.key} className="space-y-1.5">
                        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{field.label}</label>
                        {field.type === 'tags' && Array.isArray(item[field.key]) ? (
                          <div className="flex flex-col gap-2">
                            <div className="flex flex-wrap gap-1.5">
                              {(item[field.key] as string[]).map((tag: string, i: number) => (
                                <Badge key={i} variant="secondary" className="text-xs group relative pr-6">
                                  {tag}
                                  <button
                                    onClick={(e) => {
                                      e.preventDefault();
                                      const newArr = [...item[field.key]];
                                      newArr.splice(i, 1);
                                      onUpdate(id, { [field.key]: newArr } as any);
                                    }}
                                    className="absolute right-1 top-1/2 -translate-y-1/2 opacity-50 hover:opacity-100"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </Badge>
                              ))}
                              {(item[field.key] as string[]).length === 0 && <span className="text-xs text-muted-foreground italic">None</span>}
                            </div>
                            <Input
                              placeholder={`Add ${field.label.toLowerCase()}... (Press Enter)`}
                              className="text-sm h-8"
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  const val = e.currentTarget.value.trim();
                                  if (val) {
                                    onUpdate(id, { [field.key]: [...(item[field.key] || []), val] } as any);
                                    e.currentTarget.value = '';
                                  }
                                }
                              }}
                            />
                          </div>
                        ) : (
                          <Input
                            value={item[field.key] || ''}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => onUpdate(id, { [field.key]: e.target.value } as any)}
                            className="text-sm"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}


// ─── Hierarchical Orchestration Editors ──────────────────────

function HierarchicalCapabilityEditor({ cap, setEditingId }: { cap: any; color: string; setEditingId: (id: string | null) => void }) {
  const store = useBlueprintStore();
  const project = store.project!;

  const domainUpdaters: Record<string, any> = {
    Experience: store.updateL1Experience,
    Agent: store.updateL1Agent,
    Workflow: store.updateL1Workflow,
    Integration: store.updateL1Integration,
    Foundation: store.updateL1Foundation,
  };
  const onUpdate = domainUpdaters[cap.domain] || (() => {});

  const l2Functions = [
    ...project.strategy.functions.use_cases,
    ...project.strategy.functions.skills,
    ...project.strategy.functions.workflow_steps,
    ...project.strategy.functions.systems,
    ...project.strategy.functions.subsystems,
  ].filter((f: any) => f.capability_ref === cap.capability_id);

  const addL2 = () => {
    if (cap.domain === 'Experience') store.addL2UseCase({ capability_ref: cap.capability_id });
    else if (cap.domain === 'Agent') store.addL2Skill({ capability_ref: cap.capability_id });
    else if (cap.domain === 'Workflow') store.addL2WorkflowStep({ capability_ref: cap.capability_id });
    else if (cap.domain === 'Integration') store.addL2System({ capability_ref: cap.capability_id });
    else if (cap.domain === 'Foundation') store.addL2Subsystem({ capability_ref: cap.capability_id });
  };

  return (
    <div className={`relative border-2 border-${color}-500/60 shadow-md rounded-lg bg-card p-4 space-y-4`}>
      <div className="flex items-center justify-between border-b pb-2">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className={`font-mono text-[9px] border-l-2 border-${color}-500/50`}>{cap.capability_id}</Badge>
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Capability Domain Model</span>
        </div>
        <Button variant="default" size="sm" className="h-7 text-xs gap-1" onClick={() => setEditingId(null)}>
          <CheckCircle2 className="w-3.5 h-3.5" /> Done
        </Button>
      </div>

      <div className="space-y-3">
        <Input value={cap.name || ''} onChange={(e: any) => onUpdate(cap.capability_id, { name: e.target.value })} placeholder="Capability name" className="font-semibold" />
        <Textarea value={cap.description || ''} onChange={(e: any) => onUpdate(cap.capability_id, { description: e.target.value })} placeholder="Description" className="text-sm min-h-[60px]" />
        
        <div className="grid grid-cols-2 gap-3">
          <select value={cap.complexity || 'Medium'} onChange={(e: any) => onUpdate(cap.capability_id, { complexity: e.target.value })} className="h-9 rounded-md border bg-transparent px-3 text-sm">
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>
          <Input value={cap.effort || ''} onChange={(e: any) => onUpdate(cap.capability_id, { effort: e.target.value })} placeholder="Effort (Fibonacci)" className="h-9 font-mono text-sm" />
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-dashed space-y-3">
        <div className="flex items-center justify-between bg-muted/30 p-2 rounded-md">
          <h4 className="text-sm font-semibold flex items-center gap-2">
            <ChevronDown className="w-4 h-4" /> L2 Functions <Badge variant="secondary" className="text-[10px]">{l2Functions.length}</Badge>
          </h4>
          <Button size="sm" variant="outline" onClick={addL2} className="h-7 text-xs gap-1 bg-background">
            <Plus className="w-3.5 h-3.5"/> Add Function
          </Button>
        </div>
        
        <div className="space-y-2 pl-2 border-l-2 border-muted">
          {l2Functions.length === 0 && <p className="text-xs text-muted-foreground italic p-2">No L2 Functions defined.</p>}
          {l2Functions.map(l2 => (
            <L2Editor key={l2.function_id} l2={l2} color={color} />
          ))}
        </div>
      </div>
    </div>
  );
}

function L2Editor({ l2 }: { l2: any; color: string }) {
  const store = useBlueprintStore();
  const project = store.project!;
  const [expanded, setExpanded] = useState(false);

  const updaters: Record<string, any> = {
    Experience: store.updateL2UseCase,
    Agent: store.updateL2Skill,
    Workflow: store.updateL2WorkflowStep,
    Integration: store.updateL2System,
    Foundation: store.updateL2Subsystem,
  };
  const deleters: Record<string, any> = {
    Experience: store.deleteL2UseCase,
    Agent: store.deleteL2Skill,
    Workflow: store.deleteL2WorkflowStep,
    Integration: store.deleteL2System,
    Foundation: store.deleteL2Subsystem,
  };
  
  const onUpdate = updaters[l2.domain] || (() => {});
  const onDelete = deleters[l2.domain] || (() => {});

  const l3Details = [
    ...project.strategy.details.user_stories,
    ...project.strategy.details.agent_tools,
    ...project.strategy.details.workflow_actions,
    ...project.strategy.details.specs,
    ...project.strategy.details.configurations,
  ].filter((d: any) => d.function_ref === l2.function_id);

  const addL3 = () => {
    setExpanded(true);
    if (l2.domain === 'Experience') store.addL3UserStory({ function_ref: l2.function_id });
    else if (l2.domain === 'Agent') store.addL3AgentTool({ function_ref: l2.function_id });
    else if (l2.domain === 'Workflow') store.addL3WorkflowAction({ function_ref: l2.function_id });
    else if (l2.domain === 'Integration') store.addL3Endpoint({ function_ref: l2.function_id });
    else if (l2.domain === 'Foundation') store.addL3ConfigStep({ function_ref: l2.function_id });
  };

  return (
    <div className={`border rounded-md bg-background shadow-sm overflow-hidden transition-all duration-200 ${expanded ? `border-${color}-500/30 ring-1 ring-${color}-500/10` : ''}`}>
      <div 
        className="flex items-center gap-2 p-2.5 cursor-pointer hover:bg-muted/30"
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0"/> : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0"/>}
        <Badge variant="secondary" className="text-[9px] font-mono shrink-0">{l2.function_id}</Badge>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate leading-none">{l2.name || 'Untitled Function'}</p>
        </div>
        <Badge variant="outline" className="text-[9px] shrink-0 bg-muted/50">{l3Details.length} L3</Badge>
        <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive/50 hover:text-destructive hover:bg-destructive/10 shrink-0" onClick={(e) => { e.stopPropagation(); onDelete(l2.function_id); }}>
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </div>

      {expanded && (
        <div className="p-3 pt-1 border-t space-y-3 bg-muted/5">
          <div className="space-y-2">
            <Input value={l2.name || ''} onChange={(e: any) => onUpdate(l2.function_id, { name: e.target.value })} placeholder="Function Name" className="h-8 text-sm font-semibold" />
            <Textarea value={l2.description || ''} onChange={(e: any) => onUpdate(l2.function_id, { description: e.target.value })} placeholder="Description" className="text-xs min-h-[50px] resize-none" />
          </div>

          <div className="pt-3 border-t border-dashed space-y-2">
            <div className="flex items-center justify-between">
              <h5 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">L3 Details</h5>
              <Button size="sm" variant="outline" onClick={addL3} className="h-6 text-[10px] px-2 bg-background"><Plus className="w-3 h-3 mr-1"/> Add L3</Button>
            </div>
            
            <div className="space-y-2 pl-2 border-l-2 border-muted/50">
              {l3Details.length === 0 && <p className="text-[10px] text-muted-foreground italic">No details defined.</p>}
              {l3Details.map(l3 => (
                <L3Editor key={l3.detail_id} l3={l3} color={color} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function L3Editor({ l3 }: { l3: any; color: string }) {
  const store = useBlueprintStore();
  const [expanded, setExpanded] = useState(false);

  const updaters: Record<string, any> = {
    Experience: store.updateL3UserStory,
    Agent: store.updateL3AgentTool,
    Workflow: store.updateL3WorkflowAction,
    Integration: store.updateL3Endpoint,
    Foundation: store.updateL3ConfigStep,
  };
  const deleters: Record<string, any> = {
    Experience: store.deleteL3UserStory,
    Agent: store.deleteL3AgentTool,
    Workflow: store.deleteL3WorkflowAction,
    Integration: store.deleteL3Endpoint,
    Foundation: store.deleteL3ConfigStep,
  };

  const onUpdate = updaters[l3.domain] || (() => {});
  const onDelete = deleters[l3.domain] || (() => {});

  const acs = l3.acceptance_criteria || [];

  const addAc = () => {
    setExpanded(true);
    const newAc = { ac_id: `AC-${Date.now()}`, given: '', when: '', then: '', test_type: 'Unit', validation_method: 'Manual', owner: 'QA', status: 'Not Tested' };
    onUpdate(l3.detail_id, { acceptance_criteria: [...acs, newAc] });
  };

  return (
    <div className="border rounded-md bg-background shadow-sm overflow-hidden">
      <div 
        className="flex items-center gap-2 p-2 cursor-pointer hover:bg-muted/50"
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? <ChevronDown className="w-3 h-3 text-muted-foreground shrink-0"/> : <ChevronRight className="w-3 h-3 text-muted-foreground shrink-0"/>}
        <Badge variant="outline" className="text-[8px] font-mono px-1 shrink-0 bg-card">{l3.detail_id}</Badge>
        <p className="text-xs font-medium truncate flex-1">{l3.name || 'Untitled Detail'}</p>
        <Badge variant="secondary" className="text-[8px] shrink-0 bg-muted">{acs.length} ACs</Badge>
        <Button variant="ghost" size="icon" className="h-5 w-5 text-destructive/50 hover:text-destructive shrink-0" onClick={(e) => { e.stopPropagation(); onDelete(l3.detail_id); }}>
          <X className="w-3 h-3" />
        </Button>
      </div>

      {expanded && (
        <div className="p-2 pt-1 border-t space-y-2 bg-muted/10">
          <Input value={l3.name || ''} onChange={(e: any) => onUpdate(l3.detail_id, { name: e.target.value })} placeholder="Detail Name" className="h-7 text-xs font-medium bg-background" />
          
          <div className="pt-2 border-t border-dashed space-y-2">
            <div className="flex items-center justify-between">
              <h6 className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider">L4 Acceptance Criteria</h6>
              <Button size="sm" variant="outline" onClick={addAc} className="h-5 text-[9px] px-1.5 bg-background"><Plus className="w-2.5 h-2.5 mr-0.5"/> Add AC</Button>
            </div>
            
            <div className="space-y-1.5">
              {acs.length === 0 && <p className="text-[9px] text-muted-foreground italic">No acceptance criteria.</p>}
              {acs.map((ac: any, i: number) => (
                <L4Editor key={ac.ac_id} ac={ac} l3={l3} acIndex={i} updater={onUpdate} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function L4Editor({ ac, l3, acIndex, updater }: { ac: any; l3: any; acIndex: number; updater: any }) {
  const updateAc = (updates: any) => {
    const newAcs = [...(l3.acceptance_criteria || [])];
    newAcs[acIndex] = { ...newAcs[acIndex], ...updates };
    updater(l3.detail_id, { acceptance_criteria: newAcs });
  };
  
  const deleteAc = () => {
    const newAcs = [...(l3.acceptance_criteria || [])];
    newAcs.splice(acIndex, 1);
    updater(l3.detail_id, { acceptance_criteria: newAcs });
  };

  return (
    <div className="bg-background p-1.5 rounded border text-xs relative group flex flex-col gap-1 shadow-sm">
      <div className="grid grid-cols-[auto_1fr] gap-1.5 items-center pr-6">
        <span className="text-[9px] font-bold text-violet-600 dark:text-violet-400 text-right w-8">GIVEN</span>
        <Input placeholder="precondition..." value={ac.given || ''} onChange={e => updateAc({given: e.target.value})} className="h-6 text-[10px] bg-transparent border-dashed hover:border-solid focus:bg-background" />
        
        <span className="text-[9px] font-bold text-amber-600 dark:text-amber-400 text-right w-8">WHEN</span>
        <Input placeholder="action occurs..." value={ac.when || ''} onChange={e => updateAc({when: e.target.value})} className="h-6 text-[10px] bg-transparent border-dashed hover:border-solid focus:bg-background" />
        
        <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 text-right w-8">THEN</span>
        <Input placeholder="expected result..." value={ac.then || ''} onChange={e => updateAc({then: e.target.value})} className="h-6 text-[10px] bg-transparent border-dashed hover:border-solid focus:bg-background" />
      </div>
      
      <button onClick={deleteAc} className="absolute right-1 top-1.5 opacity-0 group-hover:opacity-100 text-destructive/70 hover:text-destructive bg-background rounded-full p-0.5">
        <Trash2 className="w-3.5 h-3.5"/>
      </button>
    </div>
  );
}
