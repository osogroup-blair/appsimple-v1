import { useBlueprintStore } from '../store/blueprint-store';
import type { BlueprintId } from '../types/blueprint-v3';

export type EntityRefType = 
  | 'user_groups' 
  | 'value_streams' 
  | 'business_objects' 
  | 'flow_items' 
  | 'state_models' 
  | 'phases' 
  | 'demos' 
  | 'experiences' 
  | 'capabilities_all' 
  | 'workflows' 
  | 'agents' 
  | 'integrations' 
  | 'foundations' 
  | 'state_transitions';

export interface RefOption {
  id: BlueprintId;
  name: string;
  prefix: string;
}

export function useBlueprintOptions(type: EntityRefType | null): RefOption[] {
  const project = useBlueprintStore(state => state.project);
  
  // Provide backward compatibility layer for the hook's internal logic
  const blueprint = project ? {
    user_groups: project.strategy?.user_groups || [],
    value_streams: project.strategy?.value_streams || [],
    business_objects: project.architecture?.business_objects || [],
    flow_items: project.architecture?.flow_items || [],
    state_models: project.architecture?.state_models || [],
    phases: project.solution_intent?.phases || [],
    demos: project.solution_intent?.demos || [],
    requirements: project.strategy?.capabilities || {
      experiences: [], workflows: [], agents: [], integrations: [], foundations: []
    }
  } : null;
  
  if (!blueprint || !type) return [];

  switch (type) {
    case 'user_groups':
      return blueprint.user_groups.map(u => ({ id: u.user_group_id, name: u.name, prefix: 'UG' }));
    case 'value_streams':
      return blueprint.value_streams.map(v => ({ id: v.value_stream_id, name: v.name, prefix: 'VS' }));
    case 'business_objects':
      return blueprint.business_objects.map(b => ({ id: b.object_id, name: b.name, prefix: 'BO' }));
    case 'flow_items':
      return blueprint.flow_items.map(f => ({ id: f.flow_item_id, name: f.name, prefix: 'FI' }));
    case 'state_models':
      return blueprint.state_models.map(s => ({ id: s.state_model_id, name: s.name, prefix: 'SM' }));
    case 'phases':
      return blueprint.phases.map(p => ({ id: p.phase_id, name: p.name, prefix: 'PH' }));
    case 'demos':
      return blueprint.demos.map(d => ({ id: d.demo_id, name: d.name, prefix: 'DEMO' }));
    case 'experiences':
      return blueprint.requirements.experiences.map(e => ({ id: e.capability_id, name: e.name, prefix: 'CAP' }));
    case 'workflows':
      return blueprint.requirements.workflows.map(w => ({ id: w.capability_id, name: w.name, prefix: 'CAP' }));
    case 'agents':
      return blueprint.requirements.agents.map(a => ({ id: a.capability_id, name: a.name, prefix: 'CAP' }));
    case 'integrations':
      return blueprint.requirements.integrations.map(i => ({ id: i.capability_id, name: i.name, prefix: 'CAP' }));
    case 'foundations':
      return blueprint.requirements.foundations.map(f => ({ id: f.capability_id, name: f.name, prefix: 'CAP' }));
    case 'capabilities_all': {
      const { experiences, workflows, agents, integrations, foundations } = blueprint.requirements;
      return [
        ...experiences.map(e => ({ id: e.capability_id, name: e.name, prefix: 'EXP' })),
        ...workflows.map(w => ({ id: w.capability_id, name: w.name, prefix: 'WF' })),
        ...agents.map(a => ({ id: a.capability_id, name: a.name, prefix: 'AGT' })),
        ...integrations.map(i => ({ id: i.capability_id, name: i.name, prefix: 'INT' })),
        ...foundations.map(f => ({ id: f.capability_id, name: f.name, prefix: 'FND' })),
      ];
    }
    case 'state_transitions': {
      const options: RefOption[] = [];
      blueprint.state_models.forEach(sm => {
        sm.transitions.forEach(tr => {
          options.push({
            id: tr.transition_id,
            name: `${sm.name} - ${tr.trigger}`,
            prefix: 'TR'
          });
        });
      });
      return options;
    }
    default:
      return [];
  }
}
