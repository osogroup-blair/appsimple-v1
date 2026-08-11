import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBlueprintStore } from '../store/blueprint-store';
import { Card, CardContent, Button, Badge, Tabs, TabsList, TabsTrigger, TabsContent, Checkbox } from '@appsimple/ui';
import { ChevronLeft, CheckCircle2, Sparkles, ArrowRight, ArrowLeftRight } from 'lucide-react';
import { analyzeArchitectureCompleteness } from '../utils/architecture-analyzer';
import type { SynthesisNode } from '../utils/architecture-analyzer';
import { 
  PageGeneratorDialog, 
  BusinessObjectGeneratorDialog, 
  FlowItemGeneratorDialog, 
  StateModelGeneratorDialog, 
  SystemComponentGeneratorDialog, 
  ReverseSynthesizerDialog,
  GlobalArchitectureOrchestratorDialog
} from '../components/architecture-ai-generators';

export function ArchitectureWizardPage() {
  const project = useBlueprintStore(state => state.project);
  const navigate = useNavigate();
  const [aiAssistState, setAiAssistState] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<string>('Experience');
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [globalDialogOpen, setGlobalDialogOpen] = useState(false);
  const [wizardMode, setWizardMode] = useState<'generate' | 'verify'>('generate');

  const toggleSelection = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSelectedItemIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = (items: SynthesisNode[]) => {
    const allIds = items.map(i => i.id);
    const areAllSelected = allIds.every(id => selectedItemIds.has(id));
    setSelectedItemIds(prev => {
      const next = new Set(prev);
      if (areAllSelected) {
        allIds.forEach(id => next.delete(id));
      } else {
        allIds.forEach(id => next.add(id));
      }
      return next;
    });
  };

  const applyDrafts = (drafts: any | any[]) => {
    const s = useBlueprintStore.getState();
    const { dialogType } = aiAssistState!;
    
    // Top-Down Generators
    if (dialogType === 'PageGenerator') {
      const items = drafts as any[];
      items.forEach(draft => s.addPage({ ...draft }));
    }
    else if (dialogType === 'BusinessObjectGenerator') {
      const items = drafts as any[];
      items.forEach(draft => {
        const attributes = Array.isArray(draft.attributes) ? draft.attributes.map((a:any) => ({
          attribute_id: `ATTR-${Math.random().toString(36).substr(2,6)}`,
          name: a.name || 'Unnamed',
          type: a.type || 'string',
          required: !!a.required,
          description: a.description || ''
        })) : [];
        
        const relationships = Array.isArray(draft.relationships) ? draft.relationships.map((r:any) => {
          const existing = s.project?.architecture.business_objects.find((bo:any) => bo.name.toLowerCase() === r.target_object_name?.toLowerCase());
          return {
            relationship_id: `REL-${Math.random().toString(36).substr(2,6)}`,
            relationship_type: r.relationship_type || 'association',
            target_object_ref: existing ? existing.object_id : '',
            source_cardinality: r.source_cardinality || '1',
            target_cardinality: r.target_cardinality || 'n',
            description: r.description || ''
          };
        }).filter((r:any) => !!r.target_object_ref) : [];

        s.addBusinessObject({ name: draft.name, description: draft.description, object_type: draft.object_type || 'Master', attributes, relationships });
      });
    }
    else if (dialogType === 'FlowItemGenerator') {
      const items = drafts as any[];
      items.forEach(draft => s.addFlowItem({ 
        name: draft.name, 
        description: draft.description, 
        flow_item_type: draft.flow_item_type || 'Input Package',
        schema_summary: Array.isArray(draft.schema_summary) ? draft.schema_summary : [],
        source_type: draft.source_type || 'System',
        destination_type: draft.destination_type || 'System'
      }));
    }
    else if (dialogType === 'StateModelGenerator') {
      const states = (drafts.states || []).map((st: string) => ({ state_id: `ST-${Math.random().toString(36).substr(2,6)}`, name: st, description: '' }));
      const stateNameMap = states.reduce((acc:any, st:any) => ({...acc, [st.name.toLowerCase()]: st.state_id}), {});
      
      const transitions = Array.isArray(drafts.transitions) ? drafts.transitions.map((tr:any) => {
        const fromId = stateNameMap[tr.from_state_name?.toLowerCase()];
        const toId = stateNameMap[tr.to_state_name?.toLowerCase()];
        if (!fromId || !toId) return null;
        return {
          transition_id: `TR-${Math.random().toString(36).substr(2,6)}`,
          from_state_ref: fromId,
          to_state_ref: toId,
          trigger: tr.trigger || 'Update',
          description: ''
        };
      }).filter(Boolean) : [];

      s.addStateModel({ 
        name: drafts.name, 
        applies_to_ref: aiAssistState.entityId, 
        states,
        transitions
      });
    }
    else if (dialogType === 'SystemComponentGenerator') {
      const items = drafts as any[];
      items.forEach(draft => {
        s.updateProjectName(s.project?.project_name || 'Project');
        const p = s.project;
        if (p) (s as any).addSystemComponent?.(draft);
      });
    }
    // Bottom-Up Generators
    else if (dialogType === 'UseCaseGenerator') {
      const items = drafts as any[];
      items.forEach(draft => (s as any).addL2UseCase?.({ ...draft, pages: [aiAssistState.entityId] }));
    }
    else if (dialogType === 'DomainCapabilityGenerator') {
      // Create a generic UseCase for the orphaned BO just to tie it for now.
      const items = drafts as any[];
      items.forEach(draft => (s as any).addL2UseCase?.({ ...draft, flow_item_refs: [aiAssistState.entityId] }));
    }
    else if (dialogType === 'WorkflowStepGenerator') {
      const items = drafts as any[];
      items.forEach(draft => (s as any).addL2WorkflowStep?.({ ...draft, flow_item_refs: [aiAssistState.entityId] }));
    }
    else if (dialogType === 'IntegrationSystemGenerator') {
      const items = drafts as any[];
      items.forEach(draft => (s as any).addL2System?.({ ...draft }));
    }
    
    setAiAssistState(null);
  };

  const applyGlobalArchitecture = (architecturePayload: any) => {
    const s = useBlueprintStore.getState();
    const p = s.project;
    if (!p) return;
    
    const normalizeArray = (val: any) => {
      if (!val) return [];
      if (Array.isArray(val)) return val;
      if (typeof val === 'object') return Object.values(val).flat();
      return [];
    };

    // Atomic Rebuild
    s.clearArchitectureLayer();
    
    // Note: State might take a tick to update in zustand, but since it's synchronous we can proceed.
    // The previous implementation used freshProject to find existing items. Since we cleared them, they are all new.
    
    if (architecturePayload.business_objects) {
      const draftBOs = normalizeArray(architecturePayload.business_objects);
      const boNameMap: Record<string, string> = {};
      
      // Phase A: Create BOs with Attributes
      draftBOs.forEach((draft: any) => {
        const attributes = Array.isArray(draft.attributes) ? draft.attributes.map((a:any) => ({
          attribute_id: `ATTR-${Math.random().toString(36).substr(2,6)}`,
          name: a.name || 'Unnamed',
          type: a.type || 'string',
          required: !!a.required,
          description: a.description || ''
        })) : [];
        
        const id = s.addBusinessObject({ 
          name: draft.name, 
          description: draft.description, 
          object_type: draft.object_type || 'Master',
          attributes
        });
        boNameMap[draft.name.toLowerCase()] = id;
      });
      
      // Phase B: Resolve and attach relationships
      draftBOs.forEach((draft: any) => {
        if (draft.relationships && Array.isArray(draft.relationships)) {
          const sourceId = boNameMap[draft.name.toLowerCase()];
          if (!sourceId) return;
          
          const relationships = draft.relationships.map((r: any) => {
             const targetName = r.target_object_name?.toLowerCase();
             const targetId = targetName ? boNameMap[targetName] : null;
             if (!targetId) return null;
             
             return {
                relationship_id: `REL-${Math.random().toString(36).substr(2,6)}`,
                relationship_type: r.relationship_type || 'association',
                target_object_ref: targetId,
                source_cardinality: r.source_cardinality || '1',
                target_cardinality: r.target_cardinality || 'n',
                description: r.description || ''
             };
          }).filter(Boolean);
          
          if (relationships.length > 0) {
             s.updateBusinessObject(sourceId, { relationships });
          }
        }
      });
    }
    
    if (architecturePayload.state_models) {
      normalizeArray(architecturePayload.state_models).forEach((draft: any) => {
        const freshProject = useBlueprintStore.getState().project!;
        const bo = normalizeArray(freshProject.architecture.business_objects).find((b: any) => b.name.toLowerCase() === draft.applies_to_bo_name?.toLowerCase());
        if (bo) {
          const states = (draft.states || []).map((st: string) => ({ state_id: `ST-${Math.random().toString(36).substr(2,6)}`, name: st, description: '' }));
          const stateNameMap = states.reduce((acc:any, st:any) => ({...acc, [st.name.toLowerCase()]: st.state_id}), {});
          
          const transitions = Array.isArray(draft.transitions) ? draft.transitions.map((tr:any) => {
            const fromId = stateNameMap[tr.from_state_name?.toLowerCase()];
            const toId = stateNameMap[tr.to_state_name?.toLowerCase()];
            if (!fromId || !toId) return null;
            return {
              transition_id: `TR-${Math.random().toString(36).substr(2,6)}`,
              from_state_ref: fromId,
              to_state_ref: toId,
              trigger: tr.trigger || 'Update',
              description: ''
            };
          }).filter(Boolean) : [];

          s.addStateModel({ 
            name: draft.name, 
            applies_to_ref: bo.object_id, 
            states,
            transitions
          });
        }
      });
    }
    
    if (architecturePayload.flow_items) {
      normalizeArray(architecturePayload.flow_items).forEach((draft: any) => {
        const flowItemId = s.addFlowItem({ 
          name: draft.name, 
          description: draft.description, 
          flow_item_type: draft.flow_item_type || 'Input Package',
          schema_summary: Array.isArray(draft.schema_summary) ? draft.schema_summary : [],
          source_type: draft.source_type || 'System',
          destination_type: draft.destination_type || 'System'
        });
        
        let freshProject = useBlueprintStore.getState().project!;
        
        if (draft.linked_strategy_ref) {
          const uc = freshProject.strategy.functions?.use_cases?.find(u => u.function_id === draft.linked_strategy_ref);
          if (uc) s.updateL2UseCase(uc.function_id, { flow_item_refs: [...new Set([...(uc.flow_item_refs || []), flowItemId])] });

          const ws = freshProject.strategy.functions?.workflow_steps?.find(w => w.function_id === draft.linked_strategy_ref);
          if (ws) s.updateL2WorkflowStep(ws.function_id, { flow_item_refs: [...new Set([...(ws.flow_item_refs || []), flowItemId])] });
        }
        
        if (draft.linked_bo_names && Array.isArray(draft.linked_bo_names)) {
          draft.linked_bo_names.forEach((boName: string) => {
             freshProject = useBlueprintStore.getState().project!; // Re-fetch to avoid stale closures
             const bo = normalizeArray(freshProject.architecture.business_objects).find((b: any) => b.name.toLowerCase() === boName.toLowerCase());
             if (bo) {
               s.updateBusinessObject(bo.object_id, { flow_item_refs: [...new Set([...(bo.flow_item_refs || []), flowItemId])] });
               
               // Also assign business_object_refs to the Use Case / Workflow Step
               if (draft.linked_strategy_ref) {
                 freshProject = useBlueprintStore.getState().project!; // Re-fetch again!
                 const uc = freshProject.strategy.functions?.use_cases?.find(u => u.function_id === draft.linked_strategy_ref);
                 if (uc) s.updateL2UseCase(uc.function_id, { business_object_refs: [...new Set([...(uc.business_object_refs || []), bo.object_id])] });
       
                 const ws = freshProject.strategy.functions?.workflow_steps?.find(w => w.function_id === draft.linked_strategy_ref);
                 if (ws) s.updateL2WorkflowStep(ws.function_id, { business_object_refs: [...new Set([...(ws.business_object_refs || []), bo.object_id])] });
               }
             }
          });
        }
      });
    }

    if (architecturePayload.pages) {
      normalizeArray(architecturePayload.pages).forEach((draft: any) => {
        const pageId = s.addPage({ 
          ...draft,
          is_public: !!draft.is_public,
          required_roles: Array.isArray(draft.required_roles) ? draft.required_roles : []
        });
        const freshProject = useBlueprintStore.getState().project!;
        
        if (draft.linked_strategy_ref) {
          const uc = freshProject.strategy.functions?.use_cases?.find(u => u.function_id === draft.linked_strategy_ref);
          if (uc) s.updateL2UseCase(uc.function_id, { pages: [...new Set([...(uc.pages || []), pageId])] });
        }
      });
    }

    if (architecturePayload.system_components) {
      normalizeArray(architecturePayload.system_components).forEach((draft: any) => {
        if (draft.linked_strategy_ref) {
           const sys = useBlueprintStore.getState().project!.strategy.functions?.systems?.find(s => s.function_id === draft.linked_strategy_ref);
           if (sys && !draft.name.toLowerCase().includes(sys.name.toLowerCase())) {
              draft.name = `${sys.name} - ${draft.name}`;
           }
        }
        (s as any).addSystemComponent?.(draft);
      });
    }
    
    setWizardMode('verify');
  };

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-muted-foreground">No project loaded. <Link to="/admin/design-time" className="text-indigo-500 underline">Return to Hub</Link></p>
      </div>
    );
  }

  const completeness = analyzeArchitectureCompleteness(project);
  const nodes = completeness.nodes;

  const groupedNodes = nodes.reduce((acc, node) => {
    const cat = node.domain || 'Experience';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(node);
    return acc;
  }, {} as Record<string, SynthesisNode[]>);

  const availableTabs = ['Experience', 'Information', 'Process', 'Resources'].filter(cat => groupedNodes[cat] && groupedNodes[cat].length > 0);
  
  if (!availableTabs.includes(activeTab) && availableTabs.length > 0) {
    setActiveTab(availableTabs[0]);
  }

  const activeNodes = groupedNodes[activeTab] || [];
  
  // Separate top-down and bottom-up
  const topDownNodes = activeNodes.filter(n => n.direction === 'TopDown');
  const bottomUpNodes = activeNodes.filter(n => n.direction === 'BottomUp');

  // We only show items locally if needed, but bulk is gone.

  const renderTraceabilityMatrix = (groupTitle: string, items: SynthesisNode[], direction: 'TopDown' | 'BottomUp') => {
    if (items.length === 0) return null;
    
    const isTopDown = direction === 'TopDown';
    const areAllSelected = items.length > 0 && items.filter(n => n.status !== 'Synthesized').every(i => selectedItemIds.has(i.id));
    
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 bg-muted/30 px-4 py-2 border rounded-t-md">
          {isTopDown ? <ArrowRight className="w-5 h-5 text-indigo-500" /> : <ArrowLeftRight className="w-5 h-5 text-rose-500" />}
          <h3 className="font-semibold text-sm">
            {groupTitle}
          </h3>
          <span className="text-xs text-muted-foreground ml-auto">
            {items.filter(n => n.status === 'Synthesized').length} / {items.length} Synthesized
          </span>
        </div>
        
        <div className="border rounded-md overflow-hidden bg-background">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold flex items-center gap-2">
                  <Checkbox 
                    checked={areAllSelected} 
                    onCheckedChange={() => toggleSelectAll(items.filter(n => n.status !== 'Synthesized'))} 
                    id={`select-all-${direction}`}
                  />
                  {isTopDown ? 'Strategy Origin (Intake)' : 'Orphaned Architecture Object'}
                </th>
                <th className="px-4 py-3 font-semibold text-center">Status</th>
                <th className="px-4 py-3 font-semibold">{isTopDown ? 'Architecture Output' : 'Missing Strategy Origin'}</th>
                <th className="px-4 py-3 font-semibold">Traceability Links</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map(node => {
                const isSynthesized = node.status === 'Synthesized';
                return (
                  <tr 
                    key={node.id} 
                    className={`transition-colors hover:bg-muted/30 ${selectedItemIds.has(node.id) ? 'bg-violet-50/30' : ''}`}
                    onClick={(e) => !isSynthesized && toggleSelection(e, node.id)}
                  >
                    <td className="px-4 py-4 align-top">
                      <div className="flex items-center gap-3">
                        {!isSynthesized && <Checkbox checked={selectedItemIds.has(node.id)} disabled className="mt-0.5" />}
                        {isSynthesized && <div className="w-4 h-4" />}
                        <div>
                          <div className="font-medium">
                            {isTopDown ? node.strategySource?.name : node.architectureTargets[0]?.name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {isTopDown ? node.strategySource?.type : node.architectureTargets[0]?.type}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 align-top text-center">
                      {isSynthesized ? (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-600 border-emerald-200">🟢 Synthesized</Badge>
                      ) : node.status === 'Orphaned' ? (
                        <Badge variant="outline" className="bg-rose-50 text-rose-600 border-rose-200">🔴 Orphaned</Badge>
                      ) : (
                        <Badge variant="outline" className="bg-amber-50 text-amber-600 border-amber-200">🟡 Pending</Badge>
                      )}
                    </td>
                    <td className="px-4 py-4 align-top">
                      {isTopDown ? (
                        node.architectureTargets.length > 0 ? (
                          <div className="space-y-1">
                            {node.architectureTargets.map(t => (
                              <div key={t.id} className="text-sm"><span className="font-medium">{t.name}</span> <span className="text-xs text-muted-foreground">({t.type})</span></div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted-foreground italic text-xs">None</span>
                        )
                      ) : (
                        <span className="text-muted-foreground italic text-xs">None</span>
                      )}
                    </td>
                    <td className="px-4 py-4 align-top max-w-[200px] truncate">
                      {node.traceabilityLinks.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {node.traceabilityLinks.map(l => (
                            <Badge key={l.id} variant="secondary" className="text-[10px] font-normal">{l.type}: {l.name}</Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground italic text-xs">None</span>
                      )}
                    </td>
                    <td className="px-4 py-4 align-top text-right">
                      {isSynthesized ? (
                        <Button variant="ghost" size="sm" asChild>
                          <Link to="/admin/design-time/architecture">Edit Output</Link>
                        </Button>
                      ) : (
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={(e) => { e.stopPropagation(); setAiAssistState(node.aiAssist); }}
                          className={`${node.direction === 'BottomUp' ? 'text-rose-600 hover:text-rose-700 hover:bg-rose-50' : 'text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50'} gap-2`}
                        >
                          <Sparkles className="w-3.5 h-3.5" /> 
                          {node.direction === 'BottomUp' ? 'Synthesize Upstream' : 'Synthesize Downstream'}
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/admin/design-time/architecture')} className="h-8 w-8 -ml-2 text-muted-foreground hover:text-foreground">
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Architecture Synthesis Wizard</h1>
            <p className="text-muted-foreground text-sm">Generate and verify bi-directional traceability between Strategy and Architecture.</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex bg-muted p-1 rounded-md">
            <Button variant={wizardMode === 'generate' ? 'default' : 'ghost'} size="sm" onClick={() => setWizardMode('generate')}>
              Generate Mode
            </Button>
            <Button variant={wizardMode === 'verify' ? 'default' : 'ghost'} size="sm" onClick={() => setWizardMode('verify')}>
              Verify Mode
            </Button>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-end">
              <span className="text-sm font-medium">Traceability Completeness</span>
              <span className={`text-2xl font-bold ${completeness.score === 100 ? 'text-emerald-500' : 'text-amber-500'}`}>
                {completeness.score}%
              </span>
            </div>
            {completeness.score === 100 && (
              <CheckCircle2 className="w-10 h-10 text-emerald-500 bg-emerald-50 rounded-full p-1.5" />
            )}
          </div>
        </div>
      </div>

      <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden border border-border/50">
        <div className={`h-full transition-all duration-500 ease-in-out ${completeness.score === 100 ? 'bg-emerald-500' : 'bg-amber-500'}`} style={{ width: `${completeness.score}%` }} />
      </div>

      {wizardMode === 'generate' ? (
        <div className="mt-8">
          <Card className="border-violet-200 bg-violet-50/50">
            <CardContent className="flex flex-col items-center justify-center p-12 text-center space-y-6">
              <div className="bg-violet-100 p-4 rounded-full text-violet-600">
                <Sparkles className="w-12 h-12" />
              </div>
              <h2 className="text-2xl font-bold text-violet-900">Global Architecture Engine</h2>
              <p className="text-violet-700/80 max-w-lg">
                Let the AI Orchestrator analyze your entire Strategy layer and perform a "Clear and Rebuild" to generate a fully cohesive Architecture across Information, Process, Experience, and Resources.
              </p>
              <Button 
                size="lg"
                onClick={() => setGlobalDialogOpen(true)} 
                className="bg-violet-600 hover:bg-violet-700 text-white gap-2 shadow-sm font-semibold px-8"
              >
                <Sparkles className="w-5 h-5" /> Start Full Generation
              </Button>
            </CardContent>
          </Card>
        </div>
      ) : completeness.score === 100 ? (
        <Card className="border-emerald-200 bg-emerald-50/30">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center space-y-4">
            <CheckCircle2 className="w-16 h-16 text-emerald-500" />
            <h2 className="text-2xl font-bold text-emerald-700">Fully Synthesized!</h2>
            <p className="text-emerald-600/80 max-w-md">
              Your architectural elements are perfectly aligned and traced to the strategy layer. No orphaned objects found.
            </p>
            <Button onClick={() => navigate('/admin/design-time/solution-intent')} className="bg-emerald-600 hover:bg-emerald-700 text-white mt-4">
              Proceed to Solution Intent
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Verification Matrices</h3>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="bg-transparent border-b rounded-none w-full justify-start h-auto p-0 space-x-6">
              {['Experience', 'Information', 'Process', 'Resources'].map(tab => (
                <TabsTrigger 
                  key={tab} 
                  value={tab} 
                  disabled={!groupedNodes[tab] || groupedNodes[tab].length === 0}
                  className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-2 py-3 text-sm"
                >
                  {tab} 
                  {groupedNodes[tab] && groupedNodes[tab].length > 0 && (
                    <Badge variant="secondary" className="ml-2 text-[10px] bg-muted">{groupedNodes[tab].length}</Badge>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>

            {availableTabs.map(tab => (
              <TabsContent key={tab} value={tab} className="pt-6 outline-none space-y-10">
                {renderTraceabilityMatrix("Top-Down: Strategy Intake to Architecture Output", topDownNodes, 'TopDown')}
                {renderTraceabilityMatrix("Bottom-Up: Orphaned Architecture Requiring Strategy Alignment", bottomUpNodes, 'BottomUp')}
              </TabsContent>
            ))}
          </Tabs>
        </div>
      )}

      {/* AI Dialogs */}
      {aiAssistState?.dialogType === 'PageGenerator' && (
        <PageGeneratorDialog open={true} onOpenChange={() => setAiAssistState(null)} onApply={applyDrafts} useCaseName={aiAssistState.entityName || ''} />
      )}
      {aiAssistState?.dialogType === 'BusinessObjectGenerator' && (
        <BusinessObjectGeneratorDialog open={true} onOpenChange={() => setAiAssistState(null)} onApply={applyDrafts} strategyContext={aiAssistState.context} />
      )}
      {aiAssistState?.dialogType === 'FlowItemGenerator' && (
        <FlowItemGeneratorDialog open={true} onOpenChange={() => setAiAssistState(null)} onApply={applyDrafts} entityName={aiAssistState.entityName || ''} />
      )}
      {aiAssistState?.dialogType === 'StateModelGenerator' && (
        <StateModelGeneratorDialog open={true} onOpenChange={() => setAiAssistState(null)} onApply={applyDrafts} businessObjectName={aiAssistState.entityName || ''} />
      )}
      {aiAssistState?.dialogType === 'SystemComponentGenerator' && (
        <SystemComponentGeneratorDialog open={true} onOpenChange={() => setAiAssistState(null)} onApply={applyDrafts} systemName={aiAssistState.entityName || ''} />
      )}
      
      {/* Reverse Synthesizer */}
      {(aiAssistState?.dialogType === 'UseCaseGenerator' || 
        aiAssistState?.dialogType === 'DomainCapabilityGenerator' || 
        aiAssistState?.dialogType === 'WorkflowStepGenerator' || 
        aiAssistState?.dialogType === 'IntegrationSystemGenerator') && (
        <ReverseSynthesizerDialog 
          open={true} 
          onOpenChange={() => setAiAssistState(null)} 
          onApply={applyDrafts} 
          targetDomain={aiAssistState.domain} 
          entityName={aiAssistState.entityName || ''} 
          dialogTitle={`Reverse Synthesize ${aiAssistState.dialogType.replace('Generator', '')}`}
          dialogDescription={`Analyze the Orphaned Architecture Object "${aiAssistState.entityName}" and generate the appropriate Strategy upstream.`}
        />
      )}

      {/* Global Orchestrator Dialog */}
      {globalDialogOpen && (
        <GlobalArchitectureOrchestratorDialog
          open={globalDialogOpen}
          onOpenChange={setGlobalDialogOpen}
          strategy={project.strategy}
          projectStatus={project.metadata?.status}
          onApplyAll={applyGlobalArchitecture}
        />
      )}
    </div>
  );
}
