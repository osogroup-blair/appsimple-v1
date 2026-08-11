import { useState } from "react";
import { Link } from "react-router-dom";
import { useDataModels } from "../api/data";
import { useTenants } from '../../tenants/api/tenants';
import { DataObjectCard } from "../components/data-object-card";
import { DataObjectListItem } from "../components/data-object-list-item";
import { Building2, Loader2, Database, AlertCircle, Search, Filter, Grid, List } from "lucide-react";
import { Card, CardTitle, CardDescription, Button, Input } from "@appsimple/ui";
import { useAuth } from '../../core/providers/auth-provider';

export function DataObjectsLibraryPage() {
  const { data: models, isLoading, isError } = useDataModels();
  const { data: tenantsData } = useTenants();
  const { user } = useAuth();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [filterApp, setFilterApp] = useState('ALL');
  const [viewMode, setViewMode] = useState<'GRID' | 'LIST'>('GRID');
  const [activeSwimlane, setActiveSwimlane] = useState<'FOUNDATION' | 'BUSINESS' | 'APP'>('FOUNDATION');
  
  if (isLoading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center h-full text-muted-foreground">
        <Loader2 className="w-8 h-8 animate-spin mb-4 text-[var(--primary)]" />
        <p>Syncing schemas from Gateway...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-12 flex flex-col items-center justify-center h-full text-destructive">
        <AlertCircle className="w-12 h-12 mb-4 opacity-50" />
        <h2 className="text-xl font-bold mb-2">Gateway Connection Failed</h2>
        <p className="text-sm opacity-80 max-w-sm text-center">Unable to fetch database topologies. Please ensure the API Gateway and Postgres are fully connected.</p>
      </div>
    );
  }

  const hasAdminAll = user?.permissions?.includes('admin:all');
  
  const accessibleModels = models?.filter((modelObj: any) => {
    if (modelObj.name.startsWith('$')) return false;

    // Filter down physical UI swimlanes
    if (modelObj.taxonomyCategory !== activeSwimlane) return false;

    // Unified Multi-Dimensional Search (Name, Tags, Scope)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const tags: string[] = modelObj.tags || modelObj.metadata?.tags || [];
      const apps: string[] = modelObj.apps || modelObj.metadata?.apps || [];
      const name: string = modelObj.name.toLowerCase();

      const matchName = name.includes(q);
      const matchTag = tags.some((t: string) => t.toLowerCase().includes(q));
      const matchApp = apps.some((a: string) => a.toLowerCase().includes(q));

      if (!matchName && !matchTag && !matchApp) return false;
    }

    // Filter by App
    if (filterApp !== 'ALL') {
      const apps: string[] = modelObj.apps || modelObj.metadata?.apps || [];
      if (!apps.includes(filterApp) && !apps.includes('ALL')) return false;
    }

    if (hasAdminAll) return true;
    if (user?.permissions?.includes(`read:data:${modelObj.name}`)) return true;
    if (modelObj.apps && modelObj.apps.length > 0) {
      if (modelObj.apps.includes('ALL')) return true;
      return modelObj.apps.some((app: string) => user?.permissions?.includes(`access:app:${app}`));
    }
    return false;
  }) || [];

  const providersCount = new Set(accessibleModels.flatMap((m: any) => m.apps || [])).size || 1;

  return (
    <div className="flex flex-col h-full bg-background/50" data-testid="page-data-library">
      <div className="px-8 py-8 border-b bg-card">
        <div className="flex items-start justify-between">
          <div className="w-full">
            <h1 className="text-3xl font-bold tracking-tight mb-2">
              Data & Schema Library
            </h1>
            <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed mb-6">
              Manage all database topologies operating across the platform, strictly segmented by scope and mutability.
              <br />
              <strong className="text-foreground font-semibold px-1">{accessibleModels.length} map layers active</strong> physically bound to {providersCount} cloud applications.
            </p>

            <div className="flex bg-muted/40 p-1 border rounded-lg w-fit shadow-inner">
              <button 
                onClick={() => setActiveSwimlane('FOUNDATION')}
                className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors ${activeSwimlane === 'FOUNDATION' ? 'bg-background shadow font-bold text-indigo-700' : 'text-muted-foreground hover:text-foreground'}`}
              >
                Foundational Primitives
              </button>
              <button 
                onClick={() => setActiveSwimlane('BUSINESS')}
                className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors ${activeSwimlane === 'BUSINESS' ? 'bg-background shadow font-bold text-indigo-700' : 'text-muted-foreground hover:text-foreground'}`}
              >
                Platform Business Objects
              </button>
              <button 
                onClick={() => setActiveSwimlane('APP')}
                className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors ${activeSwimlane === 'APP' ? 'bg-background shadow font-bold text-indigo-700' : 'text-muted-foreground hover:text-foreground'}`}
              >
                Dynamic App Objects
              </button>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative w-64 shadow-sm">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input 
                data-testid="input-library-search"
                placeholder="Search names, scopes, or tags..." 
                className="pl-9 h-9 border bg-background" 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="relative flex items-center bg-background border rounded-md px-3 h-9 shadow-sm focus-within:ring-1 focus-within:ring-ring">
              <Filter className="w-4 h-4 text-muted-foreground mr-2 shrink-0" />
              <select 
                data-testid="select-library-app"
                className="bg-transparent text-sm w-36 outline-none cursor-pointer placeholder:text-muted-foreground"
                value={filterApp}
                onChange={e => setFilterApp(e.target.value)}
              >
                <option value="ALL">All Applications</option>
                {(tenantsData || []).map((tenant: any) => (
                  <option key={tenant.id} value={tenant.name}>{tenant.name}</option>
                ))}
              </select>
            </div>
            <div className="flex bg-muted/50 rounded-lg p-1 border shadow-sm shrink-0 items-center justify-center">
              <button 
                onClick={() => setViewMode('GRID')}
                className={`p-1.5 rounded-md transition-all ${viewMode === 'GRID' ? 'bg-background shadow-sm text-indigo-600 dark:text-indigo-400 font-bold' : 'text-muted-foreground hover:text-foreground hover:bg-muted/80'}`}
                title="Grid View"
              >
                <Grid className="w-4 h-4" />
              </button>
              <button 
                onClick={() => setViewMode('LIST')}
                className={`p-1.5 rounded-md transition-all ${viewMode === 'LIST' ? 'bg-background shadow-sm text-indigo-600 dark:text-indigo-400 font-bold' : 'text-muted-foreground hover:text-foreground hover:bg-muted/80'}`}
                title="List View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
            <Button className="bg-slate-800 hover:bg-slate-700 text-white shadow-sm flex items-center gap-2 h-9 ml-2 shrink-0" data-testid="btn-create-model">
              <Database className="w-4 h-4" />
              Register New 
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-8 relative">
        
        {viewMode === 'GRID' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 mb-8">
            {accessibleModels.map((model: any) => (
                <DataObjectCard 
                 key={model.name}
                 name={model.name}
                 fieldCount={model.fields?.length || Object.keys(model.fields || {}).length || 0}
                 apps={model.apps || model.metadata?.apps || []}
                 tags={model.tags || model.metadata?.tags || []}
                 isFoundation={model.isFoundation || model.metadata?.isFoundation || false}
                 status={model.isFoundation || model.metadata?.isFoundation ? "ACTIVE" : "DRAFT"}
                 description={model.description || model.metadata?.description}
               />
            ))}

            {/* Extend Schema Action Card */}
            {activeSwimlane === 'APP' && (
              <Card className="flex flex-col items-center justify-center text-center p-8 border-dashed border-2 hover:border-solid hover:border-slate-300 dark:hover:border-slate-700 bg-muted/10 transition-all shadow-none h-[256px]">
                <div className="w-20 h-20 mb-4 relative opacity-20 group-hover:opacity-40 transition-opacity">
                  <Building2 className="w-full h-full text-zinc-900 dark:text-zinc-50" />
                </div>
                <CardTitle className="mb-2 text-lg">Extend Dynamic Schema</CardTitle>
                <CardDescription className="max-w-xs mx-auto mb-5 leading-relaxed text-xs">
                  Visually configure application-specific databases and deploy structural mappings seamlessly without disrupting core infrastructure.
                </CardDescription>
                <Link to="/admin/data/schema">
                  <Button variant="outline" className="uppercase tracking-widest text-[10px] items-center h-8 font-bold w-full min-w-[160px] bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:border-emerald-800 dark:text-emerald-400">
                    Launch App Studio
                  </Button>
                </Link>
              </Card>
            )}
          </div>
        ) : (
          <div className="flex flex-col w-full max-w-6xl mx-auto pb-32">
            {accessibleModels.length === 0 && (
              <div className="text-center p-12 mt-12 text-muted-foreground border border-dashed rounded-xl bg-muted/10">No models active within the {activeSwimlane} category scope matching your query parameters.</div>
            )}
            {accessibleModels.map((model: any) => (
                <DataObjectListItem 
                 key={model.name}
                 name={model.name}
                 fieldCount={model.fields?.length || Object.keys(model.fields || {}).length || 0}
                 apps={model.apps || model.metadata?.apps || []}
                 tags={model.tags || model.metadata?.tags || []}
                 isFoundation={model.isFoundation || model.metadata?.isFoundation || false}
                 status={model.isFoundation || model.metadata?.isFoundation ? "ACTIVE" : "DRAFT"}
                 description={model.description || model.metadata?.description}
               />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
