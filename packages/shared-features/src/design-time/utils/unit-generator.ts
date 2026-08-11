import { generateId } from './id-generator';
import type { 
  DesignTimeProject, 
  ExecutionUnit, 
  CapabilityDomain, 
  AgentContext,
  L3Detail
} from '../types/design-time-project';

export function generateExecutionUnitsForPhase(
  project: DesignTimeProject,
  phaseId: string
): ExecutionUnit[] {
  const si = project.solution_intent;
  const phaseMaps = si.phase_capability_map.filter(m => m.phase_ref === phaseId);
  const existingUnits = si.execution_units || [];
  
  const allDetails = [
    ...project.strategy.details.user_stories,
    ...project.strategy.details.agent_tools,
    ...project.strategy.details.workflow_actions,
    ...project.strategy.details.specs
  ];

  const allFunctions = [
    ...project.strategy.functions.use_cases,
    ...project.strategy.functions.skills,
    ...project.strategy.functions.workflow_steps,
    ...project.strategy.functions.systems
  ];

  const allCapabilities = [
    ...project.strategy.capabilities.experiences,
    ...project.strategy.capabilities.agents,
    ...project.strategy.capabilities.workflows,
    ...project.strategy.capabilities.integrations
  ];

  const newUnits: ExecutionUnit[] = [];
  
  for (const map of phaseMaps) {
    const capability = allCapabilities.find(c => c.capability_id === map.capability_ref);
    if (!capability) continue;

    for (const detailRef of map.included_detail_refs || []) {
      // Check if unit already exists
      const exists = existingUnits.some(u => u.detail_ref === detailRef && u.phase_ref === phaseId);
      if (exists) continue;

      const detail = allDetails.find(d => d.detail_id === detailRef);
      if (!detail) continue;

      const func = allFunctions.find(f => f.function_id === detail.function_ref);
      if (!func) continue;

      let domain: CapabilityDomain = 'Experience';
      if (detail.detail_id.startsWith('US-')) domain = 'Experience';
      else if (detail.detail_id.startsWith('TOOL-')) domain = 'Agent';
      else if (detail.detail_id.startsWith('WA-')) domain = 'Workflow';
      else if (detail.detail_id.startsWith('SPEC-')) domain = 'Integration';

      const agentContext = assembleAgentContext(project, capability, func, detail);

      const unit: ExecutionUnit = {
        unit_id: generateId('UNIT'),
        phase_ref: phaseId,
        capability_ref: capability.capability_id,
        function_ref: func.function_id,
        detail_ref: detail.detail_id,
        domain,
        sequence: newUnits.length + existingUnits.length + 1,
        depends_on: [],
        unlocks: [],
        status: 'Ready',
        agent_context: agentContext,
        agent_output: null,
        validation: null
      };

      newUnits.push(unit);
    }
  }

  return newUnits;
}

export function assembleAgentContext(
  project: DesignTimeProject,
  capability: any,
  func: any,
  detail: L3Detail
): AgentContext {
  const valueStream = project.strategy.value_streams.find(vs => 
    vs.capability_refs.includes(capability.capability_id)
  );

  return {
    instruction: `Implement the provided ${capability.domain} detail based on the architectural constraints and solution intent.`,
    blueprint_snapshot: {
      solution_context: project.strategy.solution_statement || '',
      value_stream_name: valueStream?.name || 'Core System Flow',
      capability: {
        id: capability.capability_id,
        name: capability.name,
        description: capability.description || ''
      },
      function: {
        id: func.function_id,
        name: func.name,
        description: func.description || ''
      },
      detail
    },
    output_schema: getOutputSchemaForDomain(capability.domain),
    validation_criteria: detail.acceptance_criteria?.map(ac => `Given ${ac.given}, When ${ac.when}, Then ${ac.then}`) || [],
    phase_corrections: []
  };
}

function getOutputSchemaForDomain(domain: string): object {
  switch (domain) {
    case 'Experience':
      return {
        type: 'object',
        properties: {
          component_code: { type: 'string' },
          css_styles: { type: 'string' },
          hooks: { type: 'array', items: { type: 'string' } }
        }
      };
    case 'Agent':
      return {
        type: 'object',
        properties: {
          system_prompt: { type: 'string' },
          tool_schemas: { type: 'array', items: { type: 'object' } }
        }
      };
    case 'Workflow':
      return {
        type: 'object',
        properties: {
          state_machine: { type: 'object' },
          handlers: { type: 'array', items: { type: 'string' } }
        }
      };
    case 'Integration':
      return {
        type: 'object',
        properties: {
          api_spec: { type: 'object' },
          dto_mappings: { type: 'object' }
        }
      };
    default:
      return {};
  }
}
