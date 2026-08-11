import type { DesignTimeProject } from '../types/design-time-project';

export interface ArchitectureTarget {
  id: string;
  type: string;
  name: string;
}

export interface TraceabilityLink {
  id: string;
  type: string;
  name: string;
}

export interface SynthesisNode {
  id: string;
  domain: 'Experience' | 'Information' | 'Process' | 'Resources';
  direction: 'TopDown' | 'BottomUp';
  status: 'Synthesized' | 'Pending' | 'Orphaned';
  
  strategySource?: {
    id: string;
    type: string;
    name: string;
  };
  
  architectureTargets: ArchitectureTarget[];
  traceabilityLinks: TraceabilityLink[];
  
  aiAssist?: {
    dialogType: string;
    domain: string;
    entityName?: string;
    entityId?: string;
    context?: any;
  };
}

export interface ArchitectureCompletenessReport {
  isComplete: boolean;
  score: number;
  nodes: SynthesisNode[];
  missingItems: SynthesisNode[]; // alias for pending/orphaned
}

export function analyzeArchitectureCompleteness(project: DesignTimeProject | null): ArchitectureCompletenessReport {
  if (!project || !project.architecture || !project.strategy) {
    return { isComplete: false, score: 0, nodes: [], missingItems: [] };
  }

  const s = project.strategy;
  const a = project.architecture;
  
  // Normalize arrays in case of corrupted data
  const normalizeArray = (val: any) => {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === 'object') return Object.values(val).flat();
    return [];
  };

  const aPages = normalizeArray(a.pages);
  const aBOs = normalizeArray(a.business_objects);
  const aFlows = normalizeArray(a.flow_items);
  const aStateModels = normalizeArray(a.state_models);
  const aSystems = normalizeArray(a.system_components);

  const nodes: SynthesisNode[] = [];
  
  let earnedPoints = 0;
  let totalChecks = 0;

  // 1. Experience (Pages)
  const useCases = s.functions?.use_cases || [];
  
  // Top-Down: Strategy Use Cases -> Architecture Pages
  useCases.forEach(uc => {
    totalChecks++;
    // Pages referenced directly by UC
    const matchingPages = aPages.filter((p: any) => uc.pages?.includes(p.page_id) || p.name === uc.name || p.title === uc.name);
    
    if (matchingPages.length === 0) {
      nodes.push({
        id: `arch-page-uc-${uc.function_id}`,
        domain: 'Experience',
        direction: 'TopDown',
        status: 'Pending',
        strategySource: { id: uc.function_id, type: 'Use Case', name: uc.name },
        architectureTargets: [],
        traceabilityLinks: [],
        aiAssist: { dialogType: 'PageGenerator', domain: 'Experience', entityName: uc.name, entityId: uc.function_id, context: uc }
      });
    } else {
      earnedPoints++;
      nodes.push({
        id: `arch-page-uc-${uc.function_id}`,
        domain: 'Experience',
        direction: 'TopDown',
        status: 'Synthesized',
        strategySource: { id: uc.function_id, type: 'Use Case', name: uc.name },
        architectureTargets: matchingPages.map(p => ({ id: p.page_id, type: 'Page', name: p.title || p.name })),
        traceabilityLinks: []
      });
    }
  });

  // Bottom-Up: Orphaned Pages
  aPages.forEach((p: any) => {
    const isMapped = useCases.some((uc: any) => uc.pages?.includes(p.page_id) || uc.name === p.name || uc.title === p.title);
    if (!isMapped) {
      nodes.push({
        id: `orphan-page-${p.page_id}`,
        domain: 'Experience',
        direction: 'BottomUp',
        status: 'Orphaned',
        architectureTargets: [{ id: p.page_id, type: 'Page', name: p.title || p.name }],
        traceabilityLinks: [],
        aiAssist: { dialogType: 'UseCaseGenerator', domain: 'Experience', entityName: p.title || p.name, entityId: p.page_id, context: p }
      });
    }
  });

  // 2. Information (Business Objects)
  // Top-Down: Check if BO is referenced and has a state model
  const workflowSteps = s.functions?.workflow_steps || [];
  aBOs.forEach((bo: any) => {
    totalChecks++; // Check: Is BO referenced by strategy?
    
    const isReferencedByUc = useCases.some(uc => uc.business_object_refs?.includes(bo.object_id));
    const isReferencedByWs = workflowSteps.some(ws => ws.business_object_refs?.includes(bo.object_id));
    const isReferenced = isReferencedByUc || isReferencedByWs;

    if (!isReferenced) {
      nodes.push({
        id: `orphan-bo-${bo.object_id}`,
        domain: 'Information',
        direction: 'BottomUp',
        status: 'Orphaned',
        architectureTargets: [{ id: bo.object_id, type: 'Business Object', name: bo.name }],
        traceabilityLinks: [],
        aiAssist: { dialogType: 'DomainCapabilityGenerator', domain: 'Information', entityName: bo.name, entityId: bo.object_id, context: bo }
      });
    } else {
      earnedPoints++;
      
      // Additional checks for BO health: Has State Model?
      totalChecks++;
      const hasStateModel = aStateModels.some((sm: any) => sm.applies_to_ref === bo.object_id);
      if (hasStateModel) {
        earnedPoints++;
      } else {
        nodes.push({
          id: `health-sm-bo-${bo.object_id}`,
          domain: 'Information',
          direction: 'TopDown',
          status: 'Pending',
          strategySource: { id: bo.object_id, type: 'Business Object', name: bo.name },
          architectureTargets: [],
          traceabilityLinks: [],
          aiAssist: { dialogType: 'StateModelGenerator', domain: 'Process', entityName: bo.name, entityId: bo.object_id, context: bo }
        });
      }
      
      // Additional check: Has attributes?
      totalChecks++;
      const hasAttributes = bo.attributes && bo.attributes.length > 0;
      if (hasAttributes) {
        earnedPoints++;
      } else {
        nodes.push({
          id: `health-attr-bo-${bo.object_id}`,
          domain: 'Information',
          direction: 'TopDown',
          status: 'Pending',
          strategySource: { id: bo.object_id, type: 'Business Object', name: bo.name },
          architectureTargets: [{ id: bo.object_id, type: 'Business Object', name: bo.name + ' (Missing Attributes)' }],
          traceabilityLinks: [],
          aiAssist: { dialogType: 'BusinessObjectGenerator', domain: 'Information', entityName: bo.name, entityId: bo.object_id, context: bo }
        });
      }
      
      // Node for synthesized reference
      nodes.push({
        id: `arch-bo-ref-${bo.object_id}`,
        domain: 'Information',
        direction: 'TopDown',
        status: 'Synthesized',
        strategySource: { id: bo.object_id, type: 'Business Object', name: bo.name },
        architectureTargets: [{ id: bo.object_id, type: 'Business Object', name: bo.name }],
        traceabilityLinks: []
      });
    }
  });

  // If no BOs exist, add a TopDown pending node
  if (aBOs.length === 0) {
    totalChecks++;
    nodes.push({
      id: 'arch-bo-none',
      domain: 'Information',
      direction: 'TopDown',
      status: 'Pending',
      strategySource: { id: 'domain-core', type: 'Strategy', name: 'Core Domain Model' },
      architectureTargets: [],
      traceabilityLinks: [],
      aiAssist: { dialogType: 'BusinessObjectGenerator', domain: 'Information', context: s }
    });
  }

  // 3. Process (Flow Items)
  const processStrategyNodes = [...workflowSteps, ...useCases];
  processStrategyNodes.forEach(ws => {
    const typeLabel = (ws as any).domain === 'Workflow' ? 'Workflow Step' : 'Use Case';
    totalChecks++;
    
    const matchingFlowItems = aFlows.filter((fi: any) => ws.flow_item_refs?.includes(fi.flow_item_id));
    if (matchingFlowItems.length === 0) {
      nodes.push({
        id: `arch-flow-ws-${ws.function_id}`,
        domain: 'Process',
        direction: 'TopDown',
        status: 'Pending',
        strategySource: { id: ws.function_id, type: typeLabel, name: ws.name },
        architectureTargets: [],
        traceabilityLinks: [],
        aiAssist: { dialogType: 'FlowItemGenerator', domain: 'Workflow', entityName: ws.name, entityId: ws.function_id, context: ws }
      });
    } else {
      earnedPoints++;
      nodes.push({
        id: `arch-flow-ws-${ws.function_id}`,
        domain: 'Process',
        direction: 'TopDown',
        status: 'Synthesized',
        strategySource: { id: ws.function_id, type: typeLabel, name: ws.name },
        architectureTargets: matchingFlowItems.map((fi: any) => ({ id: fi.flow_item_id, type: 'Flow Item', name: fi.name })),
        traceabilityLinks: []
      });
    }
  });

  // Bottom-up: Orphaned Flow Items
  aFlows.forEach((fi: any) => {
    const isMappedToWs = workflowSteps.some((ws: any) => ws.flow_item_refs?.includes(fi.flow_item_id));
    const isMappedToUc = useCases.some(uc => uc.flow_item_refs?.includes(fi.flow_item_id));
    if (!isMappedToWs && !isMappedToUc) {
      nodes.push({
        id: `orphan-flow-${fi.flow_item_id}`,
        domain: 'Process',
        direction: 'BottomUp',
        status: 'Orphaned',
        architectureTargets: [{ id: fi.flow_item_id, type: 'Flow Item', name: fi.name }],
        traceabilityLinks: [],
        aiAssist: { dialogType: 'WorkflowStepGenerator', domain: 'Workflow', entityName: fi.name, entityId: fi.flow_item_id, context: fi }
      });
    }
  });

  // 4. Resources (System Components)
  const systems = s.functions?.systems || [];
  systems.forEach(sys => {
    totalChecks++;
    const matchingComponents = aSystems.filter((sc: any) => sc.name.includes(sys.name) || sc.component_id === sys.function_id);
    
    if (matchingComponents.length === 0) {
      nodes.push({
        id: `arch-sys-comp-${sys.function_id}`,
        domain: 'Resources',
        direction: 'TopDown',
        status: 'Pending',
        strategySource: { id: sys.function_id, type: 'Integration System', name: sys.name },
        architectureTargets: [],
        traceabilityLinks: [],
        aiAssist: { dialogType: 'SystemComponentGenerator', domain: 'Integration', entityName: sys.name, entityId: sys.function_id, context: sys }
      });
    } else {
      earnedPoints++;
      nodes.push({
        id: `arch-sys-comp-${sys.function_id}`,
        domain: 'Resources',
        direction: 'TopDown',
        status: 'Synthesized',
        strategySource: { id: sys.function_id, type: 'Integration System', name: sys.name },
        architectureTargets: matchingComponents.map(sc => ({ id: sc.component_id, type: 'System Component', name: sc.name })),
        traceabilityLinks: []
      });
    }
  });

  // Bottom-up: Orphaned System Components
  aSystems.forEach((sc: any) => {
    const isMapped = systems.some(sys => sc.name.includes(sys.name) || sc.component_id === sys.function_id);
    if (!isMapped) {
      nodes.push({
        id: `orphan-sys-${sc.component_id}`,
        domain: 'Resources',
        direction: 'BottomUp',
        status: 'Orphaned',
        architectureTargets: [{ id: sc.component_id, type: 'System Component', name: sc.name }],
        traceabilityLinks: [],
        aiAssist: { dialogType: 'IntegrationSystemGenerator', domain: 'Integration', entityName: sc.name, entityId: sc.component_id, context: sc }
      });
    }
  });

  if (totalChecks === 0) totalChecks = 1;

  const missingItems = nodes.filter(n => n.status !== 'Synthesized');

  let score = totalChecks > 0 ? Math.round((earnedPoints / totalChecks) * 100) : 0;
  if (isNaN(score)) score = 0;

  return {
    isComplete: missingItems.length === 0,
    score,
    nodes,
    missingItems
  };
}
