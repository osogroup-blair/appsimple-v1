import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@appsimple/ui";
import { ChevronDown, ChevronRight, LayoutDashboard } from "lucide-react";
import { useSpokeModules } from "../contexts/spoke-provider";
import type { NavGroup } from "../../registry";

export interface AppSidebarProps {
  navGroups: NavGroup[];
  collapsed?: boolean;
  onToggle?: () => void;
  title?: string;
  topHeaderSlot?: React.ReactNode;
  bottomFooterSlot?: React.ReactNode;
}

export function AppSidebar({ 
  navGroups, 
  collapsed = false, 
  onToggle,
  title = "App",
  topHeaderSlot,
  bottomFooterSlot
}: AppSidebarProps) {
  const location = useLocation();
  const { isModuleEnabled, isPageEnabled } = useSpokeModules();
  
  // Filter nav groups based on enabled modules and pages
  const visibleGroups = navGroups.map(group => {
    // If the whole module is disabled, filter it out
    if (group.moduleId && !isModuleEnabled(group.moduleId)) return null;

    // Filter items based on sub-page enablement
    const visibleItems = group.items.filter(item => {
      const activeModuleId = item.moduleId || group.moduleId;
      
      // If there's an active module, ensure it is enabled
      if (activeModuleId && !isModuleEnabled(activeModuleId)) return false;

      // If item doesn't specify a pageId requirement, it's tied to the module root
      if (!item.pageId) return true;
      return activeModuleId ? isPageEnabled(activeModuleId, item.pageId) : true;
    });

    if (visibleItems.length === 0) return null;

    return { ...group, items: visibleItems };
  }).filter((g): g is NavGroup => g !== null);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    // Closed by default
    const initial: Record<string, boolean> = {};
    visibleGroups.forEach(g => {
      initial[g.title] = false;
    });
    return initial;
  });

  const toggleGroup = (title: string) => {
    setOpenGroups(prev => ({ ...prev, [title]: !prev[title] }));
  };

  return (
    <aside className={cn("fixed inset-y-0 left-0 z-10 border-r bg-card/80 backdrop-blur-sm hidden md:flex flex-col transition-all duration-300", collapsed ? "w-16" : "w-64")}>
      {topHeaderSlot ? topHeaderSlot : (
        <div className={cn("p-6 font-semibold tracking-tight text-lg text-primary flex items-center shrink-0", collapsed ? "justify-center px-0" : "gap-2")}>
          <button onClick={onToggle} title="Toggle Sidebar" className="shrink-0 outline-none flex items-center justify-center">
            {React.createElement(LayoutDashboard as any, { className: "w-5 h-5 cursor-pointer" })}
          </button>
          {!collapsed && <span className="cursor-pointer" onClick={onToggle}>{title}</span>}
        </div>
      )}
      
      <nav className="p-4 space-y-2 flex-1 overflow-y-auto custom-scrollbar">
        {visibleGroups.map((group) => (
          <div key={group.title} className="flex flex-col gap-1">
            <button
              onClick={() => !collapsed && toggleGroup(group.title)}
              className={cn("w-full flex items-center px-3 py-1.5 text-[11px] font-semibold tracking-widest text-muted-foreground uppercase hover:text-foreground transition-colors group/btn", collapsed ? "justify-center" : "justify-between")}
              title={collapsed ? group.title : undefined}
            >
              {!collapsed && <span>{group.title}</span>}
              {!collapsed && (openGroups[group.title] 
                ? React.createElement(ChevronDown as any, { className: "w-3 h-3 opacity-50 group-hover/btn:opacity-100" }) 
                : React.createElement(ChevronRight as any, { className: "w-3 h-3 opacity-50 group-hover/btn:opacity-100" })
              )}
            </button>
            
            <div 
              style={{
                display: "grid",
                gridTemplateRows: (collapsed || openGroups[group.title]) ? "1fr" : "0fr",
                transition: "grid-template-rows 200ms ease-in-out, opacity 200ms ease-in-out"
              }}
              className={cn((collapsed || openGroups[group.title]) ? "opacity-100" : "opacity-0")}
            >
              <div className="overflow-hidden min-h-0 flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon || LayoutDashboard;
                  const content = (
                    <>
                      {React.createElement(Icon as any, { className: "h-[18px] w-[18px] shrink-0" })}
                      {!collapsed && <span className="truncate">{item.name}</span>}
                    </>
                  );

                  const linkClasses = cn(
                      "flex items-center gap-3 py-2 rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                      collapsed ? "justify-center px-0" : "px-3",
                      location.pathname.startsWith(item.href) && item.href !== "/" && item.href !== "/admin" 
                        || location.pathname === item.href
                        ? "bg-accent text-accent-foreground shadow-sm"
                        : "text-muted-foreground"
                    );

                  if (item.external) {
                    return (
                      <a
                        key={item.name}
                        href={item.href}
                        className={linkClasses}
                        title={collapsed ? item.name : undefined}
                      >
                        {content}
                      </a>
                    );
                  }

                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={linkClasses}
                    title={collapsed ? item.name : undefined}
                  >
                    {content}
                  </Link>
                );
              })}
              </div>
            </div>
          </div>
        ))}
      </nav>

      <div className={cn("shrink-0 w-full border-t bg-card/50 backdrop-blur-sm flex flex-col gap-2", collapsed ? "p-2 items-center" : "p-4")}>
        {bottomFooterSlot}
      </div>
    </aside>
  );
}
