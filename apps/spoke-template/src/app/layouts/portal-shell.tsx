import { Outlet } from "react-router-dom";
import { ChatContextProvider, useChatContext } from "@appsimple/shared-features";
import { ChatOverlay } from "@appsimple/shared-features";
import { PortalHeader } from "../../components/layout/portal/portal-header";
import { BugReporterProvider, BugReporterModal } from "@appsimple/ui";

/**
 * PortalShell — SaaS-grade layout for public-facing pages.
 * Provides:
 *  - Unified header (sitemap-driven nav, auth-aware user menu)
 *  - ChatContextProvider + ChatOverlay (side-panel push layout)
 *  - Consistent max-width content container
 */

function PortalShellContent() {
  const { isPanelOpen } = useChatContext();

  return (
    <>
      <div id="playwright-app-ready" className="sr-only" aria-hidden="true" />
      <div
        className="min-h-screen bg-background flex flex-col font-sans"
        style={{
          paddingRight: isPanelOpen ? 'var(--chat-panel-width, 440px)' : '0px',
          transition: 'padding-right 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <PortalHeader />
        <main className="flex-1">
          <Outlet />
        </main>
      </div>
      <ChatOverlay />
      <BugReporterModal />
    </>
  );
}

export function PortalShell() {
  return (
    <BugReporterProvider apiUrl="http://localhost:11400/public/support/tickets" appSource="spoke-template-portal">
      <ChatContextProvider>
        <PortalShellContent />
      </ChatContextProvider>
    </BugReporterProvider>
  );
}
