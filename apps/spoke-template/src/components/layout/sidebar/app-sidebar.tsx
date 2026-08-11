import { Link } from "react-router-dom";
import { Database, TerminalSquare, Shield, LogOut, BellRing, FileText, Map as MapIcon, MessageCircle, Palette, Component, Mail, Activity, Bot, Route, LayoutDashboard, Workflow, Cpu, Brain } from "lucide-react";
import { useAuth, AppSidebar as SharedAppSidebar } from "@appsimple/shared-features";
import type { NavGroup } from "@appsimple/shared-features/src/registry";

export function AppSidebar() {
  const { user, logout } = useAuth();
  
  const navGroups: NavGroup[] = [
    {
      title: "BLUEPRINT",
      items: [
        { name: "Blueprint Hub", href: "/admin/design-time/explorer", icon: LayoutDashboard, moduleId: "design-time" },
        { name: "Strategy", href: "/admin/design-time/strategy", icon: Workflow, moduleId: "design-time" },
        { name: "Architecture", href: "/admin/design-time/architecture", icon: Database, moduleId: "design-time" },
        { name: "Solution Intent", href: "/admin/design-time/solution-intent", icon: Cpu, moduleId: "design-time" },
      ]
    },
    {
      title: "RUNTIME CONFIGURATION",
      items: [
        { name: "Pages", href: "/admin/site-structure/pages", icon: FileText, pageId: "pages", moduleId: "page-builder" },
        { name: "Sitemap", href: "/admin/site-structure/navigation", icon: MapIcon, pageId: "navigation", moduleId: "page-builder" },
        { name: "App Data", href: "/admin/site-structure/data-objects", icon: Database, pageId: "data-objects", moduleId: "data-objects" },

        { name: "Brand", href: "/admin/theming/brand", icon: Palette, pageId: "brand", moduleId: "theming" },
        { name: "Components", href: "/admin/theming/components", icon: Component, pageId: "components", moduleId: "theming" },
        { name: "Agents", href: "/admin/ai/agents", icon: Bot, pageId: "agents", moduleId: "intelligence" },
        { name: "Skills", href: "/admin/ai/skills", icon: Brain, pageId: "skills", moduleId: "intelligence" },
        { name: "Workflows", href: "/admin/ai/workflows", icon: Workflow, pageId: "workflows", moduleId: "intelligence" },
      ]
    },
    {
      title: "PLATFORM SERVICES",
      items: [
        { name: "Page Management", href: "/admin/ai/pages", icon: Route, pageId: "pages", moduleId: "intelligence" },
        { name: "Email Templates", href: "/admin/messaging/email-templates", icon: Mail, pageId: "email-templates", moduleId: "messaging" },
        { name: "In-App Alerts", href: "/admin/messaging/in-app-alerts", icon: BellRing, pageId: "in-app-alerts", moduleId: "messaging" },
        { name: "Connection Health", href: "/admin/dashboards/health", icon: Activity, pageId: "health", moduleId: "operations" },
        { name: "Tickets", href: "/admin/dashboards/tickets", icon: MessageCircle, pageId: "tickets", moduleId: "operations" },
        { name: "Logs", href: "/admin/dashboards/logs", icon: TerminalSquare, pageId: "logs", moduleId: "operations" },
        { name: "AI Validation", href: "/admin/dashboards/ai-validation", icon: Bot, pageId: "ai-validation", moduleId: "operations" },
      ]
    }
  ];

  const bottomFooterSlot = (
    <>
      <Link 
        to="/admin/profile" 
        className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-accent transition-colors group cursor-pointer"
      >
        <div className="flex-shrink-0 w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs uppercase border border-primary/20">
          {user?.firstName?.charAt(0) || user?.email?.charAt(0) || 'U'}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground truncate">
            {user?.firstName ? `${user.firstName} ${user.lastName || ''}` : user?.email}
          </p>
          <p className="text-xs text-muted-foreground font-medium truncate flex items-center gap-1">
            <Shield className="w-3 h-3" />
            {user?.role?.name || 'User'}
          </p>
        </div>
      </Link>

      <button
        onClick={logout}
        className="flex w-full items-center gap-3 px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-destructive hover:bg-destructive/10 rounded-md"
      >
        <LogOut className="h-4 w-4" />
        Securely Log out
      </button>
    </>
  );

  return (
    <SharedAppSidebar 
      navGroups={navGroups} 
      title="Spoke App Admin" 
      bottomFooterSlot={bottomFooterSlot} 
    />
  );
}
