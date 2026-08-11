import type { DesignTimeProject } from '../types/design-time-project';

export interface ActionableMissingItem {
  id: string;
  category: 'Context' | 'Metrics' | 'User Groups' | 'Domain Model';
  message: string;
  actionType: 'focus_tab' | 'navigate_to_entity';
  targetTab?: 'context' | 'metrics' | 'users' | 'capabilities' | 'value_streams';
  targetId?: string;
  targetEntity?: 'capability' | 'function';
  aiAssist?: {
    dialogType: 'L1Details' | 'L2List' | 'L2Details' | 'L3List' | 'AcceptanceCriteria';
    domain: string;
    entityName: string;
    entityId: string;
    itemDescription?: string;
  };
}

export interface StrategyCompletenessReport {
  isComplete: boolean;
  score: number;
  missingItems: ActionableMissingItem[];
}

export interface StrategyCompletenessConfig {
  ignoreL4?: boolean;
  ignoreL3Domains?: string[];
}

export function analyzeStrategyCompleteness(project: DesignTimeProject | null): StrategyCompletenessReport {
  if (!project || !project.strategy) {
    return { isComplete: false, score: 0, missingItems: [{ id: 'init', category: 'Context', message: 'Project or strategy is not initialized.', actionType: 'focus_tab', targetTab: 'context' }] };
  }

  const s = project.strategy;
  const missingItems: ActionableMissingItem[] = [];
  const config = (project.metadata?.completeness_config as StrategyCompletenessConfig) || {};
  
  // Weights (Total = 100)
  // Context: 20
  // Metrics: 20
  // User Groups: 20
  // Capabilities: 40

  let earnedPoints = 0;

  // 1. Context (20 pts)
  let contextValidChecks = 0;
  if (!s.introduction?.trim()) { missingItems.push({ id: 'ctx-intro', category: 'Context', message: 'Missing Introduction', actionType: 'focus_tab', targetTab: 'context' }); } else { contextValidChecks++; }
  if (!s.problem_statement?.trim()) { missingItems.push({ id: 'ctx-prob', category: 'Context', message: 'Missing Problem Statement', actionType: 'focus_tab', targetTab: 'context' }); } else { contextValidChecks++; }
  if (!s.solution_statement?.trim()) { missingItems.push({ id: 'ctx-sol', category: 'Context', message: 'Missing Solution Statement', actionType: 'focus_tab', targetTab: 'context' }); } else { contextValidChecks++; }
  
  earnedPoints += (contextValidChecks / 3) * 20;

  // 2. Metrics (20 pts)
  if (!s.success_measures || s.success_measures.length === 0) {
    missingItems.push({ id: 'met-none', category: 'Metrics', message: 'At least one Success Measure is required', actionType: 'focus_tab', targetTab: 'context' });
  } else {
    let metricsValidChecks = 0;
    s.success_measures.forEach((m, idx) => {
      if (!m.name?.trim() || !m.measurement?.trim() || !m.baseline?.trim() || !m.target?.trim()) {
        missingItems.push({ id: `met-${m.id || idx}`, category: 'Metrics', message: `Success Measure "${m.name || `Metric ${idx + 1}`}" is incomplete`, actionType: 'focus_tab', targetTab: 'context' });
      } else {
        metricsValidChecks++;
      }
    });
    earnedPoints += (metricsValidChecks / s.success_measures.length) * 20;
  }

  // 3. User Groups (20 pts)
  if (!s.user_groups || s.user_groups.length === 0) {
    missingItems.push({ id: 'ug-none', category: 'User Groups', message: 'At least one User Group is required', actionType: 'focus_tab', targetTab: 'users' });
  } else {
    let groupsValidChecks = 0;
    s.user_groups.forEach((ug, idx) => {
      if (!ug.name?.trim() || !ug.description?.trim()) {
        missingItems.push({ id: `ug-${ug.user_group_id || idx}`, category: 'User Groups', message: `User Group "${ug.name || `Group ${idx + 1}`}" is missing name or description`, actionType: 'focus_tab', targetTab: 'users' });
      } else {
        groupsValidChecks++;
      }
    });
    earnedPoints += (groupsValidChecks / s.user_groups.length) * 20;
  }

  // 4. Domain Models (40 pts)
  let domainTotalChecks = 0;
  let domainPassedChecks = 0;

  const l1Capabilities = [
    ...(s.capabilities?.experiences || []),
    ...(s.capabilities?.agents || []),
    ...(s.capabilities?.workflows || []),
    ...(s.capabilities?.integrations || [])
  ];

  const l2Functions = [
    ...(s.functions?.use_cases || []),
    ...(s.functions?.skills || []),
    ...(s.functions?.workflow_steps || []),
    ...(s.functions?.systems || [])
  ];

  const l3Details = [
    ...(s.details?.user_stories || []),
    ...(s.details?.agent_tools || []),
    ...(s.details?.workflow_actions || []),
    ...(s.details?.specs || [])
  ];

  if (l1Capabilities.length === 0) {
    // If no capabilities at all, the base check fails.
    domainTotalChecks = 1;
    missingItems.push({ id: 'l1-none', category: 'Domain Model', message: 'At least one L1 Capability must be defined', actionType: 'focus_tab', targetTab: 'capabilities' });
  } else {
    l1Capabilities.forEach(l1 => {
      domainTotalChecks++;
      if (!l1.name?.trim() || !l1.description?.trim()) {
        missingItems.push({ id: `l1-req-${l1.capability_id}`, category: 'Domain Model', message: `L1 Capability "${l1.name || l1.capability_id}" is missing name or description`, actionType: 'navigate_to_entity', targetEntity: 'capability', targetId: l1.capability_id, aiAssist: { dialogType: 'L1Details', domain: l1.domain, entityName: l1.name || 'Capability', entityId: l1.capability_id } });
      } else {
        domainPassedChecks++;
      }

      domainTotalChecks++;
      const childrenL2 = l2Functions.filter(l2 => l2.capability_ref === l1.capability_id);
      if (childrenL2.length === 0) {
        missingItems.push({ id: `l1-empty-${l1.capability_id}`, category: 'Domain Model', message: `L1 Capability "${l1.name || l1.capability_id}" has no L2 Functions defined`, actionType: 'navigate_to_entity', targetEntity: 'capability', targetId: l1.capability_id, aiAssist: { dialogType: 'L2List', domain: l1.domain, entityName: l1.name || 'Capability', entityId: l1.capability_id } });
      } else {
        domainPassedChecks++;
      }
    });

    l2Functions.forEach(l2 => {
      domainTotalChecks++;
      if (!l2.name?.trim() || !l2.description?.trim()) {
        missingItems.push({ id: `l2-req-${l2.function_id}`, category: 'Domain Model', message: `L2 Function "${l2.name || l2.function_id}" is missing name or description`, actionType: 'navigate_to_entity', targetEntity: 'function', targetId: l2.function_id, aiAssist: { dialogType: 'L2Details', domain: l2.domain, entityName: l2.name || 'Function', entityId: l2.function_id } });
      } else {
        domainPassedChecks++;
      }

      if (!config.ignoreL3Domains?.includes(l2.domain)) {
        domainTotalChecks++;
        const childrenL3 = l3Details.filter(l3 => l3.function_ref === l2.function_id);
        if (childrenL3.length === 0) {
          missingItems.push({ id: `l2-empty-${l2.function_id}`, category: 'Domain Model', message: `L2 Function "${l2.name || l2.function_id}" has no L3 Details defined`, actionType: 'navigate_to_entity', targetEntity: 'function', targetId: l2.function_id, aiAssist: { dialogType: 'L3List', domain: l2.domain, entityName: l2.name || 'Function', entityId: l2.function_id } });
        } else {
          domainPassedChecks++;
        }
      }
    });

    l3Details.forEach(l3 => {
      if (config.ignoreL3Domains?.includes(l3.domain)) {
        return;
      }

      const l2Parent = l2Functions.find(f => f.function_id === l3.function_ref);
      
      domainTotalChecks++;
      if (!l3.name?.trim()) {
        missingItems.push({ id: `l3-req-${l3.detail_id}`, category: 'Domain Model', message: `L3 Detail "${l3.detail_id}" is missing a name`, actionType: 'navigate_to_entity', targetEntity: 'function', targetId: l2Parent ? l2Parent.function_id : undefined });
      } else {
        domainPassedChecks++;
      }

      if (!config.ignoreL4) {
        domainTotalChecks++;
        if (!l3.acceptance_criteria || l3.acceptance_criteria.length === 0) {
          missingItems.push({ id: `l3-ac-${l3.detail_id}`, category: 'Domain Model', message: `L3 Detail "${l3.name || l3.detail_id}" has no L4 Acceptance Criteria`, actionType: 'navigate_to_entity', targetEntity: 'function', targetId: l2Parent ? l2Parent.function_id : undefined, aiAssist: { dialogType: 'AcceptanceCriteria', domain: l3.domain, entityName: l3.name || 'Detail', entityId: l3.detail_id, itemDescription: l3.description } });
        } else {
          domainPassedChecks++;
          
          l3.acceptance_criteria.forEach((ac, idx) => {
            domainTotalChecks++;
            if (!ac.given?.trim() || !ac.when?.trim() || !ac.then?.trim()) {
              missingItems.push({ id: `l4-req-${ac.ac_id || idx}`, category: 'Domain Model', message: `L4 Acceptance Criteria #${idx + 1} for "${l3.name || l3.detail_id}" is incomplete`, actionType: 'navigate_to_entity', targetEntity: 'function', targetId: l2Parent ? l2Parent.function_id : undefined });
            } else {
              domainPassedChecks++;
            }
          });
        }
      }
    });
    
    if (domainTotalChecks > 0) {
      earnedPoints += (domainPassedChecks / domainTotalChecks) * 40;
    }
  }

  return {
    isComplete: missingItems.length === 0,
    score: Math.round(earnedPoints),
    missingItems
  };
}
