import { ChevronRight, ChevronDown, Layers, GitBranch, Box, ClipboardCheck, Database, Cpu, Workflow, Bot, FileText, Activity, Users, Wrench, Globe, Settings, Presentation, Target, Zap, Terminal, Plug, Shield, CircleDot, Network } from 'lucide-react';
import { useBlueprintStore } from '../store/blueprint-store';
import React, { useState, useEffect, useContext, type ReactNode } from 'react';
import { cn } from '@appsimple/ui';
import type { BlueprintV3 } from '../types/blueprint-v3';

// ─── Types ───────────────────────────────────────────────────

export interface TreeNodeAddress {
  type: string;
  id: string | null;
  /** Breadcrumb path: Array of { label, type, id } */
  breadcrumb?: Array<{ label: string; type: string; id: string | null }>;
}

const TreeContext = React.createContext<{ activeNode?: TreeNodeAddress }>({});

interface BlueprintTreeProps {
  onSelect: (node: TreeNodeAddress) => void;
  activeNode: TreeNodeAddress;
}

// ─── Main Tree ───────────────────────────────────────────────

export function BlueprintTree({ onSelect, activeNode }: BlueprintTreeProps) {
  const blueprint = useBlueprintStore(state => state.blueprint);

  if (!blueprint) return null;

  const bc = (label: string, type: string, id: string | null = null) => ({ label, type, id });

  return (
    <TreeContext.Provider value={{ activeNode }}>
      <div className="space-y-0.5 text-sm font-medium" data-testid="blueprint-tree">
        <TreeItem
          label="Blueprint Root"
          icon={Layers}
          isActive={activeNode.type === 'root'}
          onClick={() => onSelect({ type: 'root', id: null })}
          expandedByDefault
        >
          {/* Problem & Solution Analysis */}
          <TreeLeaf
            label="Problem & Solution Analysis"
            icon={Target}
            isActive={activeNode.type === 'problem_solution'}
            onClick={() => onSelect({ type: 'problem_solution', id: null, breadcrumb: [bc('Blueprint Root', 'root')] })}
          />

          {/* User Groups */}
          <TreeFolder
            label="User Groups"
            icon={Users}
            isActive={activeNode.type === 'category_user_groups'}
            onClick={() => onSelect({ type: 'category_user_groups', id: null, breadcrumb: [bc('Blueprint Root', 'root')] })}
            count={blueprint.user_groups.length}
            id="category_user_groups"
          >
            {blueprint.user_groups.map(ug => (
              <TreeLeaf key={ug.user_group_id} label={ug.name} isActive={activeNode.id === ug.user_group_id} onClick={() => onSelect({ type: 'user_group', id: ug.user_group_id, breadcrumb: [bc('Blueprint Root', 'root'), bc('User Groups', 'category_user_groups')] })} />
            ))}
            <TreeAction label="Add User Group..." onSelect={onSelect} type="create_user_group" />
          </TreeFolder>

          {/* Value Streams */}
          <TreeFolder
            label="Value Streams"
            icon={GitBranch}
            isActive={activeNode.type === 'category_value_streams'}
            onClick={() => onSelect({ type: 'category_value_streams', id: null, breadcrumb: [bc('Blueprint Root', 'root')] })}
            count={blueprint.value_streams.length}
            id="category_value_streams"
          >
            {blueprint.value_streams.map(vs => (
              <TreeLeaf key={vs.value_stream_id} label={vs.name} isActive={activeNode.id === vs.value_stream_id} onClick={() => onSelect({ type: 'value_stream', id: vs.value_stream_id, breadcrumb: [bc('Blueprint Root', 'root'), bc('Value Streams', 'category_value_streams')] })} />
            ))}
            <TreeAction label="Add Value Stream..." onSelect={onSelect} type="create_value_stream" />
          </TreeFolder>

          {/* Business Objects */}
          <TreeFolder
            label="Business Objects"
            icon={Box}
            isActive={activeNode.type === 'category_business_objects'}
            onClick={() => onSelect({ type: 'category_business_objects', id: null, breadcrumb: [bc('Blueprint Root', 'root')] })}
            count={blueprint.business_objects.length}
            id="category_business_objects"
          >
            {blueprint.business_objects.map(bo => (
              <TreeLeaf key={bo.object_id} label={bo.name} isActive={activeNode.id === bo.object_id} onClick={() => onSelect({ type: 'business_object', id: bo.object_id, breadcrumb: [bc('Blueprint Root', 'root'), bc('Business Objects', 'category_business_objects')] })} />
            ))}
            <TreeAction label="Define Object..." onSelect={onSelect} type="create_business_object" />
          </TreeFolder>

          {/* Flow Items */}
          <TreeFolder
            label="Flow Items"
            icon={Activity}
            isActive={activeNode.type === 'category_flow_items'}
            onClick={() => onSelect({ type: 'category_flow_items', id: null, breadcrumb: [bc('Blueprint Root', 'root')] })}
            count={blueprint.flow_items.length}
            id="category_flow_items"
          >
            {blueprint.flow_items.map(fi => (
              <TreeLeaf key={fi.flow_item_id} label={fi.name} isActive={activeNode.id === fi.flow_item_id} onClick={() => onSelect({ type: 'flow_item', id: fi.flow_item_id, breadcrumb: [bc('Blueprint Root', 'root'), bc('Flow Items', 'category_flow_items')] })} />
            ))}
            <TreeAction label="Add Flow Item..." onSelect={onSelect} type="create_flow_item" />
          </TreeFolder>

          {/* State Models */}
          <TreeFolder
            label="State Models"
            icon={Database}
            isActive={activeNode.type === 'category_state_models'}
            onClick={() => onSelect({ type: 'category_state_models', id: null, breadcrumb: [bc('Blueprint Root', 'root')] })}
            count={blueprint.state_models.length}
            id="category_state_models"
          >
            {blueprint.state_models.map(sm => (
              <TreeLeaf key={sm.state_model_id} label={sm.name} isActive={activeNode.id === sm.state_model_id} onClick={() => onSelect({ type: 'state_model', id: sm.state_model_id, breadcrumb: [bc('Blueprint Root', 'root'), bc('State Models', 'category_state_models')] })} />
            ))}
            <TreeAction label="Add State Model..." onSelect={onSelect} type="create_state_model" />
          </TreeFolder>

          {/* Requirements */}
          <TreeFolder
            label="Requirements"
            icon={ClipboardCheck}
            isActive={activeNode.type === 'category_requirements'}
            onClick={() => onSelect({ type: 'category_requirements', id: null, breadcrumb: [bc('Blueprint Root', 'root')] })}
            id="category_requirements"
          >
            <ExperiencesTree blueprint={blueprint} onSelect={onSelect} activeNode={activeNode} />
            <AgentsTree blueprint={blueprint} onSelect={onSelect} activeNode={activeNode} />
            <WorkflowsTree blueprint={blueprint} onSelect={onSelect} activeNode={activeNode} />
            <IntegrationsTree blueprint={blueprint} onSelect={onSelect} activeNode={activeNode} />
            <FoundationsTree blueprint={blueprint} onSelect={onSelect} activeNode={activeNode} />
          </TreeFolder>

          {/* Phases */}
          <TreeFolder
            label="Phases"
            icon={Cpu}
            isActive={activeNode.type === 'category_phases'}
            onClick={() => onSelect({ type: 'category_phases', id: null, breadcrumb: [bc('Blueprint Root', 'root')] })}
            count={blueprint.phases.length}
            id="category_phases"
          >
            {blueprint.phases.map(ph => (
              <TreeLeaf key={ph.phase_id} label={ph.name} isActive={activeNode.id === ph.phase_id} onClick={() => onSelect({ type: 'phase', id: ph.phase_id, breadcrumb: [bc('Blueprint Root', 'root'), bc('Phases', 'category_phases')] })} />
            ))}
            <TreeAction label="Add Phase..." onSelect={onSelect} type="create_phase" />
          </TreeFolder>

          {/* Demos */}
          <TreeFolder
            label="Demos"
            icon={Presentation}
            isActive={activeNode.type === 'category_demos'}
            onClick={() => onSelect({ type: 'category_demos', id: null, breadcrumb: [bc('Blueprint Root', 'root')] })}
            count={blueprint.demos.length}
            id="category_demos"
          >
            {blueprint.demos.map(demo => (
              <TreeLeaf key={demo.demo_id} label={demo.name} isActive={activeNode.id === demo.demo_id} onClick={() => onSelect({ type: 'demo', id: demo.demo_id, breadcrumb: [bc('Blueprint Root', 'root'), bc('Demos', 'category_demos')] })} />
            ))}
            <TreeAction label="Add Demo..." onSelect={onSelect} type="create_demo" />
          </TreeFolder>

          {/* Metadata */}
          <TreeLeaf
            label="Metadata & Settings"
            icon={Settings}
            isActive={activeNode.type === 'metadata'}
            onClick={() => onSelect({ type: 'metadata', id: null, breadcrumb: [bc('Blueprint Root', 'root')] })}
          />
        </TreeItem>
      </div>
    </TreeContext.Provider>
  );
}

