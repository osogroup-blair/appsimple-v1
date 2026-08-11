import { useLocation } from "react-router-dom";
import { ThemeToggle, useConnectionStatus, ChatTrigger } from "../../index";
import { ConnectionStatusBadge, BugReporterTrigger } from "@appsimple/ui";
import { Button } from "@appsimple/ui";
import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";

export interface SharedAppHeaderProps {
  showBreadcrumbs?: boolean;
  showPortalLink?: boolean;
  portalUrl?: string;
  portalLabel?: string;
  extraActions?: React.ReactNode;
}

export function SharedAppHeader({ 
  showBreadcrumbs = true, 
  showPortalLink = false,
  portalUrl = '/',
  portalLabel = 'Open Portal',
  extraActions 
}: SharedAppHeaderProps) {
  const location = useLocation();
  const connectionStatus = useConnectionStatus();

  const getPageTitle = (pathname?: string) => {
    if (!pathname) return "Dashboard";
    if (pathname === "/admin") return "Dashboard / Overview";
    const parts = pathname.split("/").filter(Boolean);
    if (parts.length >= 2) {
      // Ex: /admin/users -> Admin / Users
      return parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(" / ");
    }
    return "Dashboard";
  };

  return (
    <header className="h-16 border-b flex items-center justify-between px-6 shrink-0 bg-background/50 backdrop-blur-md sticky top-0 z-10 w-full">
      <div className="font-medium text-sm text-muted-foreground hidden md:block">
        {showBreadcrumbs && getPageTitle(location.pathname)}
      </div>
      <div className="flex items-center gap-3 ml-auto">
        {extraActions}
        {showPortalLink && (
          <Button variant="outline" size="sm" asChild className="hidden text-xs sm:flex h-8 gap-1.5">
            <Link to={portalUrl}>
              <ExternalLink className="w-3.5 h-3.5" />
              {portalLabel}
            </Link>
          </Button>
        )}
        <ChatTrigger />
        <BugReporterTrigger />
        <ConnectionStatusBadge status={connectionStatus} />
        <ThemeToggle />
      </div>
    </header>
  );
}
