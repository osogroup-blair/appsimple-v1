import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBlueprintStore } from '../store/blueprint-store';
import { Card, CardContent, Button, Badge } from '@appsimple/ui';
import { Shield, ChevronLeft, AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import type { ActionableMissingItem } from '../utils/strategy-analyzer';
import { L1DetailsGeneratorDialog, L2ListGeneratorDialog, L2DetailsGeneratorDialog, L3ListGeneratorDialog, AcceptanceCriteriaGeneratorDialog } from '../components/capability-ai-generators';

export function StrategyCompletenessPage() {
  const project = useBlueprintStore(state => state.project);
  const navigate = useNavigate();
  const [aiAssistState, setAiAssistState] = useState<any | null>(null);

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
        const payload = { function_ref: entityId, name: draft.name, description: draft.description };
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

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-muted-foreground">No project loaded. <Link to="/admin/design-time" className="text-indigo-500 underline">Return to Hub</Link></p>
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
    </div>
  );
}
  const completeness = useBlueprintStore.getState().getStrategyCompleteness();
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

  // Group items by category
  const categories: Record<string, ActionableMissingItem[]> = {
    'Context': [],
    'Metrics': [],
    'User Groups': [],
    'Domain Model': []
  };

  missingItems.forEach(item => {
    if (categories[item.category]) categories[item.category].push(item);
  });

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
        <div className="text-right">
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

          {Object.entries(categories).map(([cat, items]) => {
            if (items.length === 0) return null;
            return (
              <div key={cat} className="space-y-3">
                <h3 className="text-lg font-semibold font-mono flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500" /> {cat} ({items.length})
                </h3>
                <div className="grid gap-2">
                  {items.map((item) => (
                    <Card 
                      key={item.id} 
                      className="cursor-pointer hover:border-indigo-500/50 hover:shadow-md transition-all group overflow-hidden"
                      onClick={() => handleAction(item)}
                    >
                      <div className="flex items-center p-3 sm:p-4 gap-4">
                        <div className="w-2 h-2 rounded-full bg-destructive shrink-0" />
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
            );
          })}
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
    </div>
  );
}
