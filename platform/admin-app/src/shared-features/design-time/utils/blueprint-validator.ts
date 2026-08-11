import type { BlueprintV3 } from '../types/blueprint-v3';

export interface ValidationIssue {
  type: 'error' | 'warning';
  message: string;
  entityId?: string;
  domain?: string;
}

export function validateBlueprint(blueprint: BlueprintV3 | null): ValidationIssue[] {
  if (!blueprint) return [];

  const issues: ValidationIssue[] = [];

  // 1. Basic metadata
  if (!blueprint.solution_name || blueprint.solution_name.trim() === '') {
    issues.push({ type: 'error', message: 'Blueprint must have a valid solution name.' });
  }

  // 2. Problem/Solution Analysis completeness
  const psa = blueprint.problem_solution_analysis;
  if (!psa.introduction) issues.push({ type: 'warning', message: 'Problem/Solution Analysis: Missing introduction.' });
  if (!psa.problem_statement) issues.push({ type: 'warning', message: 'Problem/Solution Analysis: Missing problem statement.' });
  if (!psa.solution_statement) issues.push({ type: 'warning', message: 'Problem/Solution Analysis: Missing solution statement.' });

  // 3. Empty domain warnings
  if (blueprint.user_groups.length === 0) {
    issues.push({ type: 'warning', message: 'No User Groups defined. Add at least one to represent stakeholders.' });
  }
  if (blueprint.value_streams.length === 0) {
    issues.push({ type: 'warning', message: 'No Value Streams mapped. The structural model lacks high-level flow.' });
  }
  if (blueprint.business_objects.length === 0) {
    issues.push({ type: 'warning', message: 'No Business Objects defined. Add logical data boundaries.' });
  }
  if (blueprint.flow_items.length === 0) {
    issues.push({ type: 'warning', message: 'No Flow Items defined. Define information packages flowing through processes.' });
  }

  // 4. Collect all known IDs for reference validation
  const allIds = new Set<string>();

  blueprint.user_groups.forEach(ug => allIds.add(ug.user_group_id));
  blueprint.value_streams.forEach(vs => allIds.add(vs.value_stream_id));
  blueprint.business_objects.forEach(bo => allIds.add(bo.object_id));
  blueprint.flow_items.forEach(fi => allIds.add(fi.flow_item_id));
  blueprint.state_models.forEach(sm => { allIds.add(sm.state_model_id); sm.states.forEach(s => allIds.add(s.state_id)); });
  blueprint.phases.forEach(ph => allIds.add(ph.phase_id));
  blueprint.demos.forEach(d => allIds.add(d.demo_id));

  // Collect CAP IDs
  const capIds = new Set<string>();
  for (const domain of ['experiences', 'agents', 'workflows', 'integrations', 'foundations'] as const) {
    for (const cap of blueprint.requirements[domain]) {
      capIds.add(cap.capability_id);
      allIds.add(cap.capability_id);
    }
  }

  // 5. Validate Business Object references
  blueprint.business_objects.forEach(bo => {
    if (bo.state_model_ref && !allIds.has(bo.state_model_ref)) {
      issues.push({ type: 'error', message: `Business Object "${bo.name}" references invalid state model: ${bo.state_model_ref}`, entityId: bo.object_id });
    }
    bo.relationships.forEach(rel => {
      if (rel.target_object_ref && !allIds.has(rel.target_object_ref)) {
        issues.push({ type: 'error', message: `Business Object "${bo.name}" has relationship to unknown object: ${rel.target_object_ref}`, entityId: bo.object_id });
      }
    });
  });



  // 7. Validate Phase references
  blueprint.phases.forEach(ph => {
    ph.capability_refs.forEach(ref => {
      if (ref && !capIds.has(ref)) {
        issues.push({ type: 'warning', message: `Phase "${ph.name}" references unknown capability: ${ref}`, entityId: ph.phase_id });
      }
    });
  });

  // 8. Empty description warnings for requirements
  for (const domain of ['experiences', 'agents', 'workflows', 'integrations', 'foundations'] as const) {
    for (const cap of blueprint.requirements[domain]) {
      if (!cap.description || cap.description.trim() === '') {
        issues.push({ type: 'warning', message: `Capability "${cap.name}" has no description.`, entityId: cap.capability_id, domain });
      }
    }
  }

  // 9. Nested entity validation
  blueprint.requirements.experiences.forEach(exp => {
    if (exp.use_cases.length === 0) issues.push({ type: 'error', message: `Experience "${exp.name}" has no Use Cases.`, entityId: exp.capability_id });
    exp.use_cases.forEach(uc => {
      if (!uc.name) issues.push({ type: 'error', message: 'Use Case missing name', entityId: uc.function_id });
      if (uc.user_stories.length === 0) issues.push({ type: 'warning', message: `Use Case "${uc.name}" has no user stories.`, entityId: uc.function_id });
      uc.user_stories.forEach(us => {
        if (!us.name) issues.push({ type: 'error', message: 'User Story missing name', entityId: us.detail_id });
        if (!us.acceptance_criteria || us.acceptance_criteria.length === 0) issues.push({ type: 'warning', message: `User Story "${us.name}" lacks ACs.`, entityId: us.detail_id });
      });
    });
  });

  blueprint.requirements.agents.forEach(agt => {
    if (agt.skills.length === 0) issues.push({ type: 'error', message: `Agent "${agt.name}" has no Skills defined.`, entityId: agt.capability_id });
    agt.skills.forEach(sk => {
      if (!sk.name) issues.push({ type: 'error', message: 'Agent Skill missing name', entityId: sk.function_id });
      if (sk.tools.length === 0) issues.push({ type: 'warning', message: `Skill "${sk.name}" has no tools.`, entityId: sk.function_id });
      sk.tools.forEach(tool => {
        if (!tool.name) issues.push({ type: 'error', message: 'Tool missing name', entityId: tool.detail_id });
      });
    });
  });

  blueprint.requirements.workflows.forEach(wf => {
    if (wf.steps.length === 0) issues.push({ type: 'error', message: `Workflow "${wf.name}" has no Steps.`, entityId: wf.capability_id });
    wf.steps.forEach(step => {
      if (!step.name) issues.push({ type: 'error', message: 'Workflow Step missing name', entityId: step.function_id });
      if (step.actions.length === 0) issues.push({ type: 'warning', message: `Step "${step.name}" has no actions.`, entityId: step.function_id });
      step.actions.forEach(act => {
        if (!act.name) issues.push({ type: 'error', message: 'Action missing name', entityId: act.detail_id });
      });
    });
  });

  blueprint.requirements.integrations.forEach(intg => {
    if (intg.systems.length === 0) issues.push({ type: 'error', message: `Integration "${intg.name}" defines no target Systems.`, entityId: intg.capability_id });
    intg.systems.forEach(sys => {
      if (!sys.name) issues.push({ type: 'error', message: 'System missing name', entityId: sys.function_id });
      if (!sys.auth?.type) issues.push({ type: 'warning', message: `System "${sys.name}" is missing authentication config.`, entityId: sys.function_id });
      if (sys.specs.length === 0) issues.push({ type: 'warning', message: `System "${sys.name}" maps no specs.`, entityId: sys.function_id });
      sys.specs.forEach(ep => {
        if (!ep.name) issues.push({ type: 'error', message: 'Spec missing name', entityId: ep.detail_id });
        if (!ep.action) issues.push({ type: 'warning', message: `Spec "${ep.name || ep.detail_id}" missing HTTP method.`, entityId: ep.detail_id });
        if (!ep.expected_response) issues.push({ type: 'warning', message: `Spec "${ep.name}" lacks expected response code.`, entityId: ep.detail_id });
      });
    });
  });

  blueprint.requirements.foundations.forEach(fnd => {
    if (fnd.subsystems.length === 0) issues.push({ type: 'error', message: `Foundation "${fnd.name}" has no subsystems.`, entityId: fnd.capability_id });
    fnd.subsystems.forEach(sub => {
      if (!sub.name) issues.push({ type: 'error', message: 'Subsystem missing name', entityId: sub.function_id });
      if (sub.configurations.length === 0) issues.push({ type: 'warning', message: `Subsystem "${sub.name}" has no configuration steps.`, entityId: sub.function_id });
      sub.configurations.forEach(cs => {
        if (!cs.name) issues.push({ type: 'error', message: 'Config Step missing name', entityId: cs.detail_id });
        if (Object.keys(cs.settings || {}).length === 0) issues.push({ type: 'warning', message: `Config step "${cs.name}" maps no settings/env vars.`, entityId: cs.detail_id });
      });
    });
  });

  // 10. Metadata completeness
  if (!blueprint.metadata.blueprint_owner) {
    issues.push({ type: 'warning', message: 'Metadata: No blueprint owner specified.' });
  }

  return issues;
}
