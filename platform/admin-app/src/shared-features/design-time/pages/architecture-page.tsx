import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useBlueprintStore } from '../store/blueprint-store';
import { Card, CardContent, Button, Badge, Input, Textarea } from '@appsimple/ui';
import { Layers, ChevronLeft, Database, Workflow, FileText, Plus, Trash2, ChevronDown, ChevronRight, Server, Building2, Plug, AlertCircle, CheckCircle2, ExternalLink, Wand2, Loader2 } from 'lucide-react';
import type { ArchitectureLayer, StrategyLayer } from '../types/design-time-project';
import { useAnchorScroll, getEntityAnchorId } from '../utils/anchor-utils';
import { useAuth } from '../../core/providers/auth-provider';

type ArchTab = 'pages' | 'information' | 'process' | 'resources';

export function ArchitecturePage() {
  const project = useBlueprintStore(state => state.project);
  const [activeTab, setActiveTab] = useState<ArchTab>('pages');
  const { token } = useAuth();
  useAnchorScroll([activeTab]);

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-muted-foreground">No project loaded. <Link to="/admin/design-time" className="text-indigo-500 underline">Return to Hub</Link></p>
      </div>
    );
  }

  const a = project.architecture;

  const tabs: { key: ArchTab; label: string; count: number; icon: React.ElementType }[] = [
    { key: 'pages', label: 'Pages', count: a.pages?.length || 0, icon: FileText },
    { key: 'information', label: 'Information', count: a.business_objects.length, icon: Database },
    { key: 'process', label: 'Process', count: a.flow_items.length + a.state_models.length, icon: Workflow },
    { key: 'resources', label: 'Resources', count: (project.strategy.capabilities.foundations?.length || 0) + (project.strategy.capabilities.integrations?.length || 0) + a.system_components.length, icon: Server },
  ];

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-24 px-4 md:px-8" data-testid="page-architecture">
      {/* ── Header ────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
          <Link to="/admin/design-time"><ChevronLeft className="w-4 h-4" /></Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight font-mono text-blue-500 flex items-center gap-3">
            <Layers className="w-7 h-7" /> ARCHITECTURE
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">System Structure — Information models, process flows, and platform resources</p>
        </div>
      </div>
      <div className="h-1.5 rounded-full bg-gradient-to-r from-blue-500 to-cyan-600" />

      {/* ── Tabs ──────────────────────────────────────── */}
      <div className="flex items-center gap-1 border-b overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors border-b-2 whitespace-nowrap ${
              activeTab === tab.key
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
            <Badge variant="secondary" className="text-[10px] font-mono px-1.5 py-0">{tab.count}</Badge>
          </button>
        ))}
      </div>

      {/* ── Tab Content ───────────────────────────────── */}
      {activeTab === 'pages' && <PagesPanel arch={a} strategy={project.strategy} token={token} />}
      {activeTab === 'information' && <InformationPanel arch={a} strategy={project.strategy} token={token} />}
      {activeTab === 'process' && <ProcessPanel arch={a} strategy={project.strategy} token={token} />}
      {activeTab === 'resources' && <ResourcesPanel arch={a} strategy={project.strategy} token={token} />}

      {/* Quick Links */}
      <div className="flex items-center gap-3 pt-4">
        <Button variant="outline" size="sm" className="gap-2 text-xs font-semibold" asChild>
          <Link to="/admin/design-time">
            <ChevronLeft className="w-3.5 h-3.5" /> Hub
          </Link>
        </Button>
        <Button variant="outline" size="sm" className="gap-2 text-xs font-semibold" asChild>
          <Link to="/admin/design-time/strategy">
            Strategy
          </Link>
        </Button>
        <Button variant="outline" size="sm" className="gap-2 text-xs font-semibold" asChild>
          <Link to="/admin/design-time/solution-intent">
            Solution Intent →
          </Link>
        </Button>
      </div>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// Traceability helper — TraceabilityBadges
// ═══════════════════════════════════════════════════════════════

