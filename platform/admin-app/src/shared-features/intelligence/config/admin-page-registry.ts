import { LayoutDashboard, Database, TerminalSquare, MessageCircle, Palette, Component, Mail, BellRing, Activity, Bot, Zap, Route, FileText, Map, Workflow, Cpu, Brain } from "lucide-react";

export interface AdminPageNode {
  id: string;           
  label: string;        
  routePattern: string; // The glob pattern to match in the backend (e.g. /admin/site-structure/* or /admin/site-structure/pages)
  icon?: any;           
  children?: AdminPageNode[];
}

export const ADMIN_PAGE_TREE: AdminPageNode[] = [
  {
    id: "design-time",
    label: "Blueprint",
    routePattern: "/admin/design-time/*",
    icon: LayoutDashboard,
    children: [
      { id: "design-time.explorer", label: "Blueprint Hub", routePattern: "/admin/design-time/explorer", icon: LayoutDashboard },
      { id: "design-time.strategy", label: "Strategy", routePattern: "/admin/design-time/strategy", icon: Workflow },
      { id: "design-time.strategy.completeness", label: "Strategy Completeness", routePattern: "/admin/design-time/strategy-completeness" },
      { id: "design-time.strategy.capability", label: "Capability Overview", routePattern: "/admin/design-time/capability/*" },
      { id: "design-time.architecture", label: "Architecture", routePattern: "/admin/design-time/architecture", icon: Database },
      { id: "design-time.architecture.function", label: "Function Overview", routePattern: "/admin/design-time/function/*" },
      { id: "design-time.solution-intent", label: "Solution Intent", routePattern: "/admin/design-time/solution-intent", icon: Cpu },
      { id: "design-time.business-objects", label: "Business Objects", routePattern: "/admin/design-time/objects", icon: Database },
      { id: "design-time.business-objects.editor", label: "Object Editor", routePattern: "/admin/design-time/business-object/*" },
      { id: "design-time.pages", label: "Page Editor", routePattern: "/admin/design-time/page/*", icon: FileText },
    ]
  },
  {
    id: "site-structure",
    label: "Site Structure",
    routePattern: "/admin/site-structure/*",
    icon: LayoutDashboard,
    children: [
      { id: "site-structure.pages", label: "Pages List", routePattern: "/admin/site-structure/pages", icon: FileText },
      { id: "site-structure.pages.builder", label: "Page Builder", routePattern: "/admin/site-structure/pages/:id" },
      { id: "site-structure.pages.advanced", label: "Advanced IDE", routePattern: "/admin/site-structure/pages/:id/advanced" },
      { id: "site-structure.navigation", label: "Sitemap", routePattern: "/admin/site-structure/navigation", icon: Map },
      { id: "site-structure.data-objects", label: "App Data", routePattern: "/admin/site-structure/data-objects", icon: Database },
    ]
  },
  {
    id: "theming",
    label: "Theming & Presentation",
    routePattern: "/admin/theming/*",
    icon: Palette,
    children: [
      { id: "theming.brand", label: "Brand", routePattern: "/admin/theming/brand", icon: Palette },
      { id: "theming.components", label: "Components", routePattern: "/admin/theming/components", icon: Component },
    ]
  },
  {
    id: "messaging",
    label: "Messaging & Alerts",
    routePattern: "/admin/messaging/*",
    icon: Mail,
    children: [
      { id: "messaging.email", label: "Email Templates", routePattern: "/admin/messaging/email-templates", icon: Mail },
      { id: "messaging.alerts", label: "In-App Alerts", routePattern: "/admin/messaging/in-app-alerts", icon: BellRing },
    ]
  },
  {
    id: "dashboards",
    label: "Dashboards",
    routePattern: "/admin/dashboards/*",
    icon: Activity,
    children: [
      { id: "dashboards.health", label: "Connection Health", routePattern: "/admin/dashboards/health", icon: Activity },
      { id: "dashboards.tickets", label: "Tickets", routePattern: "/admin/dashboards/tickets", icon: MessageCircle },
      { id: "dashboards.logs", label: "Logs", routePattern: "/admin/dashboards/logs", icon: TerminalSquare },
      { id: "dashboards.validation", label: "AI Validation", routePattern: "/admin/dashboards/ai-validation", icon: Bot },
    ]
  },
  {
    id: "ai",
    label: "AI Orchestration",
    routePattern: "/admin/ai/*",
    icon: Zap,
    children: [
      { id: "ai.agents", label: "Agents", routePattern: "/admin/ai/agents", icon: Bot },
      { id: "ai.skills", label: "Skills", routePattern: "/admin/ai/skills", icon: Brain },
      { id: "ai.workflows", label: "Workflows", routePattern: "/admin/ai/workflows", icon: Workflow },
      { id: "ai.actions", label: "Page Actions", routePattern: "/admin/ai/actions", icon: Zap },
      { id: "ai.pages", label: "Page Management", routePattern: "/admin/ai/pages", icon: Route },
    ]
  },
  {
    id: "bindings",
    label: "Data Bindings",
    routePattern: "/admin/bindings/*",
    icon: Database,
    children: [
      { id: "bindings.forms", label: "Forms", routePattern: "/admin/bindings/forms", icon: Database },
      { id: "bindings.tester", label: "Workflow Tester", routePattern: "/admin/bindings/tester" },
    ]
  }
];

// Helper to flatten the tree for easier lookups
export function flattenAdminPages(nodes: AdminPageNode[]): AdminPageNode[] {
  let flat: AdminPageNode[] = [];
  for (const node of nodes) {
    flat.push(node);
    if (node.children) {
      flat = flat.concat(flattenAdminPages(node.children));
    }
  }
  return flat;
}
