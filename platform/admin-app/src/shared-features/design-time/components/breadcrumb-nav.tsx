import { ChevronRight, Home } from 'lucide-react';
import { cn } from '@appsimple/ui';
import type { TreeNodeAddress } from './blueprint-tree';

interface BreadcrumbNavProps {
  activeNode: TreeNodeAddress;
  onNavigate: (node: TreeNodeAddress) => void;
}

export function BreadcrumbNav({ activeNode, onNavigate }: BreadcrumbNavProps) {
  if (!activeNode.breadcrumb || activeNode.breadcrumb.length === 0) return null;

  const crumbs = [
    ...activeNode.breadcrumb,
    { label: getActiveLabel(activeNode), type: activeNode.type, id: activeNode.id },
  ];

  return (
    <nav className="flex items-center gap-1 text-xs text-muted-foreground overflow-x-auto no-scrollbar" data-testid="breadcrumb-nav">
      {crumbs.map((crumb, idx) => {
        const isLast = idx === crumbs.length - 1;
        return (
          <span key={`${crumb.type}-${crumb.id || idx}`} className="flex items-center gap-1 shrink-0">
            {idx === 0 && <Home className="w-3 h-3 opacity-50 mr-0.5" />}
            <button
              className={cn(
                "hover:text-indigo-500 transition-colors truncate max-w-[180px]",
                isLast ? "text-foreground font-semibold cursor-default" : "cursor-pointer hover:underline"
              )}
              onClick={() => !isLast && onNavigate({ type: crumb.type, id: crumb.id })}
              disabled={isLast}
            >
              {crumb.label}
            </button>
            {!isLast && <ChevronRight className="w-3 h-3 opacity-30 shrink-0" />}
          </span>
        );
      })}
    </nav>
  );
}

function getActiveLabel(node: TreeNodeAddress): string {
  // Map type to a readable label when the node itself doesn't carry one
  const typeLabels: Record<string, string> = {
    root: 'Blueprint Root',
    problem_solution: 'Problem & Solution',
    metadata: 'Metadata',
    category_user_groups: 'User Groups',
    category_value_streams: 'Value Streams',
    category_business_objects: 'Business Objects',
    category_flow_items: 'Flow Items',
    category_state_models: 'State Models',
    category_requirements: 'Requirements',
    category_experiences: 'Experiences',
    category_agents: 'Agents',
    category_workflows: 'Workflows',
    category_integrations: 'Integrations',
    category_foundations: 'Foundations',
    category_phases: 'Phases',
    category_demos: 'Demos',
  };

  return typeLabels[node.type] || node.id || node.type;
}
