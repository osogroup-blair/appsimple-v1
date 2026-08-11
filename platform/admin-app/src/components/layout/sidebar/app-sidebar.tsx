import { useState, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@appsimple/ui";
import { LayoutDashboard, Users, Settings, Database, TerminalSquare, Shield, LogOut, Braces, BellRing, Rocket, Puzzle, MessageCircle, DatabaseZap, Key, ChevronDown, ChevronRight, Workflow, Cpu, Wrench, Brain, Flag, CreditCard, Receipt, DollarSign } from "lucide-react";
import { useAuth } from "../../../app/providers/auth-provider";
import { useBlueprintStore } from '../../../shared-features/design-time/store/blueprint-store';

export function AppSidebar({ collapsed = false, onToggle }: { collapsed?: boolean, onToggle?: () => void }) {
  const location = useLocation();
  const { user, logout } = useAuth();
  const project = useBlueprintStore(s => s.project);

  // Dynamic phase sub-links
  const phaseLinks = useMemo(() => {
    if (!project) return [];
    return project.solution_intent.phases.map(ph => ({
      name: ph.name.replace(/^Phase \d+:\s*/, ''),
      href: `/admin/design-time/solution-intent/${ph.phase_id}`,
      badge: ph.phase_id,
    }));
  }, [project]);

  const [siOpen, setSiOpen] = useState(location.pathname.includes('/solution-intent'));
  
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    "APP PORTAL": false,
    "IDENTITY & ACCESS": false,
    "DATA PLATFORM": false,
    "DESIGN TIME": false,
    "ARTIFICIAL INTELLIGENCE": false,
    "PLATFORM SERVICES": false,
    "PLATFORM GOVERNANCE": false,
  });

  const toggleGroup = (title: string) => {
    setOpenGroups(prev => ({ ...prev, [title]: !prev[title] }));
  };
  
  const navGroups = [
    {
      title: "APP PORTAL",
      items: [
        { name: "Frontend Portal", href: "/admin", icon: LayoutDashboard },
        { name: "Tickets & Support", href: "/admin/support", icon: MessageCircle },
      ]
    },
    {
      title: "IDENTITY & ACCESS",
      items: [
        { name: "Tenants", href: "/admin/tenants", icon: DatabaseZap },
        { name: "Users", href: "/admin/users", icon: Users },
        { name: "IAM & Roles", href: "/admin/iam", icon: Shield },
        { name: "Authentication & SSO", href: "/admin/authentication", icon: Key },
      ]
    },
    {
      title: "DATA PLATFORM",
      items: [
        { name: "Data & Schema", href: "/admin/data", icon: Database },
        { name: "Storage DBs", href: "/admin/storage", icon: DatabaseZap },
        { name: "API Docs", href: "/admin/api", icon: Braces },
        { name: "Connectors", href: "/admin/integrations", icon: Puzzle },
        { name: "API Studio", href: "/admin/studio", icon: Rocket },
      ]
    },
    {
      title: "DESIGN TIME",
      items: [
        { name: "Blueprint Hub", href: "/admin/design-time", icon: LayoutDashboard },
        { name: "Strategy", href: "/admin/design-time/strategy", icon: Workflow },
        { name: "Architecture", href: "/admin/design-time/architecture", icon: Database },
        // Solution Intents rendered as dynamic sub-group in nav
      ]
    },
    {
      title: "Intelligence & Workflows",
      items: [
        { name: "Knowledge Studio", href: "/admin/intelligence/knowledge", icon: Database },
        { name: "Agent Skills", href: "/admin/intelligence/skills", icon: Brain },
        { name: "AI Agents", href: "/admin/intelligence/agents", icon: Cpu },
        { name: "Agent Workflows", href: "/admin/intelligence/workflows", icon: Workflow },
        { name: "Tool Registry", href: "/admin/intelligence/tools", icon: Wrench },
        { name: "AI Settings", href: "/admin/intelligence/settings", icon: Settings },
      ]
    },
    {
      title: "PLATFORM SERVICES",
      items: [
        { name: "Logs", href: "/admin/logs", icon: TerminalSquare },
        { name: "Notifications", href: "/admin/notifications", icon: BellRing },
        { name: "Global Settings", href: "/admin/settings", icon: Settings },
      ]
    },
    {
      title: "PLATFORM GOVERNANCE",
      items: [
        { name: "Governance Queue", href: "/admin/platform/governance-queue", icon: Workflow },
        { name: "Feature Flags", href: "/admin/platform/flags", icon: Flag },
        { name: "Plans & Tiers", href: "/admin/platform/plans", icon: CreditCard },
        { name: "Subscriptions", href: "/admin/platform/subscriptions", icon: Receipt },
        { name: "Billing & Revenue", href: "/admin/platform/billing", icon: DollarSign },
        { name: "Page Access", href: "/admin/platform/access", icon: Shield },
      ]
    }
  ];

  return (
    <aside className={cn("fixed inset-y-0 left-0 z-10 border-r bg-card/80 backdrop-blur-sm hidden md:flex flex-col transition-all duration-300", collapsed ? "w-16" : "w-64")}>
      <div className={cn("p-6 font-semibold tracking-tight text-lg text-primary flex items-center shrink-0", collapsed ? "justify-center px-0" : "gap-2")}>
        <button onClick={onToggle} title="Toggle Sidebar" className="shrink-0 outline-none flex items-center justify-center">
          <LayoutDashboard className="w-5 h-5 cursor-pointer" />
        </button>
        {!collapsed && <span className="cursor-pointer" onClick={onToggle}>App Simple Admin</span>}
      </div>
      <nav className="p-4 space-y-4 flex-1 overflow-y-auto custom-scrollbar pb-32">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            <button
              onClick={() => !collapsed && toggleGroup(group.title)}
              className={cn("w-full flex items-center px-3 py-1.5 text-[11px] font-semibold tracking-widest text-muted-foreground uppercase hover:text-foreground transition-colors group/btn", collapsed ? "justify-center" : "justify-between")}
              title={collapsed ? group.title : undefined}
            >
              {!collapsed && <span>{group.title}</span>}
              {!collapsed && (openGroups[group.title] ? <ChevronDown className="w-3 h-3 opacity-50 group-hover/btn:opacity-100" /> : <ChevronRight className="w-3 h-3 opacity-50 group-hover/btn:opacity-100" />)}
            </button>
            <div className={cn("space-y-0.5 mt-1 overflow-hidden transition-all duration-200", (collapsed || openGroups[group.title]) ? "max-h-[800px] opacity-100" : "max-h-0 opacity-0")}>
            {group.items.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={cn(
                  "flex items-center gap-3 py-2 rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                  collapsed ? "justify-center px-0" : "px-3",
                  (item.href === "/admin" ? location.pathname === "/admin" : location.pathname.startsWith(item.href))
                    ? "bg-accent text-accent-foreground shadow-sm"
                    : "text-muted-foreground"
                )}
                title={collapsed ? item.name : undefined}
              >
                <item.icon className="h-[18px] w-[18px] shrink-0" />
                {!collapsed && <span className="truncate">{item.name}</span>}
              </Link>
            ))}
            {/* Dynamic Solution Intents sub-group inside Design Time */}
            {group.title === "DESIGN TIME" && !collapsed && (
              <div className="space-y-0.5">
                <button
                  onClick={() => setSiOpen(p => !p)}
                  className={cn(
                    "w-full flex items-center gap-3 py-2 px-3 rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                    location.pathname.includes('/solution-intent')
                      ? "text-accent-foreground"
                      : "text-muted-foreground"
                  )}
                >
                  <Cpu className="h-[18px] w-[18px] shrink-0" />
                  <span className="truncate flex-1 text-left">Solution Intents</span>
                  {siOpen ? <ChevronDown className="w-3 h-3 opacity-60" /> : <ChevronRight className="w-3 h-3 opacity-60" />}
                </button>
                <div className={cn("overflow-hidden transition-all duration-200 ml-4 border-l border-border/50 pl-2", siOpen ? "max-h-[300px] opacity-100" : "max-h-0 opacity-0")}>
                  <Link
                    to="/admin/design-time/solution-intent"
                    className={cn(
                      "flex items-center gap-2 py-1.5 px-2 rounded text-xs font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                      location.pathname === "/admin/design-time/solution-intent"
                        ? "bg-accent text-accent-foreground shadow-sm"
                        : "text-muted-foreground"
                    )}
                  >
                    Overview
                  </Link>
                  {phaseLinks.map(ph => (
                    <Link
                      key={ph.href}
                      to={ph.href}
                      className={cn(
                        "flex items-center gap-2 py-1.5 px-2 rounded text-xs font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                        location.pathname === ph.href
                          ? "bg-accent text-accent-foreground shadow-sm"
                          : "text-muted-foreground"
                      )}
                    >
                      <span className="font-mono text-[9px] bg-muted/60 px-1 py-0.5 rounded shrink-0">{ph.badge}</span>
                      <span className="truncate">{ph.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {group.title === "DESIGN TIME" && collapsed && (
              <Link
                to="/admin/design-time/solution-intent"
                className={cn(
                  "flex items-center justify-center py-2 rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                  location.pathname.includes('/solution-intent')
                    ? "bg-accent text-accent-foreground shadow-sm"
                    : "text-muted-foreground"
                )}
                title="Solution Intents"
              >
                <Cpu className="h-[18px] w-[18px] shrink-0" />
              </Link>
            )}
            </div>
          </div>
        ))}
      </nav>
      <div className={cn("absolute bottom-0 w-full border-t bg-card/50 backdrop-blur-sm flex flex-col gap-2", collapsed ? "p-2 items-center" : "p-4")}>
        <Link 
          to="/admin/profile" 
          className={cn("flex items-center rounded-md hover:bg-accent transition-colors group cursor-pointer", collapsed ? "justify-center p-1" : "gap-3 px-3 py-2")}
          title={collapsed ? "Profile" : undefined}
        >
          <div className="flex-shrink-0 w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs uppercase border border-primary/20">
            {user?.firstName?.charAt(0) || user?.email?.charAt(0) || 'U'}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">
                {user?.firstName ? `${user.firstName} ${user.lastName || ''}` : user?.email}
              </p>
              <p className="text-xs text-muted-foreground font-medium truncate flex items-center gap-1">
                <Shield className="w-3 h-3" />
                {user?.role?.name || 'User'}
              </p>
            </div>
          )}
        </Link>

        <button
          onClick={logout}
          className={cn("flex items-center text-sm font-medium text-muted-foreground transition-colors hover:text-destructive hover:bg-destructive/10 rounded-md", collapsed ? "justify-center p-2 w-10" : "gap-3 w-full px-3 py-2")}
          title={collapsed ? "Log out" : undefined}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Securely Log out</span>}
        </button>
      </div>
    </aside>
  );
}
