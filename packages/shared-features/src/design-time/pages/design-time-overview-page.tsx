import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useBlueprintStore } from '../store/blueprint-store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Badge, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, Textarea, Input, Label } from '@appsimple/ui';
import {
  Compass, GitBranch, Plus, ArrowUpDown, Wand2,
  Target, Layers, Wrench, Users, Box, Workflow,
  FileText, Database, Zap, CheckCircle2,
  ChevronRight, BarChart3, Shield, Cloud, Loader2, Code,
} from 'lucide-react';
import { crmDemoProject as demoProject } from '../store/crm-seed-data';
import { useAuth } from '../../core/providers/auth-provider';
import { useAppIdentity } from '../../core/contexts/spoke-provider';
import * as blueprintApi from '../api/blueprint-api';
import { Trash2, ShieldAlert } from 'lucide-react';

export function DesignTimeOverviewPage() {
  const project = useBlueprintStore(state => state.project);
  // Removed unused initialize
  const loadProject = useBlueprintStore(state => state.loadProject);
  const clearProject = useBlueprintStore(state => state.clearProject);
  const loadFromApi = useBlueprintStore(state => state.loadFromApi);
  const syncStatus = useBlueprintStore(state => state.syncStatus);
  const activeBlueprintId = useBlueprintStore(state => state.activeBlueprintId);
  const activeVersionId = useBlueprintStore(state => state.activeVersionId);
  const activeVersionStatus = useBlueprintStore(state => state.activeVersionStatus);
  const { token } = useAuth();
  const { appId } = useAppIdentity();
  const [apiBlueprints, setApiBlueprints] = useState<any[]>([]);
  const [loadingApi, setLoadingApi] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('I need a new Spoke application that tracks employee time-off and manages approvals.');
  const [apiError, setApiError] = useState('');
  const [newBlueprintName, setNewBlueprintName] = useState('');
  const [newBlueprintDescription, setNewBlueprintDescription] = useState('');
  const [creatingBlueprint, setCreatingBlueprint] = useState(false);
  
  // Strategy & Architecture Completeness
  const completeness = project ? useBlueprintStore.getState().getStrategyCompleteness() : { score: 0, missingItems: [] };
  const archCompleteness = project ? useBlueprintStore.getState().getArchitectureCompleteness() : { score: 0, missingItems: [] };
  const [showIncompleteDialog, setShowIncompleteDialog] = useState(false);

  // Activation State
  const activateBlueprint = useBlueprintStore(state => state.activateBlueprint);
  const [activating, setActivating] = useState(false);
  const [activationPlan, setActivationPlan] = useState<blueprintApi.DeploymentPlanResult | null>(null);
  const [activationPlanLoading, setActivationPlanLoading] = useState(false);
  
  const handleActivate = async () => {
    setActivating(true);
    try {
      await activateBlueprint();
      toast.success("Foundation Activated", { description: "Data objects and state behavior are implemented. You may proceed to phase builds." });
    } catch (err: any) {
      toast.error("Activation Failed", { description: err.message });
    } finally {
      setActivating(false);
    }
  };

  useEffect(() => {
    if (!token || !activeBlueprintId || !activeVersionId || activeVersionStatus !== 'DRAFT') {
      setActivationPlan(null);
      return;
    }

    let cancelled = false;
    setActivationPlanLoading(true);
    blueprintApi.getActivationPlan(token, activeBlueprintId, activeVersionId)
      .then(plan => {
        if (!cancelled) setActivationPlan(plan);
      })
      .catch(err => {
        if (!cancelled) {
          setActivationPlan({
            blueprintId: activeBlueprintId,
            versionId: activeVersionId,
            counts: {},
            units: [],
            errors: [err.message || 'Failed to load activation plan'],
            canActivate: false,
          });
        }
      })
      .finally(() => {
        if (!cancelled) setActivationPlanLoading(false);
      });

    return () => { cancelled = true; };
  }, [token, activeBlueprintId, activeVersionId, activeVersionStatus]);

  const [syncedAssets, setSyncedAssets] = useState<{schemas: any[], pages: any[]} | null>(null);

  // Generative Design State
  const [expandedPage, setExpandedPage] = useState<string | null>(null);
  const [prompts, setPrompts] = useState<Record<string, string>>({});
  const [isGeneratingPage, setIsGeneratingPage] = useState<Record<string, boolean>>({});

  const fetchSyncedAssets = async () => {
    if (!token || !activeBlueprintId) return;
    try {
      const result = await blueprintApi.getSyncedAssets(token, activeBlueprintId);
      setSyncedAssets(result);
    } catch(err) {
      console.warn('Failed to fetch synced assets', err);
    }
  };

  useEffect(() => {
    if (activeBlueprintId && activeVersionStatus === 'PUBLISHED') {
      fetchSyncedAssets();
    } else {
      setSyncedAssets(null);
    }
  }, [activeBlueprintId, activeVersionStatus]);

  const handleLoadFromApi = async () => {
    if (!token) return;
    setLoadingApi(true);
    setApiError('');
    try {
      const bps = await blueprintApi.listBlueprints(token, { applicationId: appId });
      setApiBlueprints(bps);
    } catch (err: any) {
      setApiError(err.message || 'Failed to load blueprints from API');
    } finally {
      setLoadingApi(false);
    }
  };

  useEffect(() => {
    if (!project && token && appId) {
      handleLoadFromApi();
    }
  }, [project, token, appId]);

  const handleGenerateAi = async () => {
    if (!token) return;
    setGeneratingAi(true);
    setApiError('');
    try {
      const bp = await blueprintApi.generateBlueprint(token, { applicationId: appId, prompt: aiPrompt });
      await loadFromApi(bp.id, token);
    } catch (err: any) {
      setApiError(err.message || 'Failed to generate blueprint from AI');
    } finally {
      setGeneratingAi(false);
    }
  };



  const handleGeneratePageDesign = async (pageId: string, editorType: 'block' | 'advanced') => {
    if (!token || !activeBlueprintId) return;
    const prompt = prompts[pageId] || '';
    if (!prompt.trim()) {
      toast.error("Missing Prompt", { description: "Please enter instructions for the AI designer." });
      return;
    }

    setIsGeneratingPage(prev => ({ ...prev, [pageId]: true }));
    try {
      await blueprintApi.generatePageDesign(token, activeBlueprintId, pageId, editorType, prompt);
      toast.success("Design Generated", { description: `Successfully scaffolded ${editorType} page layout via AI.` });
      // clear prompt on success
      setPrompts(prev => ({ ...prev, [pageId]: '' }));
    } catch (err: any) {
      toast.error("Generation Failed", { description: err.message || "Failed to generate page layout." });
    } finally {
      setIsGeneratingPage(prev => ({ ...prev, [pageId]: false }));
    }
  };

  const handleCreateBlueprint = async () => {
    if (!token || !appId || !newBlueprintName.trim()) return;
    setCreatingBlueprint(true);
    try {
      await blueprintApi.createBlueprint(token, {
        applicationId: appId,
        name: newBlueprintName,
        description: newBlueprintDescription
      });
      toast.success("Blueprint created");
      setNewBlueprintName('');
      setNewBlueprintDescription('');
      await handleLoadFromApi();
    } catch (err: any) {
      toast.error("Failed to create blueprint", { description: err.message });
    } finally {
      setCreatingBlueprint(false);
    }
  };

  const handleDeleteBlueprint = async (id: string) => {
    if (!token) return;
    if (!confirm("Are you sure you want to delete this blueprint?")) return;
    try {
      await blueprintApi.deleteBlueprint(token, id);
      toast.success("Blueprint deleted");
      await handleLoadFromApi();
    } catch (err: any) {
      toast.error("Failed to delete blueprint", { description: err.message });
    }
  };

  const handleDeactivateBlueprint = async (id: string) => {
    if (!token) return;
    if (!confirm("Are you sure you want to deactivate this blueprint? This will decouple it from the active runtime.")) return;
    try {
      await blueprintApi.deactivateBlueprint(token, id);
      toast.success("Blueprint deactivated");
      await handleLoadFromApi();
    } catch (err: any) {
      toast.error("Failed to deactivate blueprint", { description: err.message });
    }
  };

  if (!project) {
    const activeBlueprints = apiBlueprints.filter(bp => bp.versions?.some((v: any) => v.status === 'PUBLISHED'));
    const activeBlueprintIds = new Set(activeBlueprints.map(bp => bp.id));
    const draftBlueprints = apiBlueprints.filter(bp => 
      !activeBlueprintIds.has(bp.id) && bp.versions?.some((v: any) => v.status === 'DRAFT')
    );

    return (
      <div className="w-full max-w-6xl mx-auto py-12 px-4 space-y-12">
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="w-20 h-20 bg-indigo-500/10 rounded-full flex items-center justify-center mb-2 ring-2 ring-indigo-500/20">
            <Compass className="w-10 h-10 text-indigo-500" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight font-mono text-indigo-900">Blueprint Management Hub</h1>
          <p className="text-muted-foreground max-w-2xl text-lg">
            Manage your application's architecture. Select an active blueprint to view, or a draft to edit in the design environment.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Active Blueprint Section */}
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-emerald-700 flex items-center gap-2 border-b pb-2">
              <Cloud className="w-5 h-5" /> Active Blueprint
            </h2>
            {loadingApi && <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin"/> Loading...</p>}
            {!loadingApi && activeBlueprints.length === 0 && (
              <div className="p-6 border border-dashed rounded-lg text-center text-muted-foreground bg-slate-50">
                No active foundation has been activated for the runtime yet.
              </div>
            )}
            {activeBlueprints.map(bp => {
              const pubVersion = bp.versions.find((v: any) => v.status === 'PUBLISHED');
              const draftVersion = bp.versions.find((v: any) => v.status === 'DRAFT');
              return (
                <Card key={bp.id} className="border-emerald-200 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-100 rounded-bl-full flex items-start justify-end p-2 opacity-50">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                  </div>
                  <CardHeader className="pb-2 bg-emerald-50/50">
                    <CardTitle className="text-lg font-bold text-emerald-900 flex items-center justify-between">
                      {bp.name}
                    </CardTitle>
                    <CardDescription>
                      Version {pubVersion?.version || 1} • Pushed {pubVersion?.publishedAt ? new Date(pubVersion.publishedAt).toLocaleDateString() : 'recently'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4 flex flex-col gap-3">
                    <Button className="w-full bg-emerald-600 hover:bg-emerald-700 font-semibold" onClick={() => token && loadFromApi(bp.id, token, draftVersion?.id || pubVersion?.id)}>
                      Iterate on Draft
                    </Button>
                    <div className="flex gap-2">
                      <Button variant="outline" className="flex-1 text-emerald-700 border-emerald-300 hover:bg-emerald-50" onClick={() => token && loadFromApi(bp.id, token, pubVersion?.id)}>
                        View Active
                      </Button>
                      <Button variant="outline" className="flex-1 text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleDeactivateBlueprint(bp.id)}>
                        Deactivate
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Draft Blueprints Section */}
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-indigo-700 flex items-center gap-2 border-b pb-2">
              <Wrench className="w-5 h-5" /> Alternative Blueprints
            </h2>
            {loadingApi && <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin"/> Loading...</p>}
            {!loadingApi && draftBlueprints.length === 0 && (
              <div className="p-6 border border-dashed rounded-lg text-center text-muted-foreground bg-slate-50">
                No other drafts available.
              </div>
            )}
            {draftBlueprints.map(bp => {
              const draftVersion = bp.versions.find((v: any) => v.status === 'DRAFT');
              return (
                <Card key={bp.id} className="border-indigo-200 shadow-sm hover:shadow-md transition-shadow">
                  <CardHeader className="pb-2 bg-indigo-50/50">
                    <CardTitle className="text-lg font-bold text-indigo-900 flex items-center justify-between">
                      {bp.name}
                      <Badge variant="secondary">DRAFT</Badge>
                    </CardTitle>
                    <CardDescription>
                      Version {draftVersion?.version || 1} • Last updated {new Date(bp.updatedAt).toLocaleDateString()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4 flex gap-2">
                    <Button className="flex-1 bg-indigo-600 hover:bg-indigo-700" onClick={() => token && loadFromApi(bp.id, token, draftVersion?.id)}>
                      Edit Draft
                    </Button>
                    <Button variant="outline" size="icon" className="text-red-600 border-red-200 hover:bg-red-50 flex-shrink-0" onClick={() => handleDeleteBlueprint(bp.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        <div className="pt-8 border-t flex flex-wrap items-center justify-center gap-4">
          <Dialog>
            <DialogTrigger asChild>
              <Button size="lg" className="bg-indigo-600 hover:bg-indigo-700 shadow-lg text-md font-semibold gap-2">
                <Wand2 className="w-5 h-5" /> Generate with AI
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Generate Spoke Blueprint</DialogTitle>
                <DialogDescription>
                  Describe the application you want to build and our AI will draft a complete architectural blueprint for you.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <Textarea
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="E.g., I need a CRM application for a small dental clinic..."
                  className="min-h-[100px]"
                />
              </div>
              <Button onClick={handleGenerateAi} disabled={generatingAi || !aiPrompt.trim()} className="w-full">
                {generatingAi ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Wand2 className="w-4 h-4 mr-2" />}
                {generatingAi ? 'Generating...' : 'Generate Blueprint'}
              </Button>
            </DialogContent>
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" size="lg" className="gap-2 font-semibold">
                <Plus className="w-5 h-5" /> Create Blueprint
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Create New Blueprint</DialogTitle>
                <DialogDescription>
                  Start a fresh architectural blueprint from scratch.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input value={newBlueprintName} onChange={(e) => setNewBlueprintName(e.target.value)} placeholder="E.g., HR Portal" />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea value={newBlueprintDescription} onChange={(e) => setNewBlueprintDescription(e.target.value)} placeholder="Brief description..." />
                </div>
              </div>
              <Button onClick={handleCreateBlueprint} disabled={creatingBlueprint || !newBlueprintName.trim()} className="w-full">
                {creatingBlueprint ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                {creatingBlueprint ? 'Creating...' : 'Create Draft'}
              </Button>
            </DialogContent>
          </Dialog>

          <Button variant="outline" size="lg" className="gap-2 font-semibold border-indigo-200 text-indigo-600 hover:bg-indigo-50" onClick={() => loadProject(demoProject)}>
            <GitBranch className="w-5 h-5" /> Load Demo (Offline)
          </Button>

          <Button variant="outline" size="lg" className="gap-2 font-semibold text-rose-600 border-rose-200 hover:bg-rose-50" asChild>
            <Link to="/admin/design-time/cleanup">
              <ShieldAlert className="w-5 h-5" /> Schema Maintenance
            </Link>
          </Button>
        </div>
        {apiError && <p className="text-red-500 text-sm text-center">{apiError}</p>}
      </div>
    );
  }

  // ─── Compute layer summaries ──────────────────────────────
  const s = project.strategy;
  const a = project.architecture;
  const si = project.solution_intent;

  const totalL1 = (s?.capabilities?.experiences?.length || 0) + (s?.capabilities?.agents?.length || 0) + (s?.capabilities?.workflows?.length || 0) + (s?.capabilities?.integrations?.length || 0);
  const totalL2 = (s?.functions?.use_cases?.length || 0) + (s?.functions?.skills?.length || 0) + (s?.functions?.workflow_steps?.length || 0) + (s?.functions?.systems?.length || 0);
  const totalL3 = (s?.details?.user_stories?.length || 0) + (s?.details?.agent_tools?.length || 0) + (s?.details?.workflow_actions?.length || 0) + (s?.details?.specs?.length || 0);
  const totalTests = si?.test_cases?.length || 0;
  const passedTests = (si?.test_cases || []).filter((t: any) => t.status === 'Pass').length;

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-8 pb-24 px-4 md:px-8" data-testid="page-design-overview">
      {/* ── Header ────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-4 mb-2">
            <Button variant="ghost" size="sm" onClick={() => clearProject()} className="text-muted-foreground hover:text-foreground">
              ← Switch Blueprint
            </Button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight font-mono text-indigo-500 flex items-center gap-3">
            <Compass className="w-8 h-8" /> SOLUTION BLUEPRINT
          </h1>
          <div className="flex items-center gap-3 mt-2">
            <Badge variant="outline" className="bg-indigo-500/10 text-indigo-600 border-indigo-500/20 font-mono text-xs uppercase cursor-default">
              v{project.metadata.version}
            </Badge>
            {activeBlueprintId && (
              <Badge variant="outline" className={`text-xs font-mono uppercase ${
                syncStatus === 'saving' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' :
                syncStatus === 'error' ? 'bg-red-500/10 text-red-600 border-red-500/20' :
                'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
              }`}>
                {syncStatus === 'saving' ? '● Saving...' : syncStatus === 'error' ? '● Sync Error' : '● API Synced'}
              </Badge>
            )}
            {activeBlueprintId ? (
               <Badge variant={activeVersionStatus === 'PUBLISHED' ? 'default' : 'secondary'} className="text-xs uppercase ml-2 cursor-help" title={activeVersionStatus === 'PUBLISHED' ? 'This blueprint foundation is the active runtime contract' : 'This blueprint has unpublished changes'}>
                 {activeVersionStatus === 'PUBLISHED' ? '● ACTIVE FOUNDATION' : '○ DRAFT'}
               </Badge>
            ) : (
               <Badge variant="secondary" className="text-xs uppercase ml-2 cursor-help" title="This blueprint is not saved to the network">
                 ○ OFFLINE DRAFT
               </Badge>
            )}
            <span className="text-muted-foreground text-sm font-medium truncate max-w-md ml-2">{project.project_name}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" className="gap-2 text-xs font-semibold uppercase tracking-wider h-9" asChild>
             <Link to="/admin/design-time/io">
               <ArrowUpDown className="w-4 h-4" /> Import / Export
             </Link>
          </Button>
        </div>
      </div>



      {/* ── Pyramid Stats ─────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'L1 Capabilities', count: totalL1, icon: Target, color: 'text-violet-500', bg: 'bg-violet-500/10' },
          { label: 'L2 Functions', count: totalL2, icon: Layers, color: 'text-blue-500', bg: 'bg-blue-500/10' },
          { label: 'L3 Details', count: totalL3, icon: Wrench, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { label: 'Test Cases', count: totalTests, icon: CheckCircle2, color: 'text-amber-500', bg: 'bg-amber-500/10' },
          { label: 'Data Objects', count: (a.business_objects?.length || 0), icon: Database, color: 'text-orange-500', bg: 'bg-orange-500/10' },
        ].map(stat => (
          <Card key={stat.label} className="border bg-card shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                  <p className="text-3xl font-bold font-mono mt-1">{stat.count}</p>
                </div>
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${stat.bg} ${stat.color}`}>
                  <stat.icon className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ── Activate CTA ──────────────────────────────── */}
      {activeVersionStatus === 'DRAFT' && activeBlueprintId && (
        <Card className="border-indigo-200 shadow-md bg-indigo-50/50 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-bl-full flex items-start justify-end p-4">
            <Target className="w-12 h-12 text-indigo-500/20" />
          </div>
          <CardContent className="p-6 flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-indigo-900 flex items-center gap-2">
                Foundation Ready for Activation
              </h2>
              <p className="text-indigo-700/80 text-sm max-w-2xl">
                Activation implements data objects and state-based flow behavior, then locks this blueprint as the active runtime contract.
              </p>
              <div className="flex flex-wrap gap-2 pt-3">
                {activationPlanLoading ? (
                  <Badge variant="outline" className="gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Loading foundation plan</Badge>
                ) : activationPlan ? (
                  <>
                    <Badge variant="secondary">{activationPlan.counts.businessObjects || 0} Data Objects</Badge>
                    <Badge variant="secondary">{activationPlan.counts.stateModels || 0} State Models</Badge>
                    <Badge variant="secondary">{activationPlan.counts.stateFlowItems || 0} State Flow Items</Badge>
                    {(activationPlan.errors || []).length > 0 && <Badge variant="destructive">{activationPlan.errors?.length} Blocking Issues</Badge>}
                  </>
                ) : null}
              </div>
            </div>
            <div className="flex flex-col items-end gap-2 shrink-0">
              <Button 
                size="lg" 
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-2 min-w-[200px]"
                disabled={activating || activationPlanLoading || activationPlan?.canActivate === false || completeness.score < 100 || archCompleteness.score < 100}
                onClick={handleActivate}
              >
                {activating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Target className="w-5 h-5" />}
                {activating ? 'Activating Foundation...' : 'Activate Foundation'}
              </Button>
              {(completeness.score < 100 || archCompleteness.score < 100) && (
                 <p className="text-xs text-amber-600 font-semibold flex items-center gap-1">
                   <ShieldAlert className="w-3 h-3" /> Requires 100% Completeness
                 </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Three-Layer Pyramid Cards ─────────────────── */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold font-mono tracking-tight text-foreground flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-indigo-500" /> BLUEPRINT LAYERS
        </h2>
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Strategy */}
          <LayerCard
            title="Strategy"
            subtitle="L1 Capabilities"
            description="Problem/solution context, user groups, value streams, and high-level capability definitions."
            href="/admin/design-time/strategy"
            gradient="from-violet-500 to-purple-600"
            icon={Target}
            badge={activeVersionStatus === 'PUBLISHED' ? <Badge variant="secondary" className="bg-slate-200">● LOCKED</Badge> : undefined}
            stats={[
              { label: 'Completeness', value: <span className={completeness.score === 100 ? 'text-emerald-500' : 'text-amber-500'}>{completeness.score}%</span> },
              { label: 'L1 Capabilities', value: totalL1 },
              { label: 'User Groups', value: s.user_groups.length },
            ]}
          />
          {/* Architecture */}
          <LayerCard
            title="Architecture"
            subtitle="L2 Functions"
            description="Structural decomposition: use cases, skills, systems, data objects, flows, and state models."
            href="/admin/design-time/architecture"
            gradient="from-blue-500 to-cyan-600"
            icon={Layers}
            badge={activeVersionStatus === 'PUBLISHED' ? <Badge variant="secondary" className="bg-slate-200">● LOCKED</Badge> : undefined}
            onClick={(e) => {
              if (completeness.score < 100 && activeVersionStatus !== 'PUBLISHED') {
                e.preventDefault();
                setShowIncompleteDialog(true);
              }
            }}
            stats={[
              { label: 'Functions', value: totalL2 },
              { label: 'Data Objects', value: (a.business_objects?.length || 0) },
              { label: 'Flow Items', value: (a.flow_items?.length || 0) },
              { label: 'State Models', value: (a.state_models?.length || 0) },
            ]}
          />
          {/* Solution Intent */}
          <LayerCard
            title="Solution Intent"
            subtitle="L3 Details"
            description="Buildable specs: user stories, agent tools, specs, config steps, test cases, and phases."
            href="/admin/design-time/solution-intent"
            gradient="from-emerald-500 to-teal-600"
            icon={Wrench}
            disabled={activeVersionStatus === 'DRAFT'}
            disabledReason="Activate Foundation first"
            stats={[
              { label: 'User Stories', value: s?.details?.user_stories?.length || 0 },
              { label: 'Test Cases', value: `${passedTests}/${totalTests}` },
              { label: 'Phases', value: si.phases.length },
              { label: 'Demos', value: si.demos.length },
            ]}
          />
        </div>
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
          <div className="flex justify-end pt-2 gap-2">
            <Button variant="outline" onClick={() => setShowIncompleteDialog(false)}>Close</Button>
            <Button asChild><Link to="/admin/design-time/strategy-completeness">Review Completeness</Link></Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Quick Domain Breakdown ─────────────────────── */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold font-mono tracking-tight text-foreground flex items-center gap-2">
          <Box className="w-5 h-5 text-indigo-500" /> CAPABILITY DOMAINS
        </h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { domain: 'Experiences', l1: s?.capabilities?.experiences?.length || 0, l2: s?.functions?.use_cases?.length || 0, l3: s?.details?.user_stories?.length || 0, icon: Users, color: 'text-violet-500' },
            { domain: 'Agents', l1: s?.capabilities?.agents?.length || 0, l2: s?.functions?.skills?.length || 0, l3: s?.details?.agent_tools?.length || 0, icon: Zap, color: 'text-blue-500' },
            { domain: 'Workflows', l1: s?.capabilities?.workflows?.length || 0, l2: s?.functions?.workflow_steps?.length || 0, l3: s?.details?.workflow_actions?.length || 0, icon: Workflow, color: 'text-emerald-500' },
            { domain: 'Integrations', l1: s?.capabilities?.integrations?.length || 0, l2: s?.functions?.systems?.length || 0, l3: s?.details?.specs?.length || 0, icon: Shield, color: 'text-amber-500' },
          ].map(d => (
            <Card key={d.domain} className="border bg-card shadow-sm hover:shadow-md transition-all">
              <CardContent className="p-4 space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b">
                  <d.icon className={`w-4 h-4 ${d.color}`} />
                  <span className="text-sm font-semibold">{d.domain}</span>
                </div>
                <div className="flex items-center justify-between text-center bg-muted/20 rounded-lg p-2 border">
                  <div className="flex flex-col items-center flex-1">
                    <p className="text-xl font-bold font-mono text-foreground">{d.l1}</p>
                    <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider">L1</p>
                  </div>
                  <div className="w-px h-8 bg-border" />
                  <div className="flex flex-col items-center flex-1">
                    <p className="text-xl font-bold font-mono text-foreground">{d.l2}</p>
                    <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider">L2</p>
                  </div>
                  <div className="w-px h-8 bg-border" />
                  <div className="flex flex-col items-center flex-1">
                    <p className="text-xl font-bold font-mono text-foreground">{d.l3}</p>
                    <p className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider">L3</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* ── Phase Progress & Test Health ─────────────── */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold font-mono tracking-tight text-foreground flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-indigo-500" /> DELIVERY PROGRESS
        </h2>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Active Phase */}
          <Card className="border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Target className="w-4 h-4 text-emerald-500" /> Active Phase
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(() => {
                const activePhase = si.phases.find(p => p.phase_id === si.active_phase_id);
                if (!activePhase) return <p className="text-sm text-muted-foreground italic">No active phase set.</p>;
                const activeIdx = si.phases.findIndex(p => p.phase_id === si.active_phase_id);
                return (
                  <>
                    <div className="flex items-center gap-3">
                      <Badge className="bg-emerald-500 text-white text-xs font-mono uppercase">{activePhase.phase_id}</Badge>
                      <span className="text-lg font-bold">{activePhase.name}</span>
                    </div>
                    {/* Phase Timeline */}
                    <div className="flex items-center gap-1">
                      {si.phases.map((ph, i) => (
                        <div key={ph.phase_id} className="flex items-center gap-1 flex-1">
                          <div className={`h-2 rounded-full flex-1 transition-all ${
                            i < activeIdx ? 'bg-emerald-500' :
                            i === activeIdx ? 'bg-emerald-500 animate-pulse' :
                            'bg-muted/50'
                          }`} title={ph.name} />
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground font-mono">
                      <span>PH-01</span>
                      <span>Phase {activeIdx + 1} of {si.phases.length}</span>
                      <span>PH-0{si.phases.length}</span>
                    </div>
                  </>
                );
              })()}
            </CardContent>
          </Card>

          {/* Test Health */}
          <Card className="border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" /> Test Health
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-baseline gap-3">
                <span className="text-4xl font-bold font-mono text-emerald-500">{passedTests}</span>
                <span className="text-lg text-muted-foreground font-mono">/ {totalTests}</span>
                <Badge variant="secondary" className="ml-auto text-xs font-mono">
                  {totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0}%
                </Badge>
              </div>
              <div className="w-full bg-muted/50 rounded-full h-3 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all duration-500"
                  style={{ width: totalTests > 0 ? `${(passedTests / totalTests) * 100}%` : '0%' }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{passedTests} Pass</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span>{totalTests - passedTests} Remaining</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Quick Links ─────────────────────────────── */}
      <div className="flex items-center gap-3 pt-4">
        <Button variant="outline" className="gap-2 text-xs font-semibold" asChild>
          <Link to="/admin/design-time/io">
            <ArrowUpDown className="w-4 h-4" /> Import / Export
          </Link>
        </Button>
      </div>

      {/* SYNCED ASSETS PANEL */}
      {syncedAssets && (syncedAssets.schemas.length > 0 || syncedAssets.pages.length > 0) && (
        <Card className="mt-8 border-indigo-200 shadow-md">
          <CardHeader className="bg-indigo-50/50">
            <CardTitle className="text-xl text-indigo-700 flex items-center gap-2">
              <Cloud className="w-6 h-6" /> Synced Runtime Assets
            </CardTitle>
            <CardDescription className="text-indigo-600/80">
              The following production stubs were generated by the blueprint and are now available in your workspace modules.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid md:grid-cols-2 gap-6">
              {syncedAssets.schemas.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Database className="w-4 h-4" /> Data Objects
                  </h3>
                  <div className="space-y-2">
                    {syncedAssets.schemas.map(schema => (
                      <div key={schema.id} className="flex items-center justify-between p-3 border rounded-md hover:bg-slate-50">
                        <span className="font-medium text-sm">{schema.name}</span>
                        <Link to="/admin/data-objects/data">
                          <Button variant="ghost" size="sm" className="h-8 gap-1 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50">
                            Configure <ChevronRight className="w-3 h-3" />
                          </Button>
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {syncedAssets.pages.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Page Details
                  </h3>
                  <div className="space-y-3">
                    {syncedAssets.pages.map(page => {
                      const isExpanded = expandedPage === page.id;
                      const isGenerating = isGeneratingPage[page.id];

                      return (
                        <div key={page.id} className={`border rounded-md transition-all ${isExpanded ? 'bg-indigo-50/30 border-indigo-200' : 'hover:bg-slate-50'}`}>
                          <div className="flex items-center justify-between p-3">
                            <div className="flex flex-col">
                              <span className="font-medium text-sm">{page.title}</span>
                              <span className="text-xs text-muted-foreground">/{page.slug}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button 
                                variant={isExpanded ? "secondary" : "ghost"} 
                                size="sm" 
                                onClick={() => setExpandedPage(isExpanded ? null : page.id)}
                                className={`h-8 gap-1 ${isExpanded ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200' : 'text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50'}`}
                              >
                                <Wand2 className="w-3 h-3" /> AI Design
                              </Button>
                              <Link to="/admin/page-builder/pages">
                                <Button variant="ghost" size="sm" className="h-8 gap-1 text-slate-600 hover:text-slate-800">
                                  Builder <ChevronRight className="w-3 h-3" />
                                </Button>
                              </Link>
                            </div>
                          </div>
                          
                          {isExpanded && (
                            <div className="px-3 pb-3 pt-1 border-t border-indigo-100 animate-in slide-in-from-top-2">
                              <div className="bg-white p-3 rounded-md border shadow-sm space-y-3 mt-1">
                                <div>
                                  <label className="text-xs font-semibold text-slate-600 mb-1 block">Generation Prompt</label>
                                  <Textarea 
                                    placeholder="E.g., I want a dashboard layout with a hero header, key metrics grid, and a data table." 
                                    value={prompts[page.id] || ''}
                                    onChange={(e) => setPrompts({ ...prompts, [page.id]: e.target.value })}
                                    className="min-h-[80px] text-sm resize-y"
                                  />
                                </div>
                                <div className="flex items-center gap-2 justify-end">
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    disabled={isGenerating || !(prompts[page.id]?.trim())}
                                    onClick={() => handleGeneratePageDesign(page.id, 'block')}
                                    className="text-xs h-8"
                                  >
                                    {isGenerating ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Layers className="w-3 h-3 mr-1" />}
                                    Generate Block Layout
                                  </Button>
                                  <Button 
                                    variant="default" 
                                    size="sm"
                                    disabled={isGenerating || !(prompts[page.id]?.trim())}
                                    onClick={() => handleGeneratePageDesign(page.id, 'advanced')}
                                    className="text-xs h-8 bg-indigo-600 hover:bg-indigo-700"
                                  >
                                    {isGenerating ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Code className="w-3 h-3 mr-1" />}
                                    Generate Advanced App
                                  </Button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}



// ─── Layer Card Component ────────────────────────────────────

function LayerCard({ title, subtitle, description, href, gradient, icon: Icon, stats, onClick, badge, disabled, disabledReason }: {
  title: string; subtitle: string; description: string; href: string;
  gradient: string; icon: React.ElementType;
  stats: { label: string; value: string | number | React.ReactNode }[];
  onClick?: (e: React.MouseEvent) => void;
  badge?: React.ReactNode;
  disabled?: boolean;
  disabledReason?: string;
}) {
  return (
    <div className="relative h-full group" title={disabled ? disabledReason : ''}>
      <Link 
        to={disabled ? "#" : href} 
        className={`block h-full ${disabled ? 'pointer-events-none opacity-60' : ''}`} 
        onClick={(e) => {
          if (disabled) e.preventDefault();
          if (onClick) onClick(e);
        }}
      >
        <Card className={`relative overflow-hidden border shadow-sm transition-all duration-300 h-full ${disabled ? 'bg-muted/50' : 'hover:shadow-xl group-hover:border-indigo-500/30'}`}>
          <div className={`absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r ${gradient}`} />
          <CardHeader className="pb-2 pt-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="uppercase tracking-widest text-[10px] font-bold">{subtitle}</Badge>
                {badge}
              </div>
              {!disabled && <ChevronRight className="w-5 h-5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />}
            </div>
            <div className="flex items-center gap-3 mt-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center bg-gradient-to-br ${gradient} text-white shadow-md ${disabled ? 'grayscale' : ''}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold">{title}</CardTitle>
              </div>
            </div>
            <CardDescription className="text-sm font-medium pt-2 leading-relaxed">{description}</CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="grid grid-cols-2 gap-3">
              {stats.map(s => (
                <div key={s.label} className="bg-muted/40 rounded-md px-3 py-2">
                  <p className="text-lg font-bold font-mono">{s.value}</p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{s.label}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </Link>
      {disabled && disabledReason && (
        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
          <div className="bg-background/95 backdrop-blur-sm border shadow-lg px-4 py-2 rounded-lg font-semibold text-sm flex items-center gap-2 text-muted-foreground">
            <ShieldAlert className="w-4 h-4 text-destructive" /> {disabledReason}
          </div>
        </div>
      )}
    </div>
  );
}