function TraceabilityBadges({ entityId, entityType }: { entityId: string; entityType: 'page' | 'business_object' | 'flow_item' | 'state_model' | 'system_component' }) {
  const project = useBlueprintStore(state => state.project);
  if (!project) return null;

  const l1Refs = new Map<string, { id: string, name: string }>();
  const l2Refs = new Map<string, { id: string, name: string }>();
  const l3Refs = new Map<string, { id: string, name: string }>();

  // Extract collections
  const allL1s = Object.values(project.strategy.capabilities).flat() as any[];
  const allL2s = Object.values(project.strategy.functions).flat() as any[];
  
  const dKeys = ['user_stories', 'agent_tools', 'workflow_actions', 'specs', 'configurations'];
  const allL3s = dKeys.flatMap(k => (project.strategy.details as any)[k] || []);

  const addL2AndL1 = (l2Id: string) => {
    const l2 = allL2s.find(f => f.function_id === l2Id);
    if (l2) {
      l2Refs.set(l2.function_id, { id: l2.function_id, name: l2.name });
      const l1 = allL1s.find(c => c.capability_id === l2.capability_ref);
      if (l1) l1Refs.set(l1.capability_id, { id: l1.capability_id, name: l1.name });
    }
  };

  const addL3AndAncestors = (l3Id: string) => {
    const l3 = allL3s.find(s => s.detail_id === l3Id);
    if (l3) {
      l3Refs.set(l3.detail_id, { id: l3.detail_id, name: l3.name });
      addL2AndL1(l3.function_ref);
    }
  };

  if (entityType === 'page') {
    project.strategy.functions.use_cases.forEach((uc: any) => {
      const p = uc.pages?.find((x: any) => x.page_id === entityId);
      if (p) {
        addL2AndL1(uc.function_id);
        p.linked_user_stories?.forEach((link: any) => addL3AndAncestors(link.detail_ref_id));
      }
    });
  } else if (entityType === 'business_object') {
    allL2s.forEach(l2 => {
      if (l2.business_object_refs?.includes(entityId)) addL2AndL1(l2.function_id);
    });
    allL3s.forEach(l3 => {
      if (l3.business_object_refs?.includes(entityId)) addL3AndAncestors(l3.detail_id);
    });
  } else if (entityType === 'flow_item') {
    allL2s.forEach(l2 => {
      if (l2.flow_item_refs?.includes(entityId)) addL2AndL1(l2.function_id);
    });
    allL3s.forEach(l3 => {
      if (l3.flow_item_refs?.includes(entityId)) addL3AndAncestors(l3.detail_id);
    });
  } else if (entityType === 'state_model') {
    allL2s.forEach(l2 => {
      if (l2.state_model_refs?.includes(entityId)) addL2AndL1(l2.function_id);
    });
    allL3s.forEach(l3 => {
      if (l3.state_model_refs?.includes(entityId)) addL3AndAncestors(l3.detail_id);
    });
  } else if (entityType === 'system_component') {
    allL2s.forEach(l2 => {
      if (l2.system_component_refs?.includes(entityId)) addL2AndL1(l2.function_id);
    });
    allL3s.forEach(l3 => {
      if (l3.system_component_refs?.includes(entityId)) addL3AndAncestors(l3.detail_id);
    });
  }

  const l1Arr = Array.from(l1Refs.values());
  const l2Arr = Array.from(l2Refs.values());
  const l3Arr = Array.from(l3Refs.values());

  if (l1Arr.length === 0 && l2Arr.length === 0 && l3Arr.length === 0) return null;

  return (
    <div className="pt-3 border-t border-dashed mt-3">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Traceability</p>
      <div className="flex flex-col gap-2">
        {l1Arr.length > 0 && (
          <div className="flex items-start gap-2">
            <Badge variant="secondary" className="text-[8px] mt-0.5 shrink-0 bg-violet-500/10 text-violet-500 border-violet-500/20">L1</Badge>
            <div className="flex flex-wrap gap-1">
              {l1Arr.map(item => (
                <Link key={item.id} to={`/admin/design-time/capability/${item.id}`} title={item.name}>
                  <Badge variant="outline" className="text-[9px] font-mono cursor-pointer hover:bg-violet-500/10 transition-colors truncate max-w-[150px]">{item.id}</Badge>
                </Link>
              ))}
            </div>
          </div>
        )}
        {l2Arr.length > 0 && (
          <div className="flex items-start gap-2">
            <Badge variant="secondary" className="text-[8px] mt-0.5 shrink-0 bg-blue-500/10 text-blue-500 border-blue-500/20">L2</Badge>
            <div className="flex flex-wrap gap-1">
              {l2Arr.map(item => (
                <Link key={item.id} to={`/admin/design-time/function/${item.id}`} title={item.name}>
                  <Badge variant="outline" className="text-[9px] font-mono cursor-pointer hover:bg-blue-500/10 transition-colors truncate max-w-[150px]">{item.id}</Badge>
                </Link>
              ))}
            </div>
          </div>
        )}
        {l3Arr.length > 0 && (
          <div className="flex items-start gap-2">
            <Badge variant="secondary" className="text-[8px] mt-0.5 shrink-0 bg-emerald-500/10 text-emerald-500 border-emerald-500/20">L3</Badge>
            <div className="flex flex-wrap gap-1">
              {l3Arr.map(item => (
                <span key={item.id} title={item.name}>
                  <Badge variant="outline" className="text-[9px] font-mono bg-muted/30 truncate max-w-[150px]">{item.id}</Badge>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PagesPanel({ arch, strategy, token }: { arch: ArchitectureLayer; strategy: StrategyLayer, token: string | null }) {
  const store = useBlueprintStore();
  const [isGenerating, setIsGenerating] = useState(false);
  const items = arch.pages || [];

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const existingSlugs = items.map((p: any) => p.route_path || p.slug);
      const prompt = `Generate Architecture Pages. Strategy: ${JSON.stringify(strategy.capabilities.experiences)}. Avoid slugs: ${existingSlugs.join(', ')}. Return ONLY a JSON array of objects with keys: title, slug, component. No markdown.`;
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ agentId: 'blueprint-architect', message: prompt })
      });
      const data = await res.json();
      const generated = JSON.parse(data.text.trim().replace(/^```json/, '').replace(/```$/, ''));
      generated.forEach((p: any) => store.addPage(p));
    } catch (e) { alert('Generation failed'); }
    finally { setIsGenerating(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo-500" /> Pages
        </h3>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1.5 text-xs bg-indigo-50/50 hover:bg-indigo-100 text-indigo-700 border-indigo-200" onClick={handleGenerate} disabled={isGenerating}>
            {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
            Auto-Generate
          </Button>
          <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => store.addPage()}>
            <Plus className="w-3.5 h-3.5" /> Add Page
          </Button>
        </div>
      </div>

      {items.length === 0 ? (
        <Card className="border border-dashed"><CardContent className="p-8 text-center text-muted-foreground text-sm">No pages defined.</CardContent></Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((page: any) => (
            <Card key={page.page_id || page.id} className="border shadow-sm hover:shadow-md transition-all">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-500" />
                    <span className="font-semibold text-sm truncate max-w-[150px]">{page.title || page.name || 'Untitled Page'}</span>
                  </div>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive/60 hover:text-destructive shrink-0" onClick={() => store.deletePage(page.page_id || page.id)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
                
                <div className="space-y-3 pt-2">
                  <div className="grid grid-cols-2 gap-2 bg-muted/20 p-2 rounded-md">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] uppercase font-semibold text-muted-foreground">Slug</span>
                      <span className="text-xs font-mono truncate">{page.slug || page.route_path || '/'}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] uppercase font-semibold text-muted-foreground">Component</span>
                      <span className="text-xs truncate">{page.component || page.layout_component || 'StandardPage'}</span>
                    </div>
                  </div>
                  <div className="pt-2 flex justify-end">
                    <Link to={`/admin/design-time/page/${page.page_id || page.id}`} className="w-full">
                      <Button variant="outline" size="sm" className="h-8 text-[11px] w-full bg-indigo-50/50 hover:bg-indigo-100 border-indigo-200 text-indigo-700">Plan Page Context</Button>
                    </Link>
                  </div>
                  <TraceabilityBadges entityId={page.page_id || page.id} entityType="page" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// INFORMATION PANEL — Business Objects
// ═══════════════════════════════════════════════════════════════

function InformationPanel({ arch, strategy, token }: { arch: ArchitectureLayer; strategy: StrategyLayer; token: string | null }) {
  const store = useBlueprintStore();
  const [isGenerating, setIsGenerating] = useState(false);
  const items = arch.business_objects;

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const existingNames = items.map((bo: any) => (bo.name || '').toLowerCase());
      const prompt = `Generate the Information (Business Objects) tab. Context Strategy: ${JSON.stringify(strategy)}. Avoid these existing objects: ${existingNames.join(', ')}. Return ONLY a JSON array of objects with keys: name (PascalCase), description. No markdown blocks.`;
      
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ agentId: 'blueprint-architect', message: prompt })
      });
      
      const data = await res.json();
      const generated = JSON.parse(data.text.trim().replace(/^```json/, '').replace(/```$/, ''));
      
      generated.forEach((bo: any) => {
        if (!existingNames.includes((bo.name || '').toLowerCase())) {
          store.addBusinessObject({ name: bo.name, description: bo.description || `AI Generated object for ${bo.name}`, object_type: 'Master' });
        }
      });
    } catch (err) {
      console.error(err);
      alert('Failed to generate architecture information.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Database className="w-5 h-5 text-blue-500" /> Business Objects
        </h3>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1.5 text-xs bg-blue-50/50 hover:bg-blue-100 text-blue-700 border-blue-200" onClick={handleGenerate} disabled={isGenerating}>
            {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
            Auto-Generate
          </Button>
          <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => store.addBusinessObject()}>
            <Plus className="w-3.5 h-3.5" /> Add Object
          </Button>
        </div>
      </div>

      {items.length === 0 ? (
        <Card className="border border-dashed"><CardContent className="p-8 text-center text-muted-foreground text-sm">No business objects defined. Click Add to create one.</CardContent></Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((bo: any) => (
            <Card key={bo.object_id} className="border shadow-sm hover:shadow-md transition-all">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <Database className="w-4 h-4 text-blue-500 shrink-0" />
                    <span className="font-semibold text-sm truncate" title={bo.name || 'Untitled'}>{bo.name || 'Untitled Object'}</span>
                  </div>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive/60 hover:text-destructive shrink-0" onClick={() => store.deleteBusinessObject(bo.object_id)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
                
                <div className="space-y-3 pt-2">
                  <div className="grid grid-cols-2 gap-2 bg-muted/20 p-2 rounded-md">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] uppercase font-semibold text-muted-foreground">Type</span>
                      <span className="text-xs truncate">{bo.object_type || 'Master'}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] uppercase font-semibold text-muted-foreground">Attributes</span>
                      <span className="text-xs truncate">{(bo.attributes || []).length} defined</span>
                    </div>
                  </div>
                  <div className="pt-2 flex justify-end">
                    <Link to={`/admin/design-time/business-object/${bo.object_id}`} className="w-full">
                      <Button variant="outline" size="sm" className="h-8 text-[11px] w-full bg-blue-50/50 hover:bg-blue-100 border-blue-200 text-blue-700">Plan Object Context</Button>
                    </Link>
                  </div>
                  <TraceabilityBadges entityId={bo.object_id} entityType="business_object" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// PROCESS PANEL — Flow Items + State Models
// ═══════════════════════════════════════════════════════════════

function ProcessPanel({ arch, strategy, token }: { arch: ArchitectureLayer; strategy: StrategyLayer; token: string | null }) {
  const store = useBlueprintStore();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [isGeneratingFlows, setIsGeneratingFlows] = useState(false);
  const [isGeneratingStates, setIsGeneratingStates] = useState(false);

  const handleGenerateFlows = async () => {
    setIsGeneratingFlows(true);
    try {
      const existingNames = arch.flow_items.map((fi: any) => (fi.name || '').toLowerCase());
      const prompt = `Generate Flow Items for Process tab. Strategy Workflows: ${JSON.stringify(strategy.capabilities.workflows)}. Return ONLY a JSON array of objects with keys: name, type ("Input Package"|"Output Package"), description. No markdown.`;
      
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ agentId: 'blueprint-architect', message: prompt })
      });
      const data = await res.json();
      const generated = JSON.parse(data.text.trim().replace(/^```json/, '').replace(/```$/, ''));
      
      generated.forEach((fi: any) => {
        if (!existingNames.includes((fi.name || '').toLowerCase())) {
          store.addFlowItem({ name: fi.name, flow_item_type: fi.type, description: fi.description });
        }
      });
    } catch (err) {
      console.error(err);
      alert('Failed to generate flow items.');
    } finally {
      setIsGeneratingFlows(false);
    }
  };

  const handleGenerateStates = async () => {
    setIsGeneratingStates(true);
    try {
      const boNames = arch.business_objects.map(bo => bo.name);
      const prompt = `Generate State Models for Process tab. Business Objects: ${JSON.stringify(boNames)}. Return ONLY a JSON array of objects with keys: target_object (must match a business object name exactly), states (array of strings, e.g. ["Draft", "Active", "Closed"]). No markdown.`;
      
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ agentId: 'blueprint-architect', message: prompt })
      });
      const data = await res.json();
      const generated = JSON.parse(data.text.trim().replace(/^```json/, '').replace(/```$/, ''));
      
      const existingRefs = arch.state_models.map((sm: any) => sm.applies_to_ref);
      generated.forEach((sm: any) => {
        const bo = arch.business_objects.find(b => b.name === sm.target_object);
        if (bo && !existingRefs.includes(bo.object_id)) {
           const states = sm.states.map((s: string, idx: number) => ({
             state_id: `st_${Date.now()}_${idx}`, name: s, type: idx === 0 ? 'Initial' : (idx === sm.states.length - 1 ? 'Final' : 'Intermediate')
           }));
           store.addStateModel({ name: bo.name + ' Lifecycle', applies_to_ref: bo.object_id, applies_to_type: 'Business Object', states });
        }
      });
    } catch (err) {
      console.error(err);
      alert('Failed to generate state models.');
    } finally {
      setIsGeneratingStates(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Flow Items */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-500" /> Flow Items
            <Badge variant="secondary" className="text-[10px] font-mono">{arch.flow_items.length}</Badge>
          </h3>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs bg-emerald-50/50 hover:bg-emerald-100 text-emerald-700 border-emerald-200" onClick={handleGenerateFlows} disabled={isGeneratingFlows}>
              {isGeneratingFlows ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
              Auto-Generate
            </Button>
            <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => store.addFlowItem()}>
              <Plus className="w-3.5 h-3.5" /> Add Flow
            </Button>
          </div>
        </div>
        {arch.flow_items.length === 0 ? (
          <Card className="border border-dashed"><CardContent className="p-6 text-center text-muted-foreground text-sm">No flow items defined.</CardContent></Card>
        ) : (
          <div className="space-y-2">
            {arch.flow_items.map(fi => {
              const isOpen = expanded === fi.flow_item_id;
              return (
                <Card key={fi.flow_item_id} id={getEntityAnchorId(fi.flow_item_id)} className="border shadow-sm">
                  <div className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/30 transition-colors" onClick={() => setExpanded(isOpen ? null : fi.flow_item_id)}>
                    {isOpen ? <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />}
                    <Badge variant="outline" className="font-mono text-[10px] shrink-0">{fi.flow_item_id}</Badge>
                    <p className="text-sm font-medium flex-1 truncate">{fi.name || 'Untitled'}</p>
                    <Badge variant="secondary" className="text-[9px] shrink-0">{fi.flow_item_type}</Badge>
                    <Badge variant="secondary" className="text-[9px] shrink-0">{fi.source_type}</Badge>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive/60 hover:text-destructive shrink-0" onClick={(e: React.MouseEvent) => { e.stopPropagation(); store.deleteFlowItem(fi.flow_item_id); }}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  {isOpen && (
                    <div className="px-4 pb-4 space-y-3 border-t pt-3 bg-muted/10">
                      <div className="grid md:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Name</label>
                          <Input value={fi.name || ''} onChange={(e: React.ChangeEvent<HTMLInputElement>) => store.updateFlowItem(fi.flow_item_id, { name: e.target.value })} className="text-sm" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Type</label>
                          <select value={fi.flow_item_type || 'Input Package'} onChange={(e) => store.updateFlowItem(fi.flow_item_id, { flow_item_type: e.target.value as any })} className="w-full h-9 rounded-md border bg-transparent px-3 text-sm">
                            <option value="Input Package">Input Package</option>
                            <option value="Review Package">Review Package</option>
                            <option value="Output Package">Output Package</option>
                            <option value="Decision Package">Decision Package</option>
                            <option value="Generated Artifact">Generated Artifact</option>
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Source</label>
                          <select value={fi.source_type || 'Internal'} onChange={(e) => store.updateFlowItem(fi.flow_item_id, { source_type: e.target.value as any })} className="w-full h-9 rounded-md border bg-transparent px-3 text-sm">
                            <option value="Internal">Internal</option>
                            <option value="External">External</option>
                            <option value="Automated">Automated</option>
                          </select>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</label>
                        <Textarea value={fi.description || ''} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => store.updateFlowItem(fi.flow_item_id, { description: e.target.value })} className="min-h-[60px] text-sm" />
                      </div>
                      <div className="pt-2 flex justify-end">
                        <Link to={`/admin/design-time/flow-item/${fi.flow_item_id}`} className="w-full">
                          <Button variant="outline" size="sm" className="h-8 text-[11px] w-full bg-emerald-50/50 hover:bg-emerald-100 border-emerald-200 text-emerald-700">Plan Flow Context</Button>
                        </Link>
                      </div>
                      {/* Traceability */}
                      <TraceabilityBadges entityId={fi.flow_item_id} entityType="flow_item" />
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* State Models */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Workflow className="w-5 h-5 text-amber-500" /> State Models
            <Badge variant="secondary" className="text-[10px] font-mono">{arch.state_models.length}</Badge>
          </h3>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs bg-amber-50/50 hover:bg-amber-100 text-amber-700 border-amber-200" onClick={handleGenerateStates} disabled={isGeneratingStates}>
              {isGeneratingStates ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
              Auto-Generate
            </Button>
            <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => store.addStateModel()}>
              <Plus className="w-3.5 h-3.5" /> Add State Model
            </Button>
          </div>
        </div>
        {arch.state_models.length === 0 ? (
          <Card className="border border-dashed"><CardContent className="p-6 text-center text-muted-foreground text-sm">No state models defined.</CardContent></Card>
        ) : (
          <div className="space-y-2">
            {arch.state_models.map(sm => {
              const isOpen = expanded === sm.state_model_id;
              return (
                <Card key={sm.state_model_id} id={getEntityAnchorId(sm.state_model_id)} className="border shadow-sm">
                  <div className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/30 transition-colors" onClick={() => setExpanded(isOpen ? null : sm.state_model_id)}>
                    {isOpen ? <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />}
                    <Badge variant="outline" className="font-mono text-[10px] shrink-0">{sm.state_model_id}</Badge>
                    <p className="text-sm font-medium flex-1 truncate">{sm.name || 'Untitled'}</p>
                    <Badge variant="secondary" className="text-[9px] shrink-0">Applies: {sm.applies_to_type}</Badge>
                    <Badge variant="secondary" className="text-[9px] shrink-0">{sm.states?.length || 0} states</Badge>
                    <Badge variant="secondary" className="text-[9px] shrink-0">{sm.transitions?.length || 0} transitions</Badge>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive/60 hover:text-destructive shrink-0" onClick={(e: React.MouseEvent) => { e.stopPropagation(); store.deleteStateModel(sm.state_model_id); }}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  {isOpen && (
                    <div className="px-4 pb-4 space-y-4 border-t pt-3 bg-muted/10">
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Name</label>
                          <Input value={sm.name || ''} onChange={(e: React.ChangeEvent<HTMLInputElement>) => store.updateStateModel(sm.state_model_id, { name: e.target.value })} className="text-sm" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Applies To</label>
                          <Input value={sm.applies_to_ref || ''} onChange={(e: React.ChangeEvent<HTMLInputElement>) => store.updateStateModel(sm.state_model_id, { applies_to_ref: e.target.value })} className="text-sm font-mono" />
                        </div>
                      </div>
                      {/* States */}
                      {sm.states && sm.states.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">States</p>
                          <div className="flex flex-wrap gap-2">
                            {sm.states.map((st: any) => (
                              <div key={st.state_id} className={`px-3 py-1.5 rounded-md text-xs font-medium ${st.type === 'Initial' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : st.type === 'Final' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-muted/50 text-foreground/80 border border-muted'}`}>
                                {st.name}
                                <span className="ml-1.5 text-[9px] opacity-60">({st.type})</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {/* Transitions */}
                      {sm.transitions && sm.transitions.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Transitions</p>
                          <div className="space-y-1">
                            {sm.transitions.map((tr: any) => (
                              <div key={tr.transition_id} className="flex items-center gap-2 px-3 py-2 rounded-md bg-muted/30 text-sm">
                                <Badge variant="outline" className="text-[9px] font-mono shrink-0">{tr.transition_id}</Badge>
                                <span className="font-medium">{tr.trigger}</span>
                                <span className="text-muted-foreground text-xs">from {tr.from_state_name} → {tr.to_state_name}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="pt-2 flex justify-end">
                        <Link to={`/admin/design-time/state-model/${sm.state_model_id}`} className="w-full">
                          <Button variant="outline" size="sm" className="h-8 text-[11px] w-full bg-amber-50/50 hover:bg-amber-100 border-amber-200 text-amber-700">Plan State Context</Button>
                        </Link>
                      </div>
                      <TraceabilityBadges entityId={sm.state_model_id} entityType="state_model" />
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// RESOURCES PANEL — System Components + Foundations + Integrations
// ═══════════════════════════════════════════════════════════════

function ResourcesPanel({ arch, strategy, token }: { arch: ArchitectureLayer; strategy: StrategyLayer; token: string | null }) {
  const store = useBlueprintStore();
  const systemItems = arch.system_components || [];
  const foundations = strategy?.capabilities?.foundations || [];
  const integrations = strategy?.capabilities?.integrations || [];
  
  const hubUrl = import.meta.env.VITE_PLATFORM_HUB_URL || 'http://localhost:11401';
  
  const [expanded, setExpanded] = useState<string | null>(null);
  const [isGeneratingComponents, setIsGeneratingComponents] = useState(false);

  const handleGenerateComponents = async () => {
    setIsGeneratingComponents(true);
    try {
      const existingNames = systemItems.map((sc: any) => (sc.name || '').toLowerCase());
      const prompt = `Generate System Components for Resources tab. Context Integrations: ${JSON.stringify(integrations)}, Foundations: ${JSON.stringify(foundations)}. Return ONLY a JSON array of objects with keys: name, type ("External"|"Service"|"Database"|"Application"), description. No markdown.`;
      
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ agentId: 'blueprint-architect', message: prompt })
      });
      const data = await res.json();
      const generated = JSON.parse(data.text.trim().replace(/^```json/, '').replace(/```$/, ''));
      
      generated.forEach((sc: any) => {
        if (!existingNames.includes((sc.name || '').toLowerCase())) {
          store.addSystemComponent({ name: sc.name, type: sc.type, description: sc.description });
        }
      });
    } catch (err) {
      console.error(err);
      alert('Failed to generate system components.');
    } finally {
      setIsGeneratingComponents(false);
    }
  };

  const typeColors: Record<string, string> = {
    Application: 'text-violet-500 bg-violet-500/10',
    Service: 'text-blue-500 bg-blue-500/10',
    Database: 'text-emerald-500 bg-emerald-500/10',
    External: 'text-amber-500 bg-amber-500/10',
    Package: 'text-orange-500 bg-orange-500/10',
  };

  const renderL3s = (functionRef: string) => {
    const l3s = [
      ...(strategy?.details?.configurations || []),
      ...(strategy?.details?.specs || [])
    ].filter(d => d.function_ref === functionRef);

    if (l3s.length === 0) return null;

    return (
      <div className="pl-6 pt-3 space-y-2 border-l-2 ml-3 border-muted">
        {l3s.map(l3 => (
          <div key={l3.detail_id} className="flex flex-col gap-2 p-3 bg-background rounded-md border shadow-sm text-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px] font-mono shrink-0">{l3.detail_id}</Badge>
                <span className="font-semibold text-xs">{l3.name}</span>
              </div>
            </div>
            {'runtime_target' in l3 && l3.runtime_target && (
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="secondary" className="text-[10px] font-mono bg-blue-500/10 text-blue-600 border-blue-500/20">Target: {l3.runtime_target}</Badge>
                <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-600 flex items-center gap-1 bg-amber-500/5"><AlertCircle className="w-3 h-3"/> Config Drift</Badge>
              </div>
            )}
            {'url' in l3 && l3.url && (
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="secondary" className="text-[10px] font-mono bg-indigo-500/10 text-indigo-600 border-indigo-500/20">{(l3 as any).action} {(l3 as any).url}</Badge>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* 🏗️ Foundation Services */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Building2 className="w-5 h-5 text-indigo-500" /> Foundation Services
          <Badge variant="secondary" className="text-[10px] font-mono">{foundations.length}</Badge>
        </h3>
        
        {foundations.length === 0 ? (
          <Card className="border border-dashed"><CardContent className="p-6 text-center text-muted-foreground text-sm">No foundation services defined in Strategy.</CardContent></Card>
        ) : (
          <div className="space-y-2">
            {foundations.map(l1 => {
              const isOpen = expanded === l1.capability_id;
              const l2s = strategy.functions.subsystems.filter(s => s.capability_ref === l1.capability_id);
              
              return (
                <Card key={l1.capability_id} className="border shadow-sm overflow-hidden">
                  <div className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/30 transition-colors bg-indigo-50/30 dark:bg-indigo-500/5" onClick={() => setExpanded(isOpen ? null : l1.capability_id)}>
                    {isOpen ? <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />}
                    <Badge variant="outline" className="font-mono text-[10px] shrink-0 border-indigo-500/30 text-indigo-600 bg-indigo-500/5">{l1.capability_id}</Badge>
                    <p className="text-sm font-bold flex-1 truncate">{l1.name}</p>
                    <Badge variant="secondary" className="text-[9px] shrink-0 bg-background text-muted-foreground">STRATEGY</Badge>
                  </div>
                  {isOpen && (
                    <div className="px-4 pb-4 border-t pt-3 bg-muted/10">
                      <div className="flex justify-between items-start mb-4">
                        <p className="text-sm text-muted-foreground">{l1.description}</p>
                        <div className="flex gap-2">
                          <Button variant="link" size="sm" className="h-6 text-[10px]" asChild>
                            <Link to={`/admin/design-time/capability/${l1.capability_id}`}>View in Strategy</Link>
                          </Button>
                          <Button variant="outline" size="sm" className="h-6 text-[10px] gap-1" asChild>
                            <a href={`${hubUrl}/admin/settings/applications`} target="_blank" rel="noopener noreferrer">
                              Manage Modules in Hub <ExternalLink className="w-3 h-3" />
                            </a>
                          </Button>
                        </div>
                      </div>
                      
                      {l2s.length > 0 && (
                        <div className="space-y-3">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Subsystems</p>
                          <div className="space-y-3">
                            {l2s.map(l2 => (
                              <div key={l2.function_id} className="p-3 bg-background rounded-md border shadow-sm">
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="text-[10px] font-mono shrink-0">{l2.function_id}</Badge>
                                  <span className="text-sm font-semibold">{l2.name}</span>
                                </div>
                                <p className="text-xs text-muted-foreground mt-1 mb-2">{l2.description}</p>
                                {renderL3s(l2.function_id)}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* 🔌 Integration Dependencies */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Plug className="w-5 h-5 text-amber-500" /> Integration Dependencies
          <Badge variant="secondary" className="text-[10px] font-mono">{integrations.length}</Badge>
        </h3>
        
        {integrations.length === 0 ? (
          <Card className="border border-dashed"><CardContent className="p-6 text-center text-muted-foreground text-sm">No integrations defined in Strategy.</CardContent></Card>
        ) : (
          <div className="space-y-2">
            {integrations.map(l1 => {
              const isOpen = expanded === l1.capability_id;
              const l2s = strategy.functions.systems.filter(s => s.capability_ref === l1.capability_id);
              
              return (
                <Card key={l1.capability_id} className="border shadow-sm overflow-hidden">
                  <div className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/30 transition-colors bg-amber-50/30 dark:bg-amber-500/5" onClick={() => setExpanded(isOpen ? null : l1.capability_id)}>
                    {isOpen ? <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />}
                    <Badge variant="outline" className="font-mono text-[10px] shrink-0 border-amber-500/30 text-amber-600 bg-amber-500/5">{l1.capability_id}</Badge>
                    <p className="text-sm font-bold flex-1 truncate">{l1.name}</p>
                    <Badge variant="secondary" className="text-[9px] shrink-0 bg-background text-muted-foreground">STRATEGY</Badge>
                  </div>
                  {isOpen && (
                    <div className="px-4 pb-4 border-t pt-3 bg-muted/10">
                      <div className="flex justify-between items-start mb-4">
                        <p className="text-sm text-muted-foreground">{l1.description}</p>
                        <div className="flex gap-2">
                          <Button variant="link" size="sm" className="h-6 text-[10px]" asChild>
                            <Link to={`/admin/design-time/capability/${l1.capability_id}`}>View in Strategy</Link>
                          </Button>
                          <Button variant="outline" size="sm" className="h-6 text-[10px] gap-1" asChild>
                            <a href={`${hubUrl}/admin/integrations`} target="_blank" rel="noopener noreferrer">
                              Configure in Hub <ExternalLink className="w-3 h-3" />
                            </a>
                          </Button>
                        </div>
                      </div>
                      
                      {l2s.length > 0 && (
                        <div className="space-y-3">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">External Systems</p>
                          <div className="space-y-3">
                            {l2s.map(l2 => (
                              <div key={l2.function_id} className="p-3 bg-background rounded-md border shadow-sm">
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="text-[10px] font-mono shrink-0">{l2.function_id}</Badge>
                                  <span className="text-sm font-semibold">{l2.name}</span>
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">{l2.description}</p>
                                
                                {l2.connector_ref ? (
                                  <div className="flex items-center gap-2 mt-3 mb-2 w-max p-2 bg-emerald-500/5 rounded border border-emerald-500/20">
                                    <Badge variant="outline" className="text-[10px] font-mono border-emerald-500/30 text-emerald-600 bg-background">Connector: {l2.connector_ref}</Badge>
                                    <Badge variant="secondary" className="text-[10px] text-emerald-600 flex items-center gap-1 bg-background"><CheckCircle2 className="w-3 h-3"/> Synced</Badge>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-2 mt-3 mb-2 w-max p-2 bg-amber-500/5 rounded border border-amber-500/20">
                                    <Badge variant="outline" className="text-[10px] font-mono border-amber-500/30 text-amber-600 bg-background">Connector: Not Bound</Badge>
                                    <Badge variant="secondary" className="text-[10px] text-amber-600 flex items-center gap-1 bg-background"><AlertCircle className="w-3 h-3"/> Missing</Badge>
                                  </div>
                                )}
                                
                                {renderL3s(l2.function_id)}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* ⚙️ System Components */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Server className="w-5 h-5 text-blue-500" /> Architecture Components
            <Badge variant="secondary" className="text-[10px] font-mono">{systemItems.length}</Badge>
          </h3>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs bg-blue-50/50 hover:bg-blue-100 text-blue-700 border-blue-200" onClick={handleGenerateComponents} disabled={isGeneratingComponents}>
              {isGeneratingComponents ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
              Auto-Generate
            </Button>
            <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => store.addSystemComponent()}>
              <Plus className="w-3.5 h-3.5" /> Add Component
            </Button>
          </div>
        </div>

        {systemItems.length === 0 ? (
          <Card className="border border-dashed"><CardContent className="p-8 text-center text-muted-foreground text-sm">No system components. Click Add to create one.</CardContent></Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {systemItems.map(sc => {
              const colorClass = typeColors[sc.type] || 'text-muted-foreground bg-muted/30';
              return (
                <Card key={sc.component_id} id={getEntityAnchorId(sc.component_id)} className="border shadow-sm hover:shadow-md transition-all">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colorClass}`}>
                        <Server className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{sc.name || 'Untitled'}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Badge variant="secondary" className="text-[9px]">{sc.type}</Badge>
                          <Badge variant="secondary" className="text-[9px] bg-background text-muted-foreground">ARCHITECTURE</Badge>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive/60 hover:text-destructive shrink-0" onClick={() => store.deleteSystemComponent(sc.component_id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{sc.description}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <Input value={sc.name || ''} onChange={(e: React.ChangeEvent<HTMLInputElement>) => store.updateSystemComponent(sc.component_id, { name: e.target.value })} className="text-xs" placeholder="Name" />
                      <Input value={String(sc.port || '')} onChange={(e: React.ChangeEvent<HTMLInputElement>) => store.updateSystemComponent(sc.component_id, { port: Number(e.target.value) || undefined })} className="text-xs font-mono" placeholder="Port" />
                    </div>
                    <TraceabilityBadges entityId={sc.component_id} entityType="system_component" />
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// (Removed: NestedDetailsSection, InlineACList — L3 editing via Function Overview)
