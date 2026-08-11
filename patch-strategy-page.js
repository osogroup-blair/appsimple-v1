const fs = require('fs');
const p = 'packages/shared-features/src/design-time/pages/strategy-completeness-page.tsx';
let txt = fs.readFileSync(p, 'utf8');

// 1. Add useState and Sparkles
txt = txt.replace(/import \{ Link, useNavigate \} from 'react-router-dom';/, "import { useState } from 'react';\nimport { Link, useNavigate } from 'react-router-dom';");
txt = txt.replace(/import \{ Shield, ChevronLeft, AlertTriangle, CheckCircle2 \} from 'lucide-react';/, "import { Shield, ChevronLeft, AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';");

// 2. Add AI Dialogs imports
txt = txt.replace(/import type \{ ActionableMissingItem \} from '\.\.\/utils\/strategy-analyzer';/, "import type { ActionableMissingItem } from '../utils/strategy-analyzer';\nimport { L1DetailsGeneratorDialog, L2ListGeneratorDialog, L2DetailsGeneratorDialog, L3ListGeneratorDialog, AcceptanceCriteriaGeneratorDialog } from '../components/capability-ai-generators';");

// 3. Add handleAction logic
txt = txt.replace(/if \(item\.actionType === 'focus_tab'\) \{\s*navigate\(`\/admin\/design-time\/strategy\?tab=\$\{item\.targetTab\}`\);\s*\} else if \(item\.actionType === 'navigate_to_entity'\) \{\s*\/\/ Pass state \{ expand: true \} to automatically expand the node in the capability editor tree\s*navigate\(`\/admin\/design-time\/capability\/\$\{item\.targetId\}`\, \{ state: \{ expand: true \} \}\);\s*\}/, 
`if (item.actionType === 'focus_tab') {
      navigate(\`/admin/design-time/strategy?tab=\${item.targetTab}\`);
    } else if (item.actionType === 'navigate_to_entity') {
      if (item.targetEntity === 'function') {
        navigate(\`/admin/design-time/function/\${item.targetId}\`, { state: { expand: true } });
      } else {
        navigate(\`/admin/design-time/capability/\${item.targetId}\`, { state: { expand: true } });
      }
    }`);

// 4. Add state and applyDrafts logic
txt = txt.replace(/export function StrategyCompletenessPage\(\) \{\s*const project = useBlueprintStore\(state => state\.project\);\s*const navigate = useNavigate\(\);/,
`export function StrategyCompletenessPage() {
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
      const newACs = (drafts as any[]).map(d => ({ ac_id: \`AC-\${Math.random().toString(36).substr(2, 6)}\`, given: d.given, when: d.when, then: d.then, status: 'Not Tested' as any }));
      const payload = { acceptance_criteria: newACs };
      if (domain === 'Experience') s.updateL3UserStory(entityId, payload);
      if (domain === 'Agent') s.updateL3AgentTool(entityId, payload);
      if (domain === 'Workflow') s.updateL3WorkflowAction(entityId, payload);
      if (domain === 'Integration') s.updateL3Endpoint(entityId, payload);
    }
    
    setAiAssistState(null);
  };`);

// 5. Add button UI
txt = txt.replace(/<div className="flex-1">\s*<p className="text-sm font-medium group-hover:text-indigo-600 transition-colors">\{item\.message\}<\/p>\s*<\/div>\s*<ChevronLeft/,
`<div className="flex-1">
                          <p className="text-sm font-medium group-hover:text-indigo-600 transition-colors">{item.message}</p>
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
                        
                        <ChevronLeft`);

// 6. Append Dialogs at the end
txt = txt.replace(/<\/div>\s*\);\s*\}\s*$/m, 
`      {aiAssistState?.dialogType === 'L1Details' && (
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
}`);

fs.writeFileSync(p, txt);
console.log('done');
