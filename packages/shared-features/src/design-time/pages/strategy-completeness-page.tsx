import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBlueprintStore } from '../store/blueprint-store';
import { Card, CardContent, Button, Badge, Tabs, TabsList, TabsTrigger, TabsContent, Popover, PopoverTrigger, PopoverContent, Switch, Label, Checkbox } from '@appsimple/ui';
import { Shield, ChevronLeft, CheckCircle2, Sparkles, Settings, ListChecks } from 'lucide-react';
import { analyzeStrategyCompleteness } from '../utils/strategy-analyzer';
import type { ActionableMissingItem, StrategyCompletenessConfig } from '../utils/strategy-analyzer';
import { L1DetailsGeneratorDialog, L2ListGeneratorDialog, L2DetailsGeneratorDialog, L3ListGeneratorDialog, AcceptanceCriteriaGeneratorDialog, BulkAIGeneratorDialog } from '../components/capability-ai-generators';

export function StrategyCompletenessPage() {
  const project = useBlueprintStore(state => state.project);
  const updateMetadata = useBlueprintStore(state => state.updateMetadata);
  const navigate = useNavigate();
  const [aiAssistState, setAiAssistState] = useState<any | null>(null);
  const [activeTypes, setActiveTypes] = useState<Record<string, string>>({});
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);

  const completenessConfig = (project?.metadata?.completeness_config as StrategyCompletenessConfig) || {};

  const toggleIgnoreL4 = () => {
    updateMetadata({ completeness_config: { ...completenessConfig, ignoreL4: !completenessConfig.ignoreL4 } });
  };

  const toggleIgnoreL3Domain = (domain: string) => {
    const domains = completenessConfig.ignoreL3Domains || [];
    const newDomains = domains.includes(domain) ? domains.filter(d => d !== domain) : [...domains, domain];
    updateMetadata({ completeness_config: { ...completenessConfig, ignoreL3Domains: newDomains } });
  };

  const toggleSelection = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSelectedItemIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = (items: ActionableMissingItem[]) => {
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
    const { dialogType, domain, entityId } = aiAssistState!;
    
    if (dialogType === 'L1Details') {
      if (domain === 'Experience') s.updateL1Experience(entityId, drafts);
      if (domain === 'Agent') s.updateL1Agent(entityId, drafts);
      if (domain === 'Workflow') s.updateL1Workflow(entityId, drafts);
      if (domain === 'Integration') s.updateL1Integration(entityId, drafts);
    }
    else if (dialogType === 'L2List') {
      const items = drafts as any[];
      items.forEach(draft => {
        const payload = { capability_ref: entityId, name: draft.name, description: draft.description };
        if (domain === 'Experience') s.addL2UseCase(payload);
        if (domain === 'Agent') s.addL2Skill(payload);
        if (domain === 'Workflow') s.addL2WorkflowStep(payload);
        if (domain === 'Integration') s.addL2System(payload);
      });
    }
    else if (dialogType === 'L2Details') {
      if (domain === 'Experience') s.updateL2UseCase(entityId, drafts);
      if (domain === 'Agent') s.updateL2Skill(entityId, drafts);
      if (domain === 'Workflow') s.updateL2WorkflowStep(entityId, drafts);
      if (domain === 'Integration') s.updateL2System(entityId, drafts);
    }
    else if (dialogType === 'L3List') {
      const items = drafts as any[];
      items.forEach(draft => {
        const newACs = (draft.acceptance_criteria || []).map((ac: any) => ({
          ac_id: `AC-${Math.random().toString(36).substr(2, 6)}`,
          given: ac.given,
          when: ac.when,
          then: ac.then,
          status: 'Not Tested' as any,
          test_type: 'UAT' as any,
          validation_method: 'Manual' as any,
          owner: 'PO' as any
        }));
        const payload = { 
          function_ref: entityId, 
          name: draft.name, 
          description: draft.description,
          acceptance_criteria: newACs
        };
        if (domain === 'Experience') s.addL3UserStory(payload);
        if (domain === 'Agent') s.addL3AgentTool(payload);
        if (domain === 'Workflow') s.addL3WorkflowAction(payload);
        if (domain === 'Integration') s.addL3Endpoint(payload);
      });
    }
    else if (dialogType === 'AcceptanceCriteria') {
      const newACs = (drafts as any[]).map(d => ({ ac_id: `AC-${Math.random().toString(36).substr(2, 6)}`, given: d.given, when: d.when, then: d.then, status: 'Not Tested' as any, test_type: 'UAT' as any, validation_method: 'Manual' as any, owner: 'PO' as any }));
      const payload = { acceptance_criteria: newACs };
      if (domain === 'Experience') s.updateL3UserStory(entityId, payload);
      if (domain === 'Agent') s.updateL3AgentTool(entityId, payload);
      if (domain === 'Workflow') s.updateL3WorkflowAction(entityId, payload);
      if (domain === 'Integration') s.updateL3Endpoint(entityId, payload);
    }
    
    setAiAssistState(null);
  };

  const applyBulkItemDrafts = (item: ActionableMissingItem, drafts: any) => {
    const s = useBlueprintStore.getState();
    const assist = item.aiAssist;
    if (!assist) return;
    
    const { dialogType, domain, entityId } = assist;

    if (dialogType === 'L1Details') {
      if (domain === 'Experience') s.updateL1Experience(entityId, drafts);
      if (domain === 'Agent') s.updateL1Agent(entityId, drafts);
      if (domain === 'Workflow') s.updateL1Workflow(entityId, drafts);
      if (domain === 'Integration') s.updateL1Integration(entityId, drafts);
    }
    else if (dialogType === 'L2List') {
      const items = drafts as any[];
      items.forEach(draft => {
        const payload = { capability_ref: entityId, name: draft.name, description: draft.description };
        if (domain === 'Experience') s.addL2UseCase(payload);
        if (domain === 'Agent') s.addL2Skill(payload);
        if (domain === 'Workflow') s.addL2WorkflowStep(payload);
        if (domain === 'Integration') s.addL2System(payload);
      });
    }
    else if (dialogType === 'L2Details') {
      if (domain === 'Experience') s.updateL2UseCase(entityId, drafts);
      if (domain === 'Agent') s.updateL2Skill(entityId, drafts);
      if (domain === 'Workflow') s.updateL2WorkflowStep(entityId, drafts);
      if (domain === 'Integration') s.updateL2System(entityId, drafts);
    }
    else if (dialogType === 'L3List') {
      const items = drafts as any[];
      items.forEach(draft => {
        const newACs = (draft.acceptance_criteria || []).map((ac: any) => ({
          ac_id: `AC-${Math.random().toString(36).substr(2, 6)}`,
          given: ac.given,
          when: ac.when,
          then: ac.then,
          status: 'Not Tested' as any,
          test_type: 'UAT' as any,
          validation_method: 'Manual' as any,
          owner: 'PO' as any
        }));
        const payload = { 
          function_ref: entityId, 
          name: draft.name, 
          description: draft.description,
          acceptance_criteria: newACs
        };
        if (domain === 'Experience') s.addL3UserStory(payload);
        if (domain === 'Agent') s.addL3AgentTool(payload);
        if (domain === 'Workflow') s.addL3WorkflowAction(payload);
        if (domain === 'Integration') s.addL3Endpoint(payload);
      });
    }
    else if (dialogType === 'AcceptanceCriteria') {
      const newACs = (drafts as any[]).map((d: any) => ({ ac_id: `AC-${Math.random().toString(36).substr(2, 6)}`, given: d.given, when: d.when, then: d.then, status: 'Not Tested' as any, test_type: 'UAT' as any, validation_method: 'Manual' as any, owner: 'PO' as any }));
      const payload = { acceptance_criteria: newACs };
      if (domain === 'Experience') s.updateL3UserStory(entityId, payload);
      if (domain === 'Agent') s.updateL3AgentTool(entityId, payload);
      if (domain === 'Workflow') s.updateL3WorkflowAction(entityId, payload);
      if (domain === 'Integration') s.updateL3Endpoint(entityId, payload);
    }
  };

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-muted-foreground">No project loaded. <Link to="/admin/design-time" className="text-indigo-500 underline">Return to Hub</Link></p>
      </div>
    );
  }

  const completeness = analyzeStrategyCompleteness(project);
  const missingItems = completeness.missingItems as ActionableMissingItem[];

  const handleAction = (item: ActionableMissingItem) => {
    if (item.actionType === 'focus_tab') {
      navigate(`/admin/design-time/strategy?tab=${item.targetTab}`);
    } else if (item.actionType === 'navigate_to_entity') {
      if (item.targetEntity === 'function') {
        navigate(`/admin/design-time/function/${item.targetId}`, { state: { expand: true } });
      } else {
        navigate(`/admin/design-time/capability/${item.targetId}`, { state: { expand: true } });
      }
    }
  };

  const getLevel = (item: ActionableMissingItem) => {
    if (item.id.startsWith('ctx-') || item.id.startsWith('met-') || item.id.startsWith('ug-')) return 'Foundation';
    if (item.id.startsWith('l1-')) return 'Level 1 (Capabilities)';
    if (item.id.startsWith('l2-')) return 'Level 2 (Functions)';
    if (item.id.startsWith('l3-')) return 'Level 3 (Details)';
    if (item.id.startsWith('l4-')) return 'Level 4 (Acceptance Criteria)';
    return 'Other';
  };

  const getType = (item: ActionableMissingItem) => {
    if (item.id.startsWith('ctx-')) return 'Context';
    if (item.id.startsWith('met-')) return 'Metrics';
    if (item.id.startsWith('ug-')) return 'User Groups';
    return item.aiAssist?.domain || 'General';
  };

  const groupedItems = missingItems.reduce((acc, item) => {
    const level = getLevel(item);
    const type = getType(item);
    if (!acc[level]) acc[level] = {};
    if (!acc[level][type]) acc[level][type] = [];
    acc[level][type].push(item);
    return acc;
  }, {} as Record<string, Record<string, ActionableMissingItem[]>>);

  const availableLevels = ['Foundation', 'Level 1 (Capabilities)', 'Level 2 (Functions)', 'Level 3 (Details)', 'Level 4 (Acceptance Criteria)'].filter(l => groupedItems[l]);

  const getObjectTypeBadge = (item: ActionableMissingItem) => {
    if (item.id.startsWith('ctx-')) return <Badge variant="outline" className="text-[10px] h-5 px-1.5 bg-blue-50 text-blue-700 border-blue-200">Context</Badge>;
    if (item.id.startsWith('met-')) return <Badge variant="outline" className="text-[10px] h-5 px-1.5 bg-emerald-50 text-emerald-700 border-emerald-200">Metric</Badge>;
    if (item.id.startsWith('ug-')) return <Badge variant="outline" className="text-[10px] h-5 px-1.5 bg-amber-50 text-amber-700 border-amber-200">User Group</Badge>;
    
    const domain = item.aiAssist?.domain;

    if (item.id.startsWith('l1-')) {
      const label = domain ? `${domain} Capability` : 'Capability';
      return <Badge variant="outline" className="text-[10px] h-5 px-1.5 bg-violet-50 text-violet-700 border-violet-200">{label}</Badge>;
    }
    if (item.id.startsWith('l2-')) {
      let label = 'Function';
      if (domain === 'Experience') label = 'Use Case';
      if (domain === 'Agent') label = 'Skill';
      if (domain === 'Workflow') label = 'Workflow Step';
      if (domain === 'Integration') label = 'System';
      return <Badge variant="outline" className="text-[10px] h-5 px-1.5 bg-purple-50 text-purple-700 border-purple-200">{label}</Badge>;
    }
    if (item.id.startsWith('l3-')) {
      let label = 'Detail';
      if (domain === 'Experience') label = 'User Story';
      if (domain === 'Agent') label = 'Agent Tool';
      if (domain === 'Workflow') label = 'Workflow Action';
      if (domain === 'Integration') label = 'Spec';
      return <Badge variant="outline" className="text-[10px] h-5 px-1.5 bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200">{label}</Badge>;
    }
    if (item.id.startsWith('l4-')) {
      return <Badge variant="outline" className="text-[10px] h-5 px-1.5 bg-pink-50 text-pink-700 border-pink-200">Acceptance Criteria</Badge>;
    }
    return null;
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 pb-24 px-4 md:px-8" data-testid="page-strategy-completeness">
      {/* ── Header ────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
          <Link to="/admin/design-time/strategy"><ChevronLeft className="w-4 h-4" /></Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight font-mono text-indigo-500 flex items-center gap-3">
            <Shield className="w-7 h-7" /> STRATEGY COMPLETENESS
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Actionable checklist to complete your Blueprint Strategy</p>
        </div>
        <div className="flex items-center gap-4">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <Settings className="w-4 h-4" /> Filter Rules
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80" align="end">
              <div className="space-y-4">
                <div className="space-y-2">
                  <h4 className="font-medium leading-none">Completeness Rules</h4>
                  <p className="text-sm text-muted-foreground">Adjust what is required to reach 100% completeness.</p>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between space-x-2">
                    <Label htmlFor="ignore-l4" className="flex flex-col space-y-1">
                      <span>Ignore L4 Acceptance Criteria</span>
                      <span className="font-normal text-xs text-muted-foreground">Don't require L4s to be filled out</span>
                    </Label>
                    <Switch id="ignore-l4" checked={completenessConfig.ignoreL4 || false} onCheckedChange={toggleIgnoreL4} />
                  </div>
                  <div className="flex items-center justify-between space-x-2">
                    <Label htmlFor="ignore-intg" className="flex flex-col space-y-1">
                      <span>Ignore L3 Integrations</span>
                      <span className="font-normal text-xs text-muted-foreground">Don't require L3 details for Systems</span>
                    </Label>
                    <Switch id="ignore-intg" checked={completenessConfig.ignoreL3Domains?.includes('Integration') || false} onCheckedChange={() => toggleIgnoreL3Domain('Integration')} />
                  </div>
                  <div className="flex items-center justify-between space-x-2">
                    <Label htmlFor="ignore-agent" className="flex flex-col space-y-1">
                      <span>Ignore L3 Agent Tools</span>
                      <span className="font-normal text-xs text-muted-foreground">Don't require L3 details for Skills</span>
                    </Label>
                    <Switch id="ignore-agent" checked={completenessConfig.ignoreL3Domains?.includes('Agent') || false} onCheckedChange={() => toggleIgnoreL3Domain('Agent')} />
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <Badge variant={completeness.score === 100 ? 'default' : 'destructive'} className="text-sm px-3 py-1 font-mono">
            {completeness.score}% COMPLETE
          </Badge>
        </div>
      </div>
      <div className="h-1.5 rounded-full bg-gradient-to-r from-indigo-500 to-violet-600" />

      {completeness.isComplete ? (
        <Card className="bg-emerald-500/10 border-emerald-500/30">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
            </div>
            <h2 className="text-2xl font-bold text-emerald-600 mb-2">Strategy is 100% Complete!</h2>
            <p className="text-muted-foreground max-w-md">
              You have successfully defined your business context, metrics, user groups, and capability models.
            </p>
            <Button className="mt-6" asChild>
              <Link to="/admin/design-time/architecture">Proceed to Architecture →</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          <p className="text-muted-foreground">
            You must resolve the following incomplete items before you can proceed to the Architecture phase. Click any item to jump directly to the editor.
          </p>

          {availableLevels.length > 0 && (
            <Tabs defaultValue={availableLevels[0]} className="w-full">
              <TabsList className="mb-6 flex-wrap h-auto w-full justify-start bg-muted/50 p-1">
                {availableLevels.map(level => (
                  <TabsTrigger key={level} value={level} className="text-sm">{level}</TabsTrigger>
                ))}
              </TabsList>

              {availableLevels.map(level => {
                const typesObj = groupedItems[level];
                const types = Object.keys(typesObj).sort();
                const currentType = activeTypes[level] || types[0];

                return (
                  <TabsContent key={level} value={level} className="mt-0 outline-none">
                    <div className="flex flex-col md:flex-row gap-6">
                      {/* Side Nav */}
                      <div className="w-full md:w-56 shrink-0 flex flex-col gap-1">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-3">By Type</h4>
                        {types.map(type => (
                          <button 
                            key={type}
                            className={`text-left px-3 py-2 rounded-md text-sm transition-all flex items-center justify-between ${
                              currentType === type 
                                ? "bg-indigo-50 text-indigo-700 font-medium border border-indigo-100 shadow-sm" 
                                : "hover:bg-muted text-muted-foreground border border-transparent"
                            }`}
                            onClick={() => setActiveTypes(prev => ({ ...prev, [level]: type }))}
                          >
                            <span>{type}</span>
                            <Badge variant="secondary" className="text-[10px] ml-2">{typesObj[type].length}</Badge>
                          </button>
                        ))}
                      </div>

                      {/* List Content */}
                      <div className="flex-1 space-y-2 pb-24">
                        {typesObj[currentType] && typesObj[currentType].length > 0 && (
                          <div className="flex items-center gap-2 px-1 mb-3">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="h-7 text-xs px-2 gap-1" 
                              onClick={() => toggleSelectAll(typesObj[currentType].filter(item => item.aiAssist))}
                            >
                              <ListChecks className="w-3.5 h-3.5" /> 
                              {typesObj[currentType].filter(i => i.aiAssist).every(i => selectedItemIds.has(i.id)) ? 'Deselect All' : 'Select All AI Items'}
                            </Button>
                            <span className="text-xs text-muted-foreground ml-auto">{typesObj[currentType].length} items</span>
                          </div>
                        )}
                        {typesObj[currentType]?.map((item) => (
                          <Card 
                            key={item.id} 
                            className={`cursor-pointer transition-all group overflow-hidden ${selectedItemIds.has(item.id) ? 'border-violet-500 bg-violet-50/50 shadow-sm' : 'hover:border-indigo-500/50 hover:shadow-md'}`}
                            onClick={() => handleAction(item)}
                          >
                            <div className="flex items-center p-3 sm:p-4 gap-4">
                              {item.aiAssist ? (
                                <div className="shrink-0" onClick={e => toggleSelection(e, item.id)}>
                                  <Checkbox checked={selectedItemIds.has(item.id)} />
                                </div>
                              ) : (
                                <div className="w-2 h-2 rounded-full bg-destructive shrink-0" />
                              )}
                              <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-2">
                                <p className="text-sm font-medium group-hover:text-indigo-600 transition-colors flex-1">{item.message}</p>
                                <div className="flex items-center gap-2 shrink-0">
                                  {getObjectTypeBadge(item)}
                                </div>
                              </div>
                              
                              {item.aiAssist && (
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="h-7 text-[10px] gap-1 px-2 text-violet-600 hover:text-violet-700 hover:bg-violet-50 shrink-0" 
                                  onClick={(e: any) => { e.stopPropagation(); setAiAssistState(item.aiAssist); }}
                                >
                                  <Sparkles className="w-3 h-3" /> AI Complete
                                </Button>
                              )}
                              
                              <ChevronLeft className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all rotate-180 shrink-0" />
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  </TabsContent>
                );
              })}
            </Tabs>
          )}
        </div>
      )}

      {aiAssistState?.dialogType === 'L1Details' && (
        <L1DetailsGeneratorDialog open={true} onOpenChange={(open) => !open && setAiAssistState(null)} domain={aiAssistState.domain} capabilityName={aiAssistState.entityName} onApply={applyDrafts} />
      )}
      {aiAssistState?.dialogType === 'L2List' && (
        <L2ListGeneratorDialog open={true} onOpenChange={(open) => !open && setAiAssistState(null)} domain={aiAssistState.domain} capabilityName={aiAssistState.entityName} onApply={applyDrafts} />
      )}
      {aiAssistState?.dialogType === 'L2Details' && (
        <L2DetailsGeneratorDialog open={true} onOpenChange={(open) => !open && setAiAssistState(null)} domain={aiAssistState.domain} functionName={aiAssistState.entityName} onApply={applyDrafts} />
      )}
      {aiAssistState?.dialogType === 'L3List' && (
        <L3ListGeneratorDialog open={true} onOpenChange={(open) => !open && setAiAssistState(null)} domain={aiAssistState.domain} functionName={aiAssistState.entityName} itemLabel="Details" onApply={applyDrafts} />
      )}
      {aiAssistState?.dialogType === 'AcceptanceCriteria' && (
        <AcceptanceCriteriaGeneratorDialog open={true} onOpenChange={(open) => !open && setAiAssistState(null)} itemName={aiAssistState.entityName} itemDescription={aiAssistState.itemDescription || ''} onApply={applyDrafts} />
      )}

      {selectedItemIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-10 fade-in flex items-center gap-4 px-6 py-3 bg-white/90 backdrop-blur border shadow-xl rounded-full">
          <Badge variant="secondary" className="px-2 py-0.5">{selectedItemIds.size} Selected</Badge>
          <Button variant="ghost" size="sm" onClick={() => setSelectedItemIds(new Set())}>Clear</Button>
          <div className="w-px h-6 bg-border mx-2" />
          <Button onClick={() => setBulkDialogOpen(true)} className="bg-violet-600 hover:bg-violet-700 text-white gap-2 shadow-sm rounded-full px-6">
            <Sparkles className="w-4 h-4" /> Bulk AI Complete
          </Button>
        </div>
      )}

      <BulkAIGeneratorDialog 
        open={bulkDialogOpen} 
        onOpenChange={val => {
          setBulkDialogOpen(val);
          if (!val) setSelectedItemIds(new Set()); // clear after success
        }} 
        items={missingItems.filter(i => selectedItemIds.has(i.id))}
        onApplyItem={applyBulkItemDrafts}
      />
    </div>
  );
}
