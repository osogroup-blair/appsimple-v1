import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useSchemaModels } from '../../developer-tools/api-docs/api/schema';
import { useApplications } from '../../settings/api/applications';
import { useConnections } from '../../settings/api/connections';
import { Button, Input, Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, Checkbox, Label } from '@appsimple/ui';
import { Save, Tags, Globe, Shield, Loader2, HelpCircle, Settings2, Database, Network } from 'lucide-react';
import { toast } from 'sonner';

export function DataMetadataPage() {
  const { modelName } = useParams();
  const { data: schemaData, isLoading: schemaLoading } = useSchemaModels();
  const { data: applicationsData } = useApplications();
  const { data: connectionsData } = useConnections();
  const queryClient = useQueryClient();
  const [isSaving, setIsSaving] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  // Safely extract from the raw array directly since schema bypasses the .models envelope
  const modelMeta = (schemaData as any[])?.find((m: any) => m.name === modelName)?.metadata;

  const [form, setForm] = useState({
    description: '',
    ownerTeam: '',
    apps: [] as string[],
    systemTags: [] as string[],
    isFoundation: false,
    dataSourceId: ''
  });
  
  const [tagInput, setTagInput] = useState('');

  // Sync state cleanly when React Query finishes local payload hydration
  useEffect(() => {
    if (modelMeta) {
      setForm({
        description: modelMeta.description || '',
        ownerTeam: modelMeta.ownerTeam || '',
        apps: modelMeta.apps || [],
        systemTags: modelMeta.tags || [],
        isFoundation: !!modelMeta.isFoundation,
        dataSourceId: modelMeta.dataSourceId || ''
      });
    }
  }, [modelMeta]);

  const toggleApp = (app: string) => {
    if (app === 'ALL') {
      setForm(prev => ({ ...prev, apps: prev.apps.includes('ALL') ? [] : ['ALL'] }));
      return;
    }
    setForm(prev => ({
      ...prev,
      apps: prev.apps.includes(app) ? prev.apps.filter(a => a !== app) : [...prev.apps, app]
    }));
  };

  const addTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      if (!form.systemTags.includes(tagInput.trim())) {
        setForm(prev => ({ ...prev, systemTags: [...prev.systemTags, tagInput.trim()] }));
      }
      setTagInput('');
    }
  };

  const removeTag = (tag: string) => {
    setForm(prev => ({ ...prev, systemTags: prev.systemTags.filter(t => t !== tag) }));
  };

  const handleSave = async () => {
    if (!modelName) return;
    setIsSaving(true);
    try {
      const response = await fetch(`/api/admin/data/metadata/${modelName}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-app-source': 'admin-app',
          'X-App-Source': 'admin-app',
          'Authorization': `Bearer ${localStorage.getItem('admin-token')}`
        },
        body: JSON.stringify({ ...form, dataSourceId: form.dataSourceId || null })
      });
      const result = await response.json();
      if (!result.success) throw new Error(result.error);
      
      await queryClient.invalidateQueries({ queryKey: ['admin-models-schema'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-data-models'] });
      
      toast.success('Metadata telemetry saved sequentially to foundational databases.');
    } catch (err: any) {
      toast.error(err.message || 'Failed to sync metadata overlays');
    } finally {
      setIsSaving(false);
    }
  };

  if (schemaLoading) return <div className="p-12 text-muted-foreground flex items-center gap-2"><Loader2 className="w-5 h-5 animate-spin" /> Gathering architectural abstractions...</div>;

  return (
    <>
    <div className="h-full overflow-y-auto bg-muted/10 p-8 xl:p-12">
      <div className="max-w-4xl mx-auto space-y-8 pb-32">
        <div className="flex items-center justify-between pb-6 border-b">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Settings2 className="w-6 h-6 text-indigo-500" /> 
              Database Telemetry Settings
              <Button variant="ghost" size="sm" onClick={() => setShowHelp(true)} className="ml-3 h-8 hover:bg-indigo-50 text-indigo-600 bg-indigo-50/50">
                <HelpCircle className="w-4 h-4 mr-1.5" /> What does this page do?
              </Button>
            </h2>
            <p className="text-sm text-muted-foreground mt-1">Configure foundational ecosystem parameters for this specific Object Matrix.</p>
          </div>
          <Button onClick={handleSave} disabled={isSaving} className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white min-w-[140px] shadow-sm">
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Commit Properties
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Main Context Card */}
          <div className="bg-card border rounded-2xl p-6 shadow-sm space-y-6">
            <h3 className="font-bold flex items-center gap-2 text-foreground/80 border-b pb-4"><Globe className="w-5 h-5" /> Abstract Contextualization</h3>
            
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-widest font-bold text-muted-foreground">Architectural Purpose (Description)</label>
              <textarea 
                value={form.description}
                onChange={e => setForm(p => ({...p, description: e.target.value}))}
                className="w-full flex min-h-[120px] rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                placeholder="Explain what this database model solves, where it is used, and any structural gotchas developers need to know..."
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs uppercase tracking-widest font-bold text-muted-foreground">Internal Owner Team</label>
              <Input 
                value={form.ownerTeam}
                onChange={e => setForm(p => ({...p, ownerTeam: e.target.value}))}
                placeholder="e.g. Identity Architecture Squad"
                className="font-semibold"
              />
            </div>

            <div className="space-y-4 pt-4 border-t border-border mt-4">
              <label className="flex items-center justify-between p-4 border rounded-xl hover:bg-muted/30 cursor-pointer transition-colors border-amber-200 dark:border-amber-800 bg-amber-50/30 dark:bg-amber-900/10">
                <div className="flex flex-col gap-1 pr-6">
                  <span className="font-semibold text-sm text-amber-900 dark:text-amber-300 flex items-center gap-2">
                    <Database className="w-4 h-4" /> Core Foundational Object
                  </span>
                  <span className="text-xs text-muted-foreground leading-relaxed">Marking this true designates the schema as a critical core primitive required to run all foundational offerings for the platform. Custom platforms build upon these organically.</span>
                </div>
                <input 
                  type="checkbox" 
                  checked={form.isFoundation}
                  onChange={(e) => setForm(p => ({...p, isFoundation: e.target.checked}))}
                  className="w-5 h-5 rounded border-amber-300 text-amber-600 focus:ring-amber-600 shrink-0 focus:ring-offset-background"
                />
              </label>

              <div className="space-y-3 pt-6 border-t border-border mt-4">
                <label className="text-xs uppercase tracking-widest font-bold text-muted-foreground flex items-center gap-2"><Network className="w-3.5 h-3.5" /> Logical Storage Engine (Source of Truth)</label>
                <select
                  value={form.dataSourceId}
                  onChange={e => setForm(p => ({...p, dataSourceId: e.target.value}))}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">⚙️ Primary Database (Foundational Data)</option>
                  {(connectionsData || []).map((conn: any) => (
                    <option key={conn.id} value={conn.id}>
                      🔌 {conn.name} ({conn.engine})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-muted-foreground">Select a physical database cluster registered in the Connection Hub to orchestrate absolute isolation routing dynamically for this specific Data Object.</p>
              </div>
            </div>
          </div>

          {/* Boundaries & Labels Card */}
          <div className="space-y-8">
             <div className="bg-card border rounded-2xl p-6 shadow-sm space-y-6">
               <h3 className="font-bold flex items-center gap-2 text-foreground/80 border-b pb-4"><Shield className="w-5 h-5 text-emerald-500" /> API Scope Boundaries</h3>
               <p className="text-xs text-muted-foreground -mt-3">These toggles fundamentally lock the REST and GQL layers from exposing this schema contextually across different Client frontend environments.</p>

               <div className="space-y-3 pt-2">
                 {/* Universal ALL Toggle */}
                 <label className="flex items-center justify-between p-3 border rounded-xl hover:bg-muted/30 cursor-pointer transition-colors border-indigo-200 dark:border-indigo-800 bg-indigo-50/30 dark:bg-indigo-900/10">
                   <div className="flex items-center gap-3">
                     <input 
                       type="checkbox" 
                       checked={form.apps.includes('ALL')}
                       onChange={() => toggleApp('ALL')}
                       className="w-5 h-5 rounded border-indigo-300 text-indigo-600 focus:ring-indigo-600 focus:ring-offset-background"
                     />
                     <span className="font-semibold text-sm text-indigo-900 dark:text-indigo-300">Grant Universal Access (ALL)</span>
                   </div>
                   {form.apps.includes('ALL') && <span className="text-[10px] font-bold text-indigo-600 bg-indigo-500/10 px-2 py-1 rounded-sm tracking-widest uppercase">Unrestricted</span>}
                 </label>
               </div>

                <div className="space-y-4">
            <h3 className="text-sm font-medium">Data Boundary Exposure</h3>
            <div className="space-y-2">
              {applicationsData?.map((app: any) => (
                <div key={app.id} className="flex items-center space-x-2">
                  <Checkbox 
                    id={`app-${app.id}`} 
                    checked={form.apps.includes(app.id)}
                    onCheckedChange={(checked: boolean | string) => {
                      if (checked) {
                        setForm(prev => ({ ...prev, apps: [...prev.apps, app.id] }));
                      } else {
                        setForm(prev => ({ ...prev, apps: prev.apps.filter(appId => appId !== app.id) }));
                      }
                    }}
                  />
                  <Label htmlFor={`app-${app.id}`}>{app.name}</Label>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Selecting Applications explicitly maps this object's accessibility profile. Tenants inherit access structurally through their active Application Subscriptions.
            </p>
          </div>
             </div>

             <div className="bg-card border rounded-2xl p-6 shadow-sm space-y-6">
                <h3 className="font-bold flex items-center gap-2 text-foreground/80 border-b pb-4"><Tags className="w-5 h-5 text-amber-500" /> Global Ecosystem Tags</h3>
                
                <div className="space-y-2">
                   <Input 
                     value={tagInput}
                     onChange={e => setTagInput(e.target.value)}
                     onKeyDown={addTag}
                     placeholder="Type a meta label and press Enter (e.g. Legacy_Cron_Processor)"
                   />
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                   {form.systemTags.length === 0 && <div className="text-xs italic text-muted-foreground">No structural tags indexed for this schema.</div>}
                   {form.systemTags.map(tag => (
                     <span key={tag} className="flex items-center gap-1.5 bg-background border px-3 py-1.5 rounded-full text-xs font-semibold shadow-sm">
                       {tag}
                       <button onClick={() => removeTag(tag)} className="w-4 h-4 rounded-full flex items-center justify-center bg-muted hover:bg-destructive hover:text-white transition-colors">&times;</button>
                     </span>
                   ))}
                </div>
             </div>
          </div>

        </div>
      </div>
        <Sheet open={showHelp} onOpenChange={setShowHelp}>
          <SheetContent className="sm:max-w-[500px] w-[90vw] overflow-y-auto">
            <SheetHeader className="mb-6">
              <SheetTitle className="text-2xl flex items-center gap-2"><HelpCircle className="w-6 h-6 text-indigo-500" /> Metadata Architecture Guide</SheetTitle>
              <SheetDescription>
                Understanding how telemetry metadata configures native constraints locally.
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-8">
              <div className="space-y-2">
                <h4 className="font-bold text-sm tracking-widest uppercase flex items-center gap-2 text-foreground/80"><Globe className="w-4 h-4" /> Architectural Purpose</h4>
                <p className="text-sm text-muted-foreground">Acts as localized documentation for engineers determining what a schema dictates logically.</p>
                <div className="bg-muted/50 border rounded p-3 text-xs font-mono">
                  <strong>Example:</strong> "This maps JWT profiles directly to the POS systems. Do not delete without consulting security."
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-sm tracking-widest uppercase flex items-center gap-2 text-foreground/80"><Settings2 className="w-4 h-4" /> Internal Owner Team</h4>
                <p className="text-sm text-muted-foreground">Assigns accountability within the organization mapping directly to Slack or Jira routes.</p>
                <div className="bg-muted/50 border rounded p-3 text-xs font-mono">
                  <strong>Example:</strong> "Core Payments Squad" or "#dev-platform-team"
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-sm tracking-widest uppercase flex items-center gap-2 text-foreground/80"><Shield className="w-4 h-4 text-emerald-500" /> API Scope Boundaries</h4>
                <p className="text-sm text-muted-foreground">A profound Zero-Trust physical firewall. If a frontend client tries to query this database, but it isn't listed here explicitly, the API Gateway immediately kills the request (`403 Forbidden`) regardless of JWT permissions.</p>
                <div className="bg-muted/50 border rounded p-3 text-xs font-mono border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-900/10">
                  <strong>Example:</strong> By assigning ONLY `admin-app`, the `customer-app` is physically isolated from accessing these tables. Selecting `ALL` bypasses this barrier safely for universal primitives.
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-sm tracking-widest uppercase flex items-center gap-2 text-foreground/80"><Tags className="w-4 h-4 text-amber-500" /> Global Ecosystem Tags</h4>
                <p className="text-sm text-muted-foreground">Machine-readable labels orchestrating dynamic sorting across the Library grid. Useful for macro architectural migrations.</p>
                <div className="bg-muted/50 border rounded p-3 text-xs font-mono border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-900/10">
                  <strong>Example:</strong> `PCI_Compliant`, `Legacy_Cron_Processor`, `V1_Migration_Candidate`
                </div>
              </div>
            </div>
          </SheetContent>
        </Sheet>
    </div>
    </>
  );
}
