import { Link, Outlet, useLocation } from "react-router-dom";
import { cn } from "@appsimple/ui";
import { BoxSelect, FormInput, MessageSquareWarning, Blocks, ChevronLeft, LayoutList, Share2, Component, Sparkles } from "lucide-react";
// AppHeader is app-local; inline a simple header
const AppHeader = () => <header className="h-16 border-b flex items-center px-6 bg-background/50 backdrop-blur-md sticky top-0 z-10"><span className="text-sm text-muted-foreground">Sandbox</span></header>;

export function SandboxShell() {
  const location = useLocation();

  const navItems = [
    { name: "Primitives", href: "/sandbox/primitives", icon: BoxSelect },
    { name: "Forms", href: "/sandbox/forms", icon: FormInput },
    { name: "Feedback", href: "/sandbox/feedback", icon: MessageSquareWarning },
    { name: "Feature Layouts", href: "/sandbox/feature-layouts", icon: Component },
    { name: "UX Polish", href: "/sandbox/animations", icon: Sparkles },
    { name: "Complex Blocks", href: "/sandbox/complex", icon: Blocks },
    { name: "Data Views", href: "/sandbox/data-views", icon: LayoutList },
    { name: "Shared State", href: "/sandbox/state", icon: Share2 }
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Sandbox Internal Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-10 w-64 border-r bg-card/80 backdrop-blur-sm hidden md:flex flex-col">
        <div className="p-6 font-semibold tracking-tight text-lg flex flex-col gap-2">
          <span>Component Sandbox</span>
          <Link to="/" className="text-xs text-muted-foreground flex items-center hover:text-foreground transition-colors">
            <ChevronLeft className="h-3 w-3 mr-1" />
            Back to App
          </Link>
        </div>
        <nav className="p-4 space-y-2 flex-1">
          {navItems.map((item) => (
            <Link
              key={item.name}
              to={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors hover:bg-accent",
                (location.pathname === item.href || (item.href === "/sandbox" && location.pathname === "/sandbox/")) 
                  ? "bg-accent text-accent-foreground" 
                  : "text-muted-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.name}
            </Link>
          ))}
        </nav>
      </aside>

      {/* Main Sandbox Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen transition-all">
        <AppHeader />
        <main className="flex-1 p-6 lg:p-10 max-w-[1200px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
