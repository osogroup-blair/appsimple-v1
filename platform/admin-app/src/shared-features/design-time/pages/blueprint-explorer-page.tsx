import { useEffect, useState } from 'react';
import { useBlueprintStore } from '../store/blueprint-store';
import { Navigate, Link } from 'react-router-dom';
import { Button, Badge } from '@appsimple/ui';
import { BlueprintTree, type TreeNodeAddress } from '../components/blueprint-tree';
import { ContextPanel } from '../components/context-panel';
import { BreadcrumbNav } from '../components/breadcrumb-nav';
import { Save, AlertCircle, ArrowLeft, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '@appsimple/ui';
import { validateBlueprint } from '../utils/blueprint-validator';
import type { ValidationIssue } from '../utils/blueprint-validator';
import { generateId } from '../utils/id-generator';
import { ID_PREFIXES } from '../types/blueprint-v3';

// Editors
import { DirectoryDashboard } from '../components/editors/directory-dashboard';
import { ValueStreamEditor } from '../components/editors/value-stream-editor';
import { BusinessObjectEditor } from '../components/editors/business-object-editor';
import { StateModelEditor } from '../components/editors/state-model-editor';
import { PhaseEditor } from '../components/editors/phase-editor';
import { ProblemSolutionEditor } from '../components/editors/problem-solution-editor';
import { UserGroupEditor } from '../components/editors/user-group-editor';
import { MetadataEditor } from '../components/editors/metadata-editor';
import { FlowItemEditor } from '../components/editors/flow-item-editor';
import { DemoEditor } from '../components/editors/demo-editor';
import { ExperienceEditor } from '../components/editors/experience-editor';
import { UseCaseEditor } from '../components/editors/use-case-editor';
import { UserStoryEditor } from '../components/editors/user-story-editor';
import { AgentCapabilityEditor } from '../components/editors/agent-capability-editor';
import { AgentSkillEditor } from '../components/editors/agent-skill-editor';
import { AgentToolEditor } from '../components/editors/agent-tool-editor';
import { WorkflowCapabilityEditor } from '../components/editors/workflow-capability-editor';
import { WorkflowStepEditor } from '../components/editors/workflow-step-editor';
import { WorkflowActionEditor } from '../components/editors/workflow-action-editor';
import { IntegrationCapabilityEditor } from '../components/editors/integration-capability-editor';
import { IntegrationSystemEditor } from '../components/editors/integration-system-editor';
import { IntegrationSpecEditor } from '../components/editors/integration-spec-editor';
import { FoundationCapabilityEditor } from '../components/editors/foundation-capability-editor';
import { FoundationSubsystemEditor } from '../components/editors/foundation-subsystem-editor';
import { FoundationConfigStepEditor } from '../components/editors/foundation-config-step-editor';
import { GenericCapabilityEditor } from '../components/editors/generic-capability-editor';

export function BlueprintExplorerPage() {
  const blueprint = useBlueprintStore(state => state.blueprint);
  const [activeNode, setActiveNode] = useState<TreeNodeAddress>({ type: 'root', id: null });
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [treeCollapsed, setTreeCollapsed] = useState(false);

  useEffect(() => {
    if (blueprint) {
      setIssues(validateBlueprint(blueprint));
    }
  }, [blueprint]);

  if (!blueprint) {
    return <Navigate to="/admin/design-time" replace />;
  }

  const handleNodeSelect = (node: TreeNodeAddress) => {
    // Handle creation actions
    if (node.type.startsWith('create_')) {
      handleCreateAction(node);
      return;
    }
    setActiveNode(node);
  };

  const handleCreateAction = (node: TreeNodeAddress) => {
    const store = useBlueprintStore.getState();
    switch (node.type) {
      case 'create_user_group': {
        const id = store.addUserGroup();
        setActiveNode({ type: 'user_group', id });
        break;
      }
      case 'create_value_stream': {
        const id = store.addValueStream();
        setActiveNode({ type: 'value_stream', id });
        break;
      }
      case 'create_business_object': {
        const id = store.addBusinessObject();
        setActiveNode({ type: 'business_object', id });
        break;
      }
      case 'create_flow_item': {
        const id = store.addFlowItem();
        setActiveNode({ type: 'flow_item', id });
        break;
      }
      case 'create_state_model': {
        const id = store.addStateModel();
        setActiveNode({ type: 'state_model', id });
        break;
      }
      case 'create_phase': {
        const id = store.addPhase();
        setActiveNode({ type: 'phase', id });
        break;
      }
      case 'create_demo': {
        const id = store.addDemo();
        setActiveNode({ type: 'demo', id });
        break;
      }
      case 'create_experience': {
        const id = store.addExperience();
        setActiveNode({ type: 'experience', id });
        break;
      }
      case 'create_agent': {
        const id = store.addAgentCapability();
        setActiveNode({ type: 'agent_capability', id });
        break;
      }
      case 'create_workflow': {
        const id = store.addWorkflowCapability();
        setActiveNode({ type: 'workflow_capability', id });
        break;
      }
      case 'create_integration': {
        const id = store.addIntegrationCapability();
        setActiveNode({ type: 'integration_capability', id });
        break;
      }
      case 'create_foundation': {
        const id = store.addFoundationCapability();
        setActiveNode({ type: 'foundation_capability', id });
        break;
      }
      case 'create_use_case': {
        if (!node.id) break;
        const id = generateId(ID_PREFIXES.FUNCTION);
        const newUc = { function_id: id, type: 'Use Case', name: 'New Use Case', complexity: 'Medium', effort: '', phase_ref_id: [], description: '', user_stories: [], test_cases: [] };
        store.addNestedChild('experiences', node.id, { funcKey: 'use_cases' }, newUc);
        setActiveNode({ type: 'use_case', id, breadcrumb: node.breadcrumb });
        break;
      }
      case 'create_user_story': {
        if (!node.id) break;
        const exp = store.blueprint?.requirements.experiences.find((e: any) => e.use_cases?.some((u: any) => u.function_id === node.id));
        if (!exp) break;
        const id = generateId(ID_PREFIXES.DETAIL);
        const newStory = { detail_id: id, phase_ref_id: '', type: 'User Story', name: 'New User Story', complexity: 'Medium', effort: '', owner: '', acceptance_criteria: [], user_group_refs: [], persona: '', narrative: '' };
        store.addNestedChild('experiences', exp.capability_id, { funcKey: 'use_cases', funcId: node.id, detKey: 'user_stories' }, newStory);
        setActiveNode({ type: 'user_story', id, breadcrumb: node.breadcrumb });
        break;
      }
      case 'create_skill': {
        if (!node.id) break;
        const id = generateId(ID_PREFIXES.FUNCTION);
        const newSkill = { function_id: id, type: 'Agent Skill', name: 'New Skill', complexity: 'Medium', effort: '', phase_ref_id: [], description: '', tools: [] };
        store.addNestedChild('agents', node.id, { funcKey: 'skills' }, newSkill);
        setActiveNode({ type: 'agent_skill', id, breadcrumb: node.breadcrumb });
        break;
      }
      case 'create_tool': {
        if (!node.id) break;
        const agt = store.blueprint?.requirements.agents.find((a: any) => a.skills?.some((s: any) => s.function_id === node.id));
        if (!agt) break;
        const id = generateId(ID_PREFIXES.DETAIL);
        const newTool = { detail_id: id, phase_ref_id: '', type: 'Tool', name: 'New Tool', complexity: 'Medium', effort: '', owner: '', acceptance_criteria: [], description: '', integration_ref: '', endpoint_ref: '' };
        store.addNestedChild('agents', agt.capability_id, { funcKey: 'skills', funcId: node.id, detKey: 'tools' }, newTool);
        setActiveNode({ type: 'agent_tool', id, breadcrumb: node.breadcrumb });
        break;
      }
      case 'create_step': {
        if (!node.id) break;
        const id = generateId(ID_PREFIXES.FUNCTION);
        const newStep = { function_id: id, type: 'Workflow Step', name: 'New Step', complexity: 'Medium', effort: '', phase_ref_id: [], description: '', step_type: 'Action', step_order: 1, actions: [] };
        store.addNestedChild('workflows', node.id, { funcKey: 'steps' }, newStep);
        setActiveNode({ type: 'workflow_step', id, breadcrumb: node.breadcrumb });
        break;
      }
      case 'create_action': {
        if (!node.id) break;
        const wf = store.blueprint?.requirements.workflows.find((w: any) => w.steps?.some((s: any) => s.function_id === node.id));
        if (!wf) break;
        const id = generateId(ID_PREFIXES.DETAIL);
        const newAction = { detail_id: id, phase_ref_id: '', type: 'Workflow Action', name: 'New Action', complexity: 'Medium', effort: '', owner: '', acceptance_criteria: [], description: '', tool_ref: '', mapping: {} };
        store.addNestedChild('workflows', wf.capability_id, { funcKey: 'steps', funcId: node.id, detKey: 'actions' }, newAction);
        setActiveNode({ type: 'workflow_action', id, breadcrumb: node.breadcrumb });
        break;
      }
      case 'create_system': {
        if (!node.id) break;
        const id = generateId(ID_PREFIXES.FUNCTION);
        const newSystem = { function_id: id, type: 'System', name: 'New System', complexity: 'Medium', effort: '', phase_ref_id: [], description: '', business_object_refs: [], auth: { base_url: '', key: '', type: 'Bearer' } };
        store.addNestedChild('integrations', node.id, { funcKey: 'systems' }, newSystem);
        setActiveNode({ type: 'integration_system', id, breadcrumb: node.breadcrumb });
        break;
      }
      case 'create_spec': {
        if (!node.id) break;
        const intgCapId = store.blueprint?.requirements.integrations.find((i: any) => i.systems?.some((s: any) => s.function_id === node.id))?.capability_id;
        if (!intgCapId) break;
        const id = generateId(ID_PREFIXES.DETAIL);
        const newSpec = { detail_id: id, phase_ref_id: '', type: 'Spec', name: 'New Specification', complexity: 'Medium', effort: '', owner: '', field_mappings: {}, expected_response: '200 OK', error_handling: '', action: 'GET', url: '/api/resource', input_flow_item_refs: [], output_flow_item_refs: [], acceptance_criteria: [] };
        store.addNestedChild('integrations', intgCapId, { funcKey: 'systems', funcId: node.id, detKey: 'specs' }, newSpec);
        setActiveNode({ type: 'integration_spec', id, breadcrumb: node.breadcrumb });
        break;
      }
      case 'create_subsystem': {
        if (!node.id) break;
        const id = generateId(ID_PREFIXES.FUNCTION);
        const newSub = { function_id: id, type: 'Subsystem', name: 'New Subsystem', complexity: 'Medium', effort: '', phase_ref_id: [], description: '', assets: [], configuration_steps: [] };
        store.addNestedChild('foundations', node.id, { funcKey: 'subsystems' }, newSub);
        setActiveNode({ type: 'foundation_subsystem', id, breadcrumb: node.breadcrumb });
        break;
      }
      case 'create_config_step': {
        if (!node.id) break;
        const fnd = store.blueprint?.requirements.foundations.find((f: any) => f.subsystems?.some((s: any) => s.function_id === node.id));
        if (!fnd) break;
        const id = generateId(ID_PREFIXES.DETAIL);
        const newConf = { detail_id: id, phase_ref_id: '', type: 'Configuration', name: 'New Config Step', complexity: 'Medium', effort: '', owner: '', acceptance_criteria: [], description: '', step_name: 'Setup', system: 'AWS', settings: {} };
        store.addNestedChild('foundations', fnd.capability_id, { funcKey: 'subsystems', funcId: node.id, detKey: 'configuration_steps' }, newConf);
        setActiveNode({ type: 'foundation_config_step', id, breadcrumb: node.breadcrumb });
        break;
      }
    }
  };

  return (
    <div className="h-[calc(100vh-theme(spacing.16))] -mx-6 -mt-3 flex flex-col border-t bg-background" data-testid="page-blueprint-explorer">
      {/* Top Toolbar */}
      <div className="h-12 border-b flex items-center justify-between px-4 bg-muted/20 shrink-0">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground mr-2" asChild>
            <Link to="/admin/design-time"><ArrowLeft className="w-4 h-4" /></Link>
          </Button>
          <div className="font-mono text-sm font-semibold tracking-tight text-indigo-500">
            {blueprint.solution_name} <span className="text-muted-foreground font-normal ml-1">v{blueprint.metadata.version}</span>
          </div>
          <Badge variant="outline" className="h-5 text-[10px] tracking-widest font-mono bg-indigo-500/10 text-indigo-600 border-indigo-500/20">
             SYNCED (LOCAL)
          </Badge>
        </div>
        <div className="flex items-center gap-3">
          {issues.length > 0 && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 bg-amber-500/10 px-2 py-1 rounded-md border border-amber-500/20">
              <AlertCircle className="w-3.5 h-3.5" />
              {issues.length} Warnings
            </div>
          )}
          <Button size="sm" className="h-8 font-semibold bg-indigo-600 hover:bg-indigo-700 shadow-sm gap-2">
            <Save className="w-3.5 h-3.5" /> Commit State
          </Button>
        </div>
      </div>

      {/* Main Multi-Pane Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT: Tree Nav */}
        <div className={cn("shrink-0 bg-card flex flex-col h-full border-r border-border transition-all duration-300", treeCollapsed ? "w-12" : "w-[360px]")}>
          <div className={cn("h-10 border-b flex items-center shrink-0 bg-muted/10", treeCollapsed ? "justify-center px-0" : "px-4 justify-between")}>
            {!treeCollapsed && <span className="text-xs font-bold tracking-widest uppercase text-muted-foreground whitespace-nowrap overflow-hidden">Logical Structure</span>}
            <Button variant="ghost" size="icon" className={cn("h-6 w-6 text-muted-foreground hover:text-foreground", treeCollapsed ? "" : "ml-auto")} onClick={() => setTreeCollapsed(!treeCollapsed)}>
              {treeCollapsed ? <PanelLeftOpen className="w-3.5 h-3.5" /> : <PanelLeftClose className="w-3.5 h-3.5" />}
            </Button>
          </div>
          <div className={cn("flex-1 overflow-y-auto custom-scrollbar p-2 transition-opacity duration-300 overflow-x-hidden", treeCollapsed ? "opacity-0 invisible hidden" : "opacity-100 visible")}>
            <BlueprintTree onSelect={handleNodeSelect} activeNode={activeNode} />
          </div>
        </div>

        {/* CENTER: Active Editor */}
        <div className="flex-1 min-w-0 bg-background flex flex-col h-full overflow-hidden">
            <div className="border-b flex flex-col shrink-0 bg-muted/10">
              <div className="h-10 flex items-center px-4 gap-4">
                <span className="text-xs font-bold tracking-widest uppercase text-muted-foreground flex items-center gap-3">
                  Authoring Canvas
                </span>
                {activeNode.type !== 'root' && (
                  <div className="h-4 w-px bg-border"></div>
                )}
                {activeNode.type !== 'root' && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-6 px-2 text-[10px] text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      if (activeNode.breadcrumb && activeNode.breadcrumb.length > 1) {
                        setActiveNode(activeNode.breadcrumb[activeNode.breadcrumb.length - 2]);
                      } else {
                        setActiveNode({ type: 'root', id: null });
                      }
                    }}
                  >
                    <ArrowLeft className="w-3 h-3 mr-1" /> Back
                  </Button>
                )}
              </div>
              {activeNode.breadcrumb && activeNode.breadcrumb.length > 0 && (
                <div className="px-4 pb-2.5 pt-0.5">
                  <BreadcrumbNav activeNode={activeNode} onNavigate={setActiveNode} />
                </div>
              )}
            </div>
            <div className="flex-1 overflow-y-auto overflow-x-hidden p-6 relative custom-scrollbar">
              <ActiveEditorRenderer node={activeNode} onNavigate={handleNodeSelect} />
          </div>
        </div>

        {/* RIGHT: Context / Validation */}
        <div className="w-[350px] shrink-0 bg-card flex flex-col h-full border-l border-border">
          <ContextPanel activeNode={activeNode} issues={issues} />
        </div>
      </div>
    </div>
  );
}