// ─── Domain-Specific Requirement Sub-Trees ───────────────────

function ExperiencesTree({ blueprint, onSelect, activeNode }: { blueprint: BlueprintV3; onSelect: (n: TreeNodeAddress) => void; activeNode: TreeNodeAddress }) {
  const baseCrumbs = [{ label: 'Blueprint Root', type: 'root', id: null }, { label: 'Requirements', type: 'category_requirements', id: 'category_requirements' }, { label: 'Experiences', type: 'category_experiences', id: 'category_experiences' }];

  return (
    <TreeFolder label="Experiences" icon={Globe} nested isActive={activeNode.type === 'category_experiences'} onClick={() => onSelect({ type: 'category_experiences', id: null, breadcrumb: baseCrumbs.slice(0, 2) })} count={blueprint.requirements.experiences.length} id="category_experiences">
      {blueprint.requirements.experiences.map(exp => (
        <TreeFolder key={exp.capability_id} label={exp.name} icon={CircleDot} nested isActive={activeNode.id === exp.capability_id} onClick={() => onSelect({ type: 'experience', id: exp.capability_id, breadcrumb: baseCrumbs })} count={exp.use_cases.length} id={exp.capability_id}>
          {exp.use_cases.map(uc => (
            <TreeFolder key={uc.function_id} label={uc.name} icon={FileText} nested isActive={activeNode.id === uc.function_id} onClick={() => onSelect({ type: 'use_case', id: uc.function_id, breadcrumb: [...baseCrumbs, { label: exp.name, type: 'experience', id: exp.capability_id }] })} count={(uc.user_stories?.length || 0) + (uc.pages?.length || 0)} id={uc.function_id}>
              {uc.pages?.map(pg => (
                <TreeLeaf key={pg.page_id} label={`📄 ${pg.name}`} nested isActive={activeNode.id === pg.page_id} onClick={() => onSelect({ type: 'page', id: pg.page_id, breadcrumb: [...baseCrumbs, { label: exp.name, type: 'experience', id: exp.capability_id }, { label: uc.name, type: 'use_case', id: uc.function_id }] })} />
              ))}
              {uc.user_stories?.map(us => (
                <TreeLeaf key={us.detail_id} label={us.name} nested isActive={activeNode.id === us.detail_id} onClick={() => onSelect({ type: 'user_story', id: us.detail_id, breadcrumb: [...baseCrumbs, { label: exp.name, type: 'experience', id: exp.capability_id }, { label: uc.name, type: 'use_case', id: uc.function_id }] })} />
              ))}
              {uc.test_cases?.map(tc => (
                <TreeLeaf key={tc.test_case_id} label={`🧪 ${tc.test_case.substring(0, 40)}...`} nested isActive={activeNode.id === tc.test_case_id} onClick={() => onSelect({ type: 'test_case', id: tc.test_case_id, breadcrumb: [...baseCrumbs, { label: exp.name, type: 'experience', id: exp.capability_id }, { label: uc.name, type: 'use_case', id: uc.function_id }] })} />
              ))}
            </TreeFolder>
          ))}
          <TreeAction label="Add Use Case..." onSelect={onSelect} type="create_use_case" parentId={exp.capability_id} />
        </TreeFolder>
      ))}
      <TreeAction label="Add Experience..." onSelect={onSelect} type="create_experience" />
    </TreeFolder>
  );
}

