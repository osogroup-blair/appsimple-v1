import { Outlet, useParams, useLocation, Link, useNavigate } from 'react-router-dom';
import { Database, LayoutTemplate, Settings2, ArrowLeft, RefreshCw } from 'lucide-react';
import { Button } from '@appsimple/ui';
import { useSchemaModels } from '../../developer-tools/api-docs/api/schema';

export function DataObjectLayout() {
  const { modelName } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { data: schemaData } = useSchemaModels();
  
  // Directly index the array payload rather than expecting a wrapped `{ models: [] }` envelope natively.
  const modelSchema = (schemaData as any[])?.find((m: any) => m.name === modelName);

  const tabs = [
    { label: 'Object Metadata', path: 'metadata', icon: <Settings2 className="w-4 h-4" /> },
    { label: 'Integrations & Sync', path: 'sync', icon: <RefreshCw className="w-4 h-4" /> },
    { label: 'Data Entries', path: 'entries', icon: <Database className="w-4 h-4" /> },
    { label: 'Schema Editor', path: 'schema', icon: <LayoutTemplate className="w-4 h-4" /> }
  ];

  const currentTab = location.pathname.split('/').pop();

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      {/* Universal Object Header */}
      <div className="bg-card border-b px-8 py-4 shrink-0 shadow-sm relative z-10 flex flex-col xl:flex-row justify-between xl:items-end gap-4">
        <div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/admin/data')} className="text-muted-foreground gap-2 mb-4 -ml-2 hover:bg-muted/50">
             <ArrowLeft className="w-4 h-4" /> Returns to Objects Library
          </Button>
          <div className="flex items-center gap-2 mb-1">
             <span className="text-xs uppercase tracking-widest font-bold text-muted-foreground">Active Database Object</span>
             {modelSchema?.metadata?.isFoundation && (
               <span className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[9px] px-2 py-0.5 rounded-full font-bold tracking-widest uppercase">System Core</span>
             )}
          </div>
          <h1 className="text-3xl font-bold">{modelName}</h1>
        </div>
        
        {/* Navigation Tabs and Global Context Portals */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-1 bg-muted/30 p-1.5 rounded-xl border">
             {tabs.map((tab) => {
               const isActive = currentTab === tab.path;
               return (
                 <Link
                   key={tab.path}
                   to={tab.path}
                   className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                     isActive 
                       ? 'bg-background text-foreground shadow-sm ring-1 ring-border shadow-black/5' 
                       : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                   }`}
                 >
                   {tab.icon} {tab.label}
                 </Link>
               );
             })}
          </div>
          
          <div id="data-action-portal" className="flex items-center gap-2 empty:hidden"></div>
        </div>
      </div>

      {/* Embedded Application View (DataGrid / Modeler / Metadata) */}
      <div className="flex-1 overflow-hidden relative">
        <Outlet />
      </div>
    </div>
  );
}
