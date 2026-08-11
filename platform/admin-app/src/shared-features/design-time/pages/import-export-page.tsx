import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Textarea, Tabs, TabsList, TabsTrigger, TabsContent } from '@appsimple/ui';
import { Upload, Download, FileJson, ArrowLeft, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useBlueprintStore } from '../store/blueprint-store';
import { useState } from 'react';
import { toast } from 'sonner';
import { importBlueprint, createBlueprint } from '../api/blueprint-api';
import { useAuth } from '../../core/providers/auth-provider';

export function ImportExportPage() {
  const project = useBlueprintStore(state => state.project);
  const loadProject = useBlueprintStore(state => state.loadProject);
  const activeBlueprintId = useBlueprintStore(state => state.activeBlueprintId);
  const loadFromApi = useBlueprintStore(state => state.loadFromApi);
  const { token } = useAuth();
  const [importJson, setImportJson] = useState('');
  const [isImporting, setIsImporting] = useState(false);

  const handleImport = async () => {
    try {
      const parsed = JSON.parse(importJson);
      
      // Structural boundary check
      if (!parsed.project_id || !parsed.project_name || !parsed.metadata?.version) {
        throw new Error("Missing Core Metadata (project_id, project_name, metadata.version).");
      }
      if (!parsed.strategy || !parsed.architecture || !parsed.solution_intent) {
        throw new Error("Missing Critical Layers (strategy, architecture, solution_intent).");
      }

      setIsImporting(true);
      if (token) {
        // Persist to the active network backend
        let targetId = activeBlueprintId;
        if (!targetId) {
           const appName = window.location.pathname.includes('/admin') ? 'admin-app' : 'simple-app';
           const newBp = await createBlueprint(token, { applicationId: appName, name: parsed.project_name || 'Imported Blueprint' });
           targetId = newBp.id;
        }
        await importBlueprint(token, targetId, parsed);
        await loadFromApi(targetId, token);
        toast.success("Blueprint successfully injected into network state.");
      } else {
        // Just offline memory
        loadProject(parsed);
        toast.success("Blueprint successfully injected into local offline state.");
      }
      setImportJson('');
    } catch (e: any) {
      toast.error(`Import failed: ${e.message}`, { duration: 6000 });
    } finally {
      setIsImporting(false);
    }
  };

  const handleExport = () => {
    if (!project) return toast.error("No blueprint in state");
    const jsonStr = JSON.stringify(project, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `blueprint-${project.metadata.version}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-24 px-4 md:px-8" data-testid="page-blueprint-io">
      <div className="flex items-center gap-4">
         <Button variant="ghost" size="icon" asChild>
            <Link to="/admin/design-time"><ArrowLeft className="w-5 h-5" /></Link>
         </Button>
         <div>
           <h1 className="text-3xl font-bold tracking-tight font-mono text-indigo-500">I/O Payload Manager</h1>
           <p className="text-muted-foreground text-sm">Transfer canonical structural blueprints across domain environments.</p>
         </div>
      </div>

      <Tabs defaultValue="export" className="w-full mt-8">
        <TabsList className="bg-muted/50 p-1 w-full justify-start rounded-lg h-12 border">
          <TabsTrigger value="export" className="data-[state=active]:bg-background rounded-md px-6 gap-2">
            <Download className="w-4 h-4" /> Export Payload
          </TabsTrigger>
          <TabsTrigger value="import" className="data-[state=active]:bg-background rounded-md px-6 gap-2">
             <Upload className="w-4 h-4" /> Inject Payload
          </TabsTrigger>
        </TabsList>

        <TabsContent value="export" className="mt-6">
           <Card>
              <CardHeader>
                 <CardTitle className="flex flex-row items-center gap-2"><FileJson className="w-5 h-5 text-indigo-500" /> JSON Compiler</CardTitle>
                 <CardDescription>Compile the active design-time memory footprint into a deterministic JSON manifest.</CardDescription>
              </CardHeader>
              <CardContent>
                 <div className="bg-muted p-4 rounded-md font-mono text-xs overflow-auto max-h-[300px] mb-6 border">
                    {project ? JSON.stringify(project, null, 2) : "// No Blueprint initialized in local state."}
                 </div>
                 <Button onClick={handleExport} disabled={!project} className="bg-indigo-600 hover:bg-indigo-700 w-full font-semibold h-11">
                    <Download className="w-4 h-4 mr-2" /> Download Canonical Blueprint
                 </Button>
              </CardContent>
           </Card>
        </TabsContent>

        <TabsContent value="import" className="mt-6">
           <Card>
              <CardHeader>
                 <CardTitle className="flex flex-row items-center gap-2"><Upload className="w-5 h-5 text-indigo-500" /> Overwrite State</CardTitle>
                 <CardDescription>Paste raw DesignTimeProject JSON to forcefully overwrite local isolation boundaries. This cannot be undone.</CardDescription>
              </CardHeader>
              <CardContent>
                 <Textarea 
                   placeholder="Paste JSON payload directly here..." 
                   className="font-mono text-xs min-h-[300px] bg-muted/30"
                   value={importJson}
                   onChange={e => setImportJson(e.target.value)}
                 />
                 <Button onClick={handleImport} disabled={!importJson || isImporting} className="bg-indigo-600 hover:bg-indigo-700 w-full font-semibold h-11 mt-6">
                    {isImporting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />} Execute Injection
                 </Button>
              </CardContent>
           </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