function AgentsTree({ blueprint, onSelect, activeNode }: { blueprint: BlueprintV3; onSelect: (n: TreeNodeAddress) => void; activeNode: TreeNodeAddress }) {
  const baseCrumbs = [{ label: 'Blueprint Root', type: 'root', id: null }, { label: 'Requirements', type: 'category_requirements', id: 'category_requirements' }, { label: 'Agents', type: 'category_agents', id: 'category_agents' }];
  return (
    <TreeFolder label="AI Agents" icon={Bot} nested isActive={activeNode.type === 'category_agents'} onClick={() => onSelect({ type: 'category_agents', id: null, breadcrumb: baseCrumbs.slice(0, 2) })} count={blueprint.requirements.agents.length} id="category_agents">
      {blueprint.requirements.agents.map(agt => (
        <TreeFolder key={agt.capability_id} label={agt.name} icon={CircleDot} nested isActive={activeNode.id === agt.capability_id} onClick={() => onSelect({ type: 'agent_capability', id: agt.capability_id, breadcrumb: baseCrumbs })} count={agt.skills.length} id={agt.capability_id}>
          {agt.skills.map(skill => (
            <TreeFolder key={skill.function_id} label={skill.name} icon={Wrench} nested isActive={activeNode.id === skill.function_id} onClick={() => onSelect({ type: 'agent_skill', id: skill.function_id, breadcrumb: [...baseCrumbs, { label: agt.name, type: 'agent_capability', id: agt.capability_id }] })} count={skill.tools.length} id={skill.function_id}>
              {skill.tools.map(tool => (
                <TreeLeaf key={tool.detail_id} label={tool.name} nested isActive={activeNode.id === tool.detail_id} onClick={() => onSelect({ type: 'agent_tool', id: tool.detail_id, breadcrumb: [...baseCrumbs, { label: agt.name, type: 'agent_capability', id: agt.capability_id }, { label: skill.name, type: 'agent_skill', id: skill.function_id }] })} />
              ))}
            </TreeFolder>
          ))}
          <TreeAction label="Add Skill..." onSelect={onSelect} type="create_skill" parentId={agt.capability_id} />
        </TreeFolder>
      ))}
      <TreeAction label="Add Agent..." onSelect={onSelect} type="create_agent" />
    </TreeFolder>
  );
}

