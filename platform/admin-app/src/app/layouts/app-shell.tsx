import { Outlet } from "react-router-dom";
import { cn, BugReporterProvider, BugReporterModal } from "@appsimple/ui";
import { AppSidebar } from "../../components/layout/sidebar/app-sidebar";
import { AppHeader } from "../../components/layout/header/app-header";
import { ChatContextProvider, useChatContext, ChatOverlay } from '../../shared-features';
import { useState } from "react";

function ShellContent({ children, className, sidebarCollapsed, onToggleSidebar }: { children?: React.ReactNode; className?: string; sidebarCollapsed: boolean; onToggleSidebar: () => void }) {
  const { isPanelOpen } = useChatContext();

  return (
    <div className="min-h-screen bg-background text-foreground flex" data-testid="app-layout">
      <div id="playwright-app-ready" className="sr-only" aria-hidden="true" />
      <AppSidebar collapsed={sidebarCollapsed} onToggle={onToggleSidebar} />

      {/* Main Content Area — pushes left when chat panel is open */}
      <div
        className={cn("flex-1 flex flex-col min-h-screen transition-all duration-300", sidebarCollapsed ? "md:pl-16" : "md:pl-64")}
        style={{
          paddingRight: isPanelOpen ? 'var(--chat-panel-width, 440px)' : 0,
          transition: 'padding-right 0.35s cubic-bezier(0.4, 0, 0.2, 1)'
        }}
      >
        <AppHeader />

        {/* Page Content */}
        <main className={cn("flex-1 p-6 lg:p-10", className)}>
          {children || <Outlet />}
        </main>
      </div>

      <ChatOverlay />

      <BugReporterModal />
    </div>
  );
}

export function AppShell({ children, className }: { children?: React.ReactNode, className?: string }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  return (
    <BugReporterProvider apiUrl="http://localhost:11400/public/support/tickets" appSource="admin-app">
      <ChatContextProvider>
        <ShellContent children={children} className={className} sidebarCollapsed={sidebarCollapsed} onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)} />
      </ChatContextProvider>
    </BugReporterProvider>
  );
}
