// @ts-nocheck
import { useState } from 'react';
import { useApplications, useToggleApplicationModule, useToggleApplicationPage, useUpdateApplication } from '../api/applications';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Badge, Switch, ScrollArea } from '@appsimple/ui';
import { PlayCircle, ArrowLeft, Loader2, Info, ChevronRight, Layers, Layout, Save, CheckCircle2, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { legacyDemoBlueprint } from '../../design-time/store/seed-data';

export function ApplicationRegistryPage() {
  const { data: applications, isLoading } = useApplications();
  const toggleMutation = useToggleApplicationModule();
  const togglePageMutation = useToggleApplicationPage();
  const updateAppMutation = useUpdateApplication();
  const [selectedApp, setSelectedApp] = useState<any | null>(null);

  if (isLoading) {
    return <div className="p-8 flex items-center gap-2"><Loader2 className="animate-spin" /> Fetching Monorepo Frameworks...</div>;
  }

  const experiences = legacyDemoBlueprint?.requirements?.experiences || [];

  if (selectedApp) {
    // Current application selected from the query (so we have the latest enabledModules state)
    const currentApp = applications?.find((a: any) => a.id === selectedApp.id) || selectedApp;
    const isPlatformApp = currentApp.appType === 'PLATFORM';

    const handleApplyTier = (tier: number) => {
      if (!currentApp) return;
      const newModules: Record<string, any> = currentApp.enabledModules ? JSON.parse(JSON.stringify(currentApp.enabledModules)) : {};
      
      newModules['identity'] = { ...(newModules['identity'] || {}), enabled: true };
      newModules['page-builder'] = { ...(newModules['page-builder'] || {}), enabled: true };
      
      const t2 = ['data-objects', 'operations'];
      const t3 = ['intelligence', 'automation', 'ai-chat', 'developer-tools'];
      
      if (tier === 1) {
         [...t2, ...t3].forEach(m => newModules[m] = { ...(newModules[m] || {}), enabled: false });
      } else if (tier === 2) {
         t2.forEach(m => newModules[m] = { ...(newModules[m] || {}), enabled: true });
         t3.forEach(m => newModules[m] = { ...(newModules[m] || {}), enabled: false });
      } else if (tier === 3) {
         [...t2, ...t3].forEach(m => newModules[m] = { ...(newModules[m] || {}), enabled: true });
      }
      
      updateAppMutation.mutate({ id: currentApp.id, enabledModules: newModules });
    };

    const PAGE_ROUTE_MAP: Record<string, string> = {
      'PAGE-001': '/admin/users',
      'PAGE-002': '/admin/iam',
      'PAGE-010': '/admin/tenants',
      'PAGE-012': '/admin/authentication',
      'PAGE-013': '/admin/support',
      'PAGE-014': '/admin/settings',
      'PAGE-015': '/admin/settings/applications',
      'PAGE-016': '/admin/notifications',
      'PAGE-017': '/admin/profile',
      'PAGE-009': '/admin/data/schema',
      'PAGE-018': '/admin/storage',
      'PAGE-019': '/admin/data/spokes',
      'PAGE-003': '/admin/intelligence/agents',
      'PAGE-022': '/admin/intelligence/chatbots',
      'PAGE-023': '/admin/intelligence/skills',
      'PAGE-024': '/admin/intelligence/tools',
      'PAGE-025': '/admin/intelligence/knowledge',
      'PAGE-026': '/admin/intelligence/settings',
      'PAGE-027': '/admin/intelligence/logs',
      'PAGE-004': '/admin/intelligence/workflows',
      'PAGE-028': '/admin/integrations',
      'PAGE-021': '/sandbox',
      'PAGE-007': '/admin/studio',
      'PAGE-034': '/admin/api',
      'PAGE-035': '/admin/design-time',
      'PAGE-036': '/admin/design-time/strategy',
      'PAGE-037': '/admin/design-time/architecture',
      'PAGE-038': '/admin/design-time/solution-intent',
      'PAGE-039': '/admin/design-time/explorer',
      'PAGE-048': '/admin/design-time/flow-modeler',
    };

    return (
      <div className="max-w-6xl space-y-6">
        <div className="flex items-start gap-4">
          <Button variant="ghost" size="icon" onClick={() => setSelectedApp(null)} className="mt-1">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">{currentApp.name}</h1>
              <Badge variant="outline" className="bg-indigo-500/10 text-indigo-600 border-indigo-500/20 font-mono tracking-widest text-[10px]">
                {currentApp.id}
              </Badge>
              {isPlatformApp && (
                <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-mono tracking-widest text-[10px]">
                  PLATFORM CORE
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground mt-2">Manage the foundational Design-Time modules injected into this physical deployment.</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-6 mt-8">
          <div className="lg:col-span-1 space-y-4">
            <Card className="border-indigo-500/20 shadow-sm">
              <CardHeader className="bg-indigo-50 dark:bg-indigo-500/10 pb-4">
                <CardTitle className="flex items-center gap-2 text-base">
                  <PlayCircle className="w-4 h-4 text-indigo-500" /> Details
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4 text-sm">
                 <div>
                   <label className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Type</label>
                   <p className="font-mono mt-1 text-emerald-600">STATIC_CORE</p>
                 </div>
                 <div>
                   <label className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Description</label>
                   <p className="mt-1 text-muted-foreground leading-relaxed">{currentApp.description || "Hub-and-spoke entrypoint"}</p>
                 </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-3 space-y-6">
             <div className="mb-8 space-y-4">
               <div>
                 <h3 className="text-lg font-bold">Release Tiers</h3>
                 <p className="text-sm text-muted-foreground">Select a baseline configuration profile to immediately provision the required architecture.</p>
               </div>
                <div className="grid md:grid-cols-3 gap-4">
                  <Card className={`transition-all group ${isPlatformApp ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-indigo-500/50 hover:shadow-md'}`} onClick={() => !isPlatformApp && handleApplyTier(1)}>
                    <CardHeader className="p-4 bg-muted/30 group-hover:bg-indigo-500/5">
                      <CardTitle className="text-sm">Marketing Site</CardTitle>
                      <CardDescription className="text-xs">Baseline essentials.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-4 pt-4 border-t text-[10px] space-y-1 font-mono text-muted-foreground">
                      <p className="text-emerald-600">+ page-builder</p>
                      <p className="text-emerald-600">+ identity</p>
                    </CardContent>
                  </Card>
                  <Card className={`transition-all group ${isPlatformApp ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-indigo-500/50 hover:shadow-md'}`} onClick={() => !isPlatformApp && handleApplyTier(2)}>
                    <CardHeader className="p-4 bg-muted/30 group-hover:bg-indigo-500/5">
                      <CardTitle className="text-sm">MVP Product</CardTitle>
                      <CardDescription className="text-xs">Database + operations.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-4 pt-4 border-t text-[10px] space-y-1 font-mono text-muted-foreground">
                      <p className="text-emerald-600">Includes Marketing</p>
                      <p className="text-emerald-600">+ data-objects</p>
                      <p className="text-emerald-600">+ operations</p>
                    </CardContent>
                  </Card>
                  <Card className={`transition-all group ${isPlatformApp ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-indigo-500/50 hover:shadow-md'}`} onClick={() => !isPlatformApp && handleApplyTier(3)}>
                    <CardHeader className="p-4 bg-muted/30 group-hover:bg-indigo-500/5">
                      <CardTitle className="text-sm">Live Platform</CardTitle>
                      <CardDescription className="text-xs">Full-scale architecture.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-4 pt-4 border-t text-[10px] space-y-1 font-mono text-muted-foreground">
                      <p className="text-emerald-600">Includes MVP</p>
                      <p className="text-emerald-600">+ intelligence</p>
                      <p className="text-emerald-600">+ automation</p>
                      <p className="text-emerald-600">+ ai-chat</p>
                    </CardContent>
                  </Card>
               </div>
             </div>

             <div className="bg-amber-50 dark:bg-amber-500/10 p-5 rounded-xl border border-amber-500/20 text-sm leading-relaxed">
               <h3 className="font-bold text-base mb-2 flex items-center gap-2 text-amber-700 dark:text-amber-500">
                  <Info className="w-5 h-5" /> Module State Granularity
               </h3>
               <p className="text-amber-800 dark:text-amber-200/80">
                  Toggling these modules bulk-modifies the router. You can expand a module and selectively disable individual nested pages without deactivating the broader capability.
               </p>
             </div>

             <div className="space-y-4">
               {experiences.map((experience: any) => {
                 const CAP_MAP: Record<string, string> = {
                   'CAP-001': 'identity',
                   'CAP-002': 'operations',
                   'CAP-003': 'data-objects',
                   'CAP-004': 'intelligence',
                   'CAP-005': 'automation',
                   'CAP-006': 'ai-chat',
                   'CAP-007': 'page-builder',
                   'CAP-008': 'developer-tools'
                 };
                 const dbKey = CAP_MAP[experience.capability_id] || experience.capability_id;
                 const isEnabled = currentApp.enabledModules?.[dbKey]?.enabled ?? false;
                 
                 const managedPages = experience.use_cases?.flatMap((uc: any) => uc.pages || []) || [];

                 return (
                   <Card key={experience.capability_id} className={`overflow-hidden transition-all duration-300 ${isEnabled ? 'border-emerald-500/30 ring-1 ring-emerald-500/20' : 'border-border/60 opacity-80'}`}>
                     <CardHeader className={`flex flex-row items-start justify-between space-y-0 pb-4 ${isEnabled ? 'bg-emerald-50 dark:bg-emerald-500/5' : 'bg-muted/30'}`}>
                       <div>
                         <CardTitle className="text-lg font-bold flex items-center gap-2">
                           <Layers className={`w-5 h-5 ${isEnabled ? 'text-emerald-500' : 'text-muted-foreground'}`} />
                           {experience.name}
                         </CardTitle>
                         <CardDescription className="mt-1">
                           {experience.description}
                         </CardDescription>
                         <div className="mt-3 flex gap-2">
                           <Badge variant="outline" className="font-mono text-[10px] bg-background">
                             {experience.capability_id}
                           </Badge>
                           <Badge variant="secondary" className="font-mono text-[10px] opacity-70">
                             {dbKey}
                           </Badge>
                         </div>
                       </div>
                       <div className="flex items-center gap-2">
                         {isPlatformApp && <Badge variant="secondary" className="text-[10px] font-mono">LOCKED</Badge>}
                         <Switch 
                           checked={isEnabled}
                           onCheckedChange={(val) => {
                             toggleMutation.mutate({ 
                               id: currentApp.id, 
                               moduleId: dbKey, 
                               enabled: val 
                             });
                           }}
                           disabled={toggleMutation.isPending || isPlatformApp}
                         />
                       </div>
                     </CardHeader>
                     {isEnabled && managedPages.length > 0 && (
                       <CardContent className="pt-4 border-t bg-background/50">
                         <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                           <Layout className="w-3 h-3" /> Managed Pages
                         </h4>
                         <div className="grid sm:grid-cols-2 gap-3">
                           {managedPages.map((page: any, idx: number) => {
                             const route = PAGE_ROUTE_MAP[page.page_id];
                             const isPageEnabled = currentApp.enabledModules?.[dbKey]?.pages?.[page.page_id] ?? true;
                             return (
                               <div key={idx} className={`flex items-start justify-between p-3 rounded-md bg-muted/50 border border-border/50 text-sm group transition-opacity ${isPageEnabled ? 'opacity-100' : 'opacity-60 grayscale'}`}>
                                 <div className="flex items-start gap-3 text-left">
                                   <Switch 
                                     className="mt-0.5 scale-75"
                                     checked={isPageEnabled}
                                     onCheckedChange={(val) => {
                                        togglePageMutation.mutate({
                                          id: currentApp.id,
                                          moduleId: dbKey,
                                          pageId: page.page_id,
                                          enabled: val
                                        });
                                     }}
                                     disabled={togglePageMutation.isPending || updateAppMutation.isPending}
                                   />
                                   <div>
                                     <p className={`font-medium ${isPageEnabled ? '' : 'line-through text-muted-foreground'}`}>{page.name}</p>
                                     <p className="text-xs text-muted-foreground mt-0.5">{page.page_id}</p>
                                   </div>
                                 </div>
                                 {route && isPageEnabled && (
                                   <Button size="sm" variant="ghost" asChild className="h-7 text-[10px] opacity-0 group-hover:opacity-100 transition-opacity">
                                     <Link to={route}>Launch <ExternalLink className="w-3 h-3 ml-1" /></Link>
                                   </Button>
                                 )}
                               </div>
                             );
                           })}
                         </div>
                       </CardContent>
                     )}
                   </Card>
                 );
               })}
             </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="icon" asChild className="mt-1">
          <Link to="/admin/settings"><ArrowLeft className="w-5 h-5" /></Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Application Registry</h1>
          <p className="text-muted-foreground mt-2">A read-only inventory representing the physical application core layers natively embedded within this system.</p>
        </div>
      </div>

      <div className="bg-indigo-50 dark:bg-indigo-500/10 p-5 rounded-xl border border-indigo-500/20 text-sm leading-relaxed mb-6">
        <h3 className="font-bold text-base mb-2 flex items-center gap-2">
           <Info className="w-5 h-5 text-indigo-500" /> System Topology
        </h3>
        <p>
           Select an application below to manage its structural bindings. You can toggle Foundation Modules directly from the <strong>Blueprint Architecture</strong> to dynamically control the capabilities exposed by the proxy routing engine.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mt-8">
        {applications?.map((app: any) => (
          <Card 
            key={app.id} 
            className="relative overflow-hidden group border-border cursor-pointer hover:border-indigo-500/50 hover:shadow-md transition-all"
            onClick={() => setSelectedApp(app)}
          >
            <div className="absolute top-0 w-full h-1 bg-gradient-to-r from-blue-500 to-indigo-500 opacity-80" />
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-xl font-bold font-mono group-hover:text-indigo-600 transition-colors">
                    <PlayCircle className="w-5 h-5 text-indigo-500" />
                    {app.name}
                  </CardTitle>
                  <CardDescription className="mt-2 text-sm">
                    {app.description || "Core Structural Frontend Template."}
                  </CardDescription>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Badge variant="outline" className={`font-mono tracking-widest text-[10px] ${app.appType === 'PLATFORM' ? 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20' : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'}`}>
                    {app.appType === 'PLATFORM' ? 'PLATFORM CORE' : 'DEPLOYED CORE'}
                  </Badge>
                  <Button variant="ghost" size="sm" className="h-6 text-xs text-muted-foreground group-hover:text-indigo-600">
                    Configure <ChevronRight className="w-3 h-3 ml-1" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="bg-muted/10 border-t p-6 pb-4">
              <div className="flex justify-between items-center text-xs text-muted-foreground">
                <span className="font-mono">ID: {app.id}</span>
                <span>{Object.keys(app.enabledModules || {}).filter(k => app.enabledModules[k]?.enabled).length} Modules Active</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