function WorkflowsTree({ blueprint, onSelect, activeNode }: { blueprint: BlueprintV3; onSelect: (n: TreeNodeAddress) => void; activeNode: TreeNodeAddress }) {
  const baseCrumbs = [{ label: 'Blueprint Root', type: 'root', id: null }, { label: 'Requirements', type: 'category_requirements', id: 'category_requirements' }, { label: 'Workflows', type: 'category_workflows', id: 'category_workflows' }];
  return (
    <TreeFolder label="Workflows" icon={Workflow} nested isActive={activeNode.type === 'category_workflows'} onClick={() => onSelect({ type: 'category_workflows', id: null, breadcrumb: baseCrumbs.slice(0, 2) })} count={blueprint.requirements.workflows.length} id="category_workflows">
      {blueprint.requirements.workflows.map(wf => (
        <TreeFolder key={wf.capability_id} label={wf.name} icon={CircleDot} nested isActive={activeNode.id === wf.capability_id} onClick={() => onSelect({ type: 'workflow_capability', id: wf.capability_id, breadcrumb: baseCrumbs })} count={wf.steps.length} id={wf.capability_id}>
          {wf.steps.map(step => (
            <TreeFolder key={step.function_id} label={step.name} icon={Zap} nested isActive={activeNode.id === step.function_id} onClick={() => onSelect({ type: 'workflow_step', id: step.function_id, breadcrumb: [...baseCrumbs, { label: wf.name, type: 'workflow_capability', id: wf.capability_id }] })} count={step.actions.length} id={step.function_id}>
              {step.actions.map(action => (
                <TreeLeaf key={action.detail_id} label={action.name} nested isActive={activeNode.id === action.detail_id} onClick={() => onSelect({ type: 'workflow_action', id: action.detail_id, breadcrumb: [...baseCrumbs, { label: wf.name, type: 'workflow_capability', id: wf.capability_id }, { label: step.name, type: 'workflow_step', id: step.function_id }] })} />
              ))}
            </TreeFolder>
          ))}
          <TreeAction label="Add Step..." onSelect={onSelect} type="create_step" parentId={wf.capability_id} />
        </TreeFolder>
      ))}
      <TreeAction label="Add Workflow..." onSelect={onSelect} type="create_workflow" />
    </TreeFolder>
  );
}

