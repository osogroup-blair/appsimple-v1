import { Link } from "react-router-dom";
import { Button, Card, CardContent, CardHeader, CardTitle } from "@appsimple/ui";
import { Server, Share2, PenTool, Settings, PlayCircle, ArrowRight, LayoutDashboard, Database, AppWindow } from "lucide-react";

export function SpokeAdminLandingPage() {
  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-10 pb-24 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* ── Hero Section ────────────────────────────────────── */}
      <div className="flex flex-col gap-3 pb-6 border-b">
        <div className="inline-flex items-center gap-2 px-3 py-1 text-xs font-semibold tracking-widest uppercase rounded-full bg-blue-500/10 text-blue-500 w-fit">
          <Share2 className="w-3.5 h-3.5" /> Spoke Administration
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight">Welcome to your Spoke Environment</h1>
        <p className="text-xl text-muted-foreground max-w-3xl">
          This is your dedicated runtime administration console. Here, you control how your specific application instance behaves, looks, and operates.
        </p>
      </div>

      {/* ── Architecture Overview ───────────────────────────── */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold tracking-tight">Understanding the Architecture</h2>
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="border shadow-sm bg-gradient-to-br from-background to-slate-50/5 dark:to-slate-900/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-indigo-500">
                <Server className="w-5 h-5" /> The Platform Hub
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground leading-relaxed">
                The centralized command center of your organization. The Hub manages cross-tenant settings, global blueprint definitions, and infrastructure scaling. It is where you design the foundational architecture that all Spoke applications inherit.
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="text-[10px] uppercase font-semibold bg-indigo-500/10 text-indigo-500 px-2 py-1 rounded-md">Multi-Tenant</span>
                <span className="text-[10px] uppercase font-semibold bg-indigo-500/10 text-indigo-500 px-2 py-1 rounded-md">Design Studio</span>
                <span className="text-[10px] uppercase font-semibold bg-indigo-500/10 text-indigo-500 px-2 py-1 rounded-md">Global Data</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border shadow-sm bg-gradient-to-br from-background to-blue-50/50 dark:to-blue-900/10 border-blue-200 dark:border-blue-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-500">
                <Share2 className="w-5 h-5" /> Your Spoke App (You are here)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground leading-relaxed">
                A dedicated, isolated execution environment. This Spoke takes the definitions from the Hub's Blueprint and brings them to life. You have complete control over the local theming, data object structures, and routing specific to this audience.
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="text-[10px] uppercase font-semibold bg-blue-500/10 text-blue-500 px-2 py-1 rounded-md">Isolated Runtime</span>
                <span className="text-[10px] uppercase font-semibold bg-blue-500/10 text-blue-500 px-2 py-1 rounded-md">Local Theming</span>
                <span className="text-[10px] uppercase font-semibold bg-blue-500/10 text-blue-500 px-2 py-1 rounded-md">Physical Database</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Workflow Pipeline ───────────────────────────────── */}
      <div className="space-y-6 pt-6">
        <h2 className="text-2xl font-bold tracking-tight">The Application Pipeline</h2>
        <p className="text-muted-foreground text-sm max-w-4xl">
          Understanding how an idea becomes a living application is critical to maintaining your Spoke. Data flows strictly from the design phase, into your admin configuration, and finally to the end-user.
        </p>

        <div className="grid md:grid-cols-3 gap-6 pt-4 relative">
          {/* Connecting Line behind the cards (Desktop only) */}
          <div className="hidden md:block absolute top-1/2 left-0 w-full h-0.5 bg-gradient-to-r from-violet-500 via-blue-500 to-emerald-500 -z-10 -translate-y-1/2 opacity-30"></div>

          {/* Step 1 */}
          <Card className="border shadow-md bg-background z-10 relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-violet-500"></div>
            <CardHeader className="pb-2">
              <div className="w-10 h-10 rounded-full bg-violet-500/10 text-violet-500 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <PenTool className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-violet-500">Step 1</span>
              <CardTitle className="text-lg">Design Time (Blueprint)</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                The architectural definition of the system. Data Models, Processes, and UI Layouts are drafted in the Hub's Design Studio to ensure cross-tenant compliance.
              </p>
              <Button variant="outline" size="sm" className="w-full justify-between group/btn" asChild>
                <Link to="/admin/design-time">
                  Explore Blueprint <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Step 2 */}
          <Card className="border shadow-md bg-background z-10 relative overflow-hidden group border-blue-500/30">
            <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
            <CardHeader className="pb-2">
              <div className="w-10 h-10 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-[0_0_15px_rgba(59,130,246,0.3)]">
                <Settings className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-blue-500">Step 2</span>
              <CardTitle className="text-lg">Runtime Admin (Here)</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                You configure the Blueprint into reality. Physical database tables are provisioned, CMS pages are built, and visual themes are applied specifically for this Spoke.
              </p>
              <Button variant="outline" size="sm" className="w-full justify-between group/btn border-blue-200 hover:bg-blue-50" asChild>
                <Link to="/admin/theming">
                  Configure Theming <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Step 3 */}
          <Card className="border shadow-md bg-background z-10 relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
            <CardHeader className="pb-2">
              <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <PlayCircle className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-500">Step 3</span>
              <CardTitle className="text-lg">Runtime Experience</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                The final, living application that your end-users and tenants interact with. Generated dynamically from the configurations you set in Step 2.
              </p>
              <Button variant="outline" size="sm" className="w-full justify-between group/btn" asChild>
                <Link to="/" target="_blank">
                  View Live Application <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Quick Actions ───────────────────────────────────── */}
      <div className="space-y-6 pt-10 border-t">
        <h2 className="text-2xl font-bold tracking-tight">Quick Actions</h2>
        <div className="grid md:grid-cols-3 gap-4">
          <Link to="/admin/site-structure/pages" className="group flex items-center gap-4 p-4 rounded-xl border bg-card hover:bg-accent hover:text-accent-foreground transition-all">
            <div className="p-3 rounded-lg bg-indigo-500/10 text-indigo-500 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
              <AppWindow className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold">Manage Pages</h3>
              <p className="text-xs text-muted-foreground">Build CMS structures</p>
            </div>
          </Link>
          <Link to="/admin/site-structure/data-objects" className="group flex items-center gap-4 p-4 rounded-xl border bg-card hover:bg-accent hover:text-accent-foreground transition-all">
            <div className="p-3 rounded-lg bg-emerald-500/10 text-emerald-500 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold">Data Objects</h3>
              <p className="text-xs text-muted-foreground">View runtime data</p>
            </div>
          </Link>
          <Link to="/admin/dashboards" className="group flex items-center gap-4 p-4 rounded-xl border bg-card hover:bg-accent hover:text-accent-foreground transition-all">
            <div className="p-3 rounded-lg bg-amber-500/10 text-amber-500 group-hover:bg-amber-500 group-hover:text-white transition-colors">
              <LayoutDashboard className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold">Operations</h3>
              <p className="text-xs text-muted-foreground">Monitor system health</p>
            </div>
          </Link>
        </div>
      </div>

    </div>
  );
}
