import { useState, useEffect, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Button,
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  BugReporterTrigger
} from "@appsimple/ui";
import {
  ChevronDown,
  ExternalLink,
  Menu,
  X,
  LogOut,
  Settings,
  Shield,
  Layers
} from "lucide-react";
import { useAuth, ChatTrigger } from "../../index";

export interface SitemapNode {
  id: string;
  label: string;
  path: string;
  parentId: string | null;
  targetType: string;
  isPublic: boolean;
  orderIndex: number;
  icon?: string;
  children?: SitemapNode[];
}

export interface SharedPortalHeaderProps {
  appId: string;
  appNameFallback?: string;
  adminPath?: string;
}

export function SharedPortalHeader({ appId, appNameFallback = "Platform", adminPath = "/admin" }: SharedPortalHeaderProps) {
  const location = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const { data: cmsData } = useQuery({
    queryKey: ["public-cms-data", appId],
    queryFn: async () => {
      const res = await fetch("/api/public/cms", {
        headers: {
          "x-tenant-id": "tenant-acme", // TODO: Parameterize tenant later based on context
          "x-app-source": appId,
        },
      });
      if (!res.ok) throw new Error("Failed to load CMS data");
      return res.json();
    },
    staleTime: 60 * 1000,
  });

  const appName = cmsData?.appName || appNameFallback;

  const rootNodes = useMemo(() => {
    if (!cmsData?.sitemap) return [];
    const sorted = [...cmsData.sitemap].sort(
      (a: SitemapNode, b: SitemapNode) => a.orderIndex - b.orderIndex
    );
    return sorted
      .filter((n: SitemapNode) => !n.parentId)
      .map((root: SitemapNode) => ({
        ...root,
        children: sorted.filter(
          (child: SitemapNode) => child.parentId === root.id
        ),
      }));
  }, [cmsData]);

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  const userInitials = user
    ? `${user.firstName?.charAt(0) || ""}${user.lastName?.charAt(0) || user.email?.charAt(0) || ""}`.toUpperCase()
    : "";

  return (
    <header
      className={`
        sticky top-0 z-50 w-full border-b transition-all duration-300
        ${
          scrolled
            ? "bg-background/80 backdrop-blur-xl shadow-sm border-border/50"
            : "bg-background border-border"
        }
      `}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2.5">
              <Link to="/" className="flex items-center gap-2.5 group">
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm shadow-sm group-hover:shadow-md transition-shadow">
                  {appName.charAt(0)}
                </div>
                <span className="font-semibold text-lg tracking-tight text-foreground hidden sm:block">
                  {appName}
                </span>
              </Link>
              
              {cmsData?.activeVersion && (
                <div 
                  className="hidden sm:flex group cursor-help items-center gap-1.5 rounded-full bg-accent/40 hover:bg-accent/80 border border-border/50 px-2.5 py-1 text-xs font-medium text-foreground transition-all duration-300"
                  title={`Running Blueprint Strategy: ${cmsData.activeBlueprintId || 'Unknown'}`}
                >
                  <Layers className="w-3.5 h-3.5 text-primary" />
                  <span>Blueprint <span className="font-bold text-primary">v{cmsData.activeVersion}</span></span>
                </div>
              )}
            </div>

            <nav className="hidden lg:flex items-center gap-1">
              {rootNodes.map((node: SitemapNode & { children: SitemapNode[] }) => {
                if (node.children && node.children.length > 0) {
                  return (
                     <DropdownMenu key={node.id}>
                      <DropdownMenuTrigger
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 outline-none cursor-pointer ${isActive(node.path) ? "text-primary bg-primary/5" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"}`}
                      >
                        {node.label} <ChevronDown className="w-3.5 h-3.5 opacity-50" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="w-52 mt-1">
                        {node.children.map((child: SitemapNode) => (
                          <DropdownMenuItem key={child.id} asChild>
                            {child.targetType === "EXTERNAL" ? (
                              <a href={child.path} target="_blank" rel="noreferrer" className="flex items-center gap-2 w-full cursor-pointer">
                                {child.label} <ExternalLink className="w-3 h-3 ml-auto opacity-40" />
                              </a>
                            ) : (
                              <Link to={child.path} className={`w-full cursor-pointer ${isActive(child.path) ? "text-primary font-medium" : ""}`}>
                                {child.label}
                              </Link>
                            )}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  );
                }

                if (node.targetType === "EXTERNAL") {
                  return (
                    <a key={node.id} href={node.path} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-all duration-200">
                      {node.label} <ExternalLink className="w-3 h-3" />
                    </a>
                  );
                }

                return (
                  <Link key={node.id} to={node.path} className={`px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${isActive(node.path) ? "text-primary bg-primary/5" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"}`}>
                    {node.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <ChatTrigger />
            <BugReporterTrigger />
            {isAuthenticated && user ? (
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-accent/50 transition-colors outline-none cursor-pointer">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/80 to-primary flex items-center justify-center text-primary-foreground font-semibold text-xs shadow-sm">
                    {userInitials}
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="text-sm font-medium leading-none text-foreground">
                      {user.firstName || user.email?.split("@")[0]}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                      <Shield className="w-3 h-3" /> {user.role?.name || "User"}
                    </p>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-muted-foreground hidden sm:block" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52 mt-1">
                  <div className="px-3 py-2 border-b">
                    <p className="text-sm font-medium">{user.firstName} {user.lastName}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                  </div>
                  <DropdownMenuItem asChild>
                    <Link to={adminPath} className="cursor-pointer gap-2">
                      <Settings className="w-4 h-4" /> App Dashboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive cursor-pointer gap-2" onClick={logout}>
                    <LogOut className="w-4 h-4" /> Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
                  <Link to="/auth/login">Sign In</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link to="/auth/login">Get Started</Link>
                </Button>
              </div>
            )}

            <button
              className="lg:hidden p-2 rounded-lg hover:bg-accent transition-colors text-muted-foreground"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t bg-background/95 backdrop-blur-xl">
          <nav className="mx-auto max-w-7xl px-4 py-4 space-y-1">
            {rootNodes.map((node: SitemapNode & { children: SitemapNode[] }) => (
              <div key={node.id}>
                {node.children && node.children.length > 0 ? (
                  <div className="space-y-1">
                    <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      {node.label}
                    </div>
                    {node.children.map((child: SitemapNode) => (
                      <Link key={child.id} to={child.path} className={`block px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive(child.path) ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent"}`}>
                        {child.label}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <Link to={node.path} className={`block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive(node.path) ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent"}`}>
                    {node.label}
                  </Link>
                )}
              </div>
            ))}
            {!isAuthenticated && (
              <div className="pt-4 border-t mt-4">
                <Button size="sm" className="w-full" asChild>
                  <Link to="/auth/login">Sign In</Link>
                </Button>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