function IntegrationsTree({ blueprint, onSelect, activeNode }: { blueprint: BlueprintV3; onSelect: (n: TreeNodeAddress) => void; activeNode: TreeNodeAddress }) {
  const baseCrumbs = [{ label: 'Blueprint Root', type: 'root', id: null }, { label: 'Requirements', type: 'category_requirements', id: 'category_requirements' }, { label: 'Integrations', type: 'category_integrations', id: 'category_integrations' }];
  return (
    <TreeFolder label="Integrations" icon={Plug} nested isActive={activeNode.type === 'category_integrations'} onClick={() => onSelect({ type: 'category_integrations', id: null, breadcrumb: baseCrumbs.slice(0, 2) })} count={blueprint.requirements.integrations.length} id="category_integrations">
      {blueprint.requirements.integrations.map(intg => (
        <TreeFolder key={intg.capability_id} label={intg.name} icon={CircleDot} nested isActive={activeNode.id === intg.capability_id} onClick={() => onSelect({ type: 'integration_capability', id: intg.capability_id, breadcrumb: baseCrumbs })} count={intg.systems.length} id={intg.capability_id}>
          {intg.systems.map(sys => (
            <TreeFolder key={sys.function_id} label={sys.name} icon={Terminal} nested isActive={activeNode.id === sys.function_id} onClick={() => onSelect({ type: 'integration_system', id: sys.function_id, breadcrumb: [...baseCrumbs, { label: intg.name, type: 'integration_capability', id: intg.capability_id }] })} count={sys.specs.length} id={sys.function_id}>
              {sys.specs.map(spec => (
                <TreeLeaf key={spec.detail_id || spec.name} label={spec.name} icon={Network} nested isActive={activeNode.id === (spec.detail_id || spec.name)} onClick={() => onSelect({ type: 'integration_spec', id: spec.detail_id || spec.name, breadcrumb: [...baseCrumbs, { label: intg.name, type: 'integration_capability', id: intg.capability_id }, { label: sys.name, type: 'integration_system', id: sys.function_id }] })} />
              ))}
              <TreeAction label="Add Spec..." onSelect={onSelect} type="create_spec" parentId={sys.function_id} />
            </TreeFolder>
          ))}
          <TreeAction label="Add System..." onSelect={onSelect} type="create_system" parentId={intg.capability_id} />
        </TreeFolder>
      ))}
      <TreeAction label="Add Integration..." onSelect={onSelect} type="create_integration" />
    </TreeFolder>
  );
}

function FoundationsTree({ blueprint, onSelect, activeNode }: { blueprint: BlueprintV3; onSelect: (n: TreeNodeAddress) => void; activeNode: TreeNodeAddress }) {
  const baseCrumbs = [{ label: 'Blueprint Root', type: 'root', id: null }, { label: 'Requirements', type: 'category_requirements', id: 'category_requirements' }, { label: 'Foundations', type: 'category_foundations', id: 'category_foundations' }];
  return (
    <TreeFolder label="Foundations" icon={Shield} nested isActive={activeNode.type === 'category_foundations'} onClick={() => onSelect({ type: 'category_foundations', id: null, breadcrumb: baseCrumbs.slice(0, 2) })} count={blueprint.requirements.foundations.length} id="category_foundations">
      {blueprint.requirements.foundations.map(fnd => (
        <TreeFolder key={fnd.capability_id} label={fnd.name} icon={CircleDot} nested isActive={activeNode.id === fnd.capability_id} onClick={() => onSelect({ type: 'foundation_capability', id: fnd.capability_id, breadcrumb: baseCrumbs })} count={fnd.subsystems.length} id={fnd.capability_id}>
          {fnd.subsystems.map(sub => (
            <TreeFolder key={sub.function_id} label={sub.name} icon={Box} nested isActive={activeNode.id === sub.function_id} onClick={() => onSelect({ type: 'foundation_subsystem', id: sub.function_id, breadcrumb: [...baseCrumbs, { label: fnd.name, type: 'foundation_capability', id: fnd.capability_id }] })} count={sub.configurations?.length || 0} id={sub.function_id}>
               {sub.configurations?.map(step => (
                 <TreeLeaf key={step.detail_id} label={step.name} nested isActive={activeNode.id === step.detail_id} onClick={() => onSelect({ type: 'foundation_config_step', id: step.detail_id, breadcrumb: [...baseCrumbs, { label: fnd.name, type: 'foundation_capability', id: fnd.capability_id }, { label: sub.name, type: 'foundation_subsystem', id: sub.function_id }] })} />
               ))}
               <TreeAction label="Add Config Step..." onSelect={onSelect} type="create_config_step" parentId={sub.function_id} />
            </TreeFolder>
          ))}
          <TreeAction label="Add Subsystem..." onSelect={onSelect} type="create_subsystem" parentId={fnd.capability_id} />
        </TreeFolder>
      ))}
      <TreeAction label="Add Foundation..." onSelect={onSelect} type="create_foundation" />
    </TreeFolder>
  );
}