// Router for injecting the correct Editor based on the selected tree node
function ActiveEditorRenderer({ node, onNavigate }: { node: TreeNodeAddress, onNavigate: (n: TreeNodeAddress) => void }) {
  if (!node.type || node.type === 'empty') {
    return <div className="p-8 text-center text-muted-foreground pt-24 font-mono">Select a node from the tree to begin structural authoring.</div>;
  }

  // High-level "category" folders → Directory Dashboard
  if (node.type.startsWith('category_')) {
    return <DirectoryDashboard type={node.type} onNavigate={onNavigate} />;
  }

  // Top-level section editors
  if (node.type === 'root') return <DirectoryDashboard type="root" onNavigate={onNavigate} />;
  if (node.type === 'problem_solution') return <ProblemSolutionEditor />;
  if (node.type === 'metadata') return <MetadataEditor />;

  // Entity editors
  if (node.id) {
    switch (node.type) {
      case 'user_group': return <UserGroupEditor id={node.id} />;
      case 'value_stream': return <ValueStreamEditor id={node.id} />;
      case 'business_object': return <BusinessObjectEditor id={node.id} />;
      case 'flow_item': return <FlowItemEditor id={node.id} />;
      case 'state_model': return <StateModelEditor id={node.id} />;
      case 'phase': return <PhaseEditor id={node.id} />;
      case 'demo': return <DemoEditor id={node.id} />;

      // Experiences domain
      case 'experience': return <ExperienceEditor id={node.id} node={node} onNavigate={onNavigate} />;
      case 'use_case': return <UseCaseEditor id={node.id} node={node} onNavigate={onNavigate} />;
      case 'user_story': return <UserStoryEditor id={node.id} />;

      // Agents domain
      case 'agent_capability': return <AgentCapabilityEditor id={node.id} node={node} onNavigate={onNavigate} />;
      case 'agent_skill': return <AgentSkillEditor id={node.id} node={node} onNavigate={onNavigate} />;
      case 'agent_tool': return <AgentToolEditor id={node.id} />;

      // Workflows domain
      case 'workflow_capability': return <WorkflowCapabilityEditor id={node.id} node={node} onNavigate={onNavigate} />;
      case 'workflow_step': return <WorkflowStepEditor id={node.id} node={node} onNavigate={onNavigate} />;
      case 'workflow_action': return <WorkflowActionEditor id={node.id} />;

      // Integrations domain
      case 'integration_capability': return <IntegrationCapabilityEditor id={node.id} node={node} onNavigate={onNavigate} />;
      case 'integration_system': return <IntegrationSystemEditor id={node.id} node={node} onNavigate={onNavigate} />;
      case 'integration_spec': return <IntegrationSpecEditor id={node.id} node={node} />;

      // Foundations domain
      case 'foundation_capability': return <FoundationCapabilityEditor id={node.id} node={node} onNavigate={onNavigate} />;
      case 'foundation_subsystem': return <FoundationSubsystemEditor id={node.id} node={node} onNavigate={onNavigate} />;
      case 'foundation_config_step': return <FoundationConfigStepEditor id={node.id} />;

      // Generic fallback for deeper nodes that need dedicated editors later
      default:
        return <GenericCapabilityEditor type={node.type} id={node.id} />;
    }
  }

  return (
    <div className="space-y-4 max-w-2xl mx-auto mt-6">
      <Badge className="bg-indigo-500">{node.type}</Badge>
      <h2 className="text-2xl font-bold font-mono tracking-tight">Viewing {node.type}</h2>
      <div className="p-6 border rounded-lg bg-card shadow-sm mt-8 border-dashed border-muted-foreground/30 flex items-center justify-center flex-col gap-4">
         <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Editor Module Pending</span>
         <p className="text-sm text-center">The dedicated editor for this node type will be implemented in a subsequent phase.</p>
      </div>
    </div>
  );
}