// ─── Base Tree Primitives ────────────────────────────────────

function TreeItem({ label, icon: Icon, isActive, onClick, children, expandedByDefault = false }: any) {
  const [expanded, setExpanded] = useState(expandedByDefault);
  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-1.5 px-2 py-1.5 rounded-md cursor-pointer select-none transition-colors group",
          isActive ? "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400" : "hover:bg-accent text-foreground/80"
        )}
        onClick={() => { setExpanded(!expanded); onClick(); }}
      >
        <span className="w-4 h-4 flex items-center justify-center shrink-0">
          {children && (expanded ? <ChevronDown className="w-3.5 h-3.5 opacity-50" /> : <ChevronRight className="w-3.5 h-3.5 opacity-50" />)}
        </span>
        <Icon className={cn("w-4 h-4 shrink-0 opacity-70", isActive && "opacity-100 text-indigo-500")} />
        <span className="truncate">{label}</span>
      </div>
      {expanded && children && (
        <div className="ml-[14px] pl-1 border-l border-border/50 mt-0.5 space-y-0.5">{children}</div>
      )}
    </div>
  );
}

function TreeFolder({ label, icon: Icon, children, nested, isActive, onClick, count, id }: { label: string; icon?: any; children?: ReactNode; nested?: boolean; isActive?: boolean; onClick?: () => void; count?: number; id?: string | null }) {
  const [expanded, setExpanded] = useState(false);
  const { activeNode } = useContext(TreeContext);

  useEffect(() => {
    if (activeNode && id) {
      if (activeNode.id === id || activeNode.type === id || activeNode.breadcrumb?.some(b => b.id === id)) {
        setExpanded(true);
      }
    }
  }, [activeNode, id]);

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-1.5 px-2 py-1.5 rounded-md cursor-pointer select-none transition-colors group",
          nested ? "pl-4" : "",
          isActive ? "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 font-semibold" : "text-muted-foreground hover:text-foreground hover:bg-accent"
        )}
        onClick={() => { setExpanded(!expanded); if (onClick) onClick(); }}
      >
        <span className="w-4 h-4 flex items-center justify-center shrink-0">
          {expanded ? <ChevronDown className="w-3.5 h-3.5 opacity-50" /> : <ChevronRight className="w-3.5 h-3.5 opacity-50" />}
        </span>
        {Icon && <Icon className={cn("w-4 h-4 shrink-0 opacity-70", isActive && "text-indigo-500 opacity-100")} />}
        <span className="truncate">{label}</span>
        {count !== undefined && count > 0 && (
          <span className="ml-auto text-[10px] font-mono bg-muted/50 text-muted-foreground rounded-full px-1.5 py-0.5 leading-none shrink-0">{count}</span>
        )}
      </div>
      {expanded && children && (
        <div className={cn("ml-[14px] pl-1 border-l border-border/50 mt-0.5 space-y-0.5", nested ? "ml-[30px]" : "")}>{children}</div>
      )}
    </div>
  );
}

function TreeLeaf({ label, isActive, onClick, nested, icon: Icon }: { label: string; isActive?: boolean; onClick?: () => void; nested?: boolean; icon?: any }) {
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 px-2 py-1.5 rounded-md cursor-pointer select-none transition-colors",
        nested ? "pl-5" : "pl-6",
        isActive ? "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 font-semibold" : "hover:bg-accent text-foreground/70"
      )}
      onClick={onClick}
    >
      {Icon ? <Icon className={cn("w-3.5 h-3.5 shrink-0 ml-0.5", isActive ? "text-indigo-500" : "opacity-50")} /> : <div className={cn("w-1.5 h-1.5 rounded-full shrink-0 ml-1.5", isActive ? "bg-indigo-500" : "border border-muted-foreground/40")} />}
      <span className="truncate">{label}</span>
    </div>
  );
}

function TreeAction({ label, onSelect, type, parentId, nested }: { label: string; onSelect: (n: TreeNodeAddress) => void; type: string; parentId?: string | null; nested?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 px-2 py-1 rounded-md cursor-pointer select-none transition-colors pl-6 mb-1 text-xs italic opacity-70 hover:opacity-100 hover:text-indigo-500",
        nested ? "pl-5" : ""
      )}
      onClick={() => onSelect({ type, id: parentId || null })}
    >
      <span className="truncate ml-3">+ {label}</span>
    </div>
  );
}
