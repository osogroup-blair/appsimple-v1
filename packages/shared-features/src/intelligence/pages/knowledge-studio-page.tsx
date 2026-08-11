import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Switch, Tabs, TabsList, TabsTrigger, TabsContent, Input, Textarea } from '@appsimple/ui';
import { Database, Zap, RefreshCw, FileText, Code2, Plus, Trash2, Upload, Settings } from 'lucide-react';
import { toast } from 'sonner';

interface ModelStatus {
  name: string;
  isEnabled: boolean;
  recordCount: number;
  chunkCount: number;
}

interface KnowledgeDoc {
  id: string;
  title: string;
  sourceType: string;
  isIndexed: boolean;
  createdAt: string;
}

export function KnowledgeStudioPage() {
  const [models, setModels] = useState<ModelStatus[]>([]);
  const [docs, setDocs] = useState<KnowledgeDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingModels, setSyncingModels] = useState<Record<string, { current: number; total: number }>>({});
  
  // Document Creator State
  const [docTitle, setDocTitle] = useState('');
  const [docContent, setDocContent] = useState('');
  const [creatingDoc, setCreatingDoc] = useState(false);


  const [codebasePath, setCodebasePath] = useState('');

  // Settings State
  const [availableProviders, setAvailableProviders] = useState<{provider: string, label: string}[]>([]);
  const [activeEmbeddingProvider, setActiveEmbeddingProvider] = useState<string | null>(null);

  useEffect(() => {
    fetchStatus();
    fetchDocs();
    fetchProviders();

    const pollInterval = setInterval(() => {
      if (Object.keys(syncingModels).length > 0) {
        fetchStatus(false);
      }
    }, 5000);

    return () => clearInterval(pollInterval);
  }, [syncingModels]);

  const fetchStatus = async (showLoad = true) => {
    if (showLoad) setLoading(true);
    try {
      const res = await fetch('/api/knowledge/status');
      if (res.ok) {
        const json = await res.json();
        setModels(json.data || []);
      }
    } catch (e) {
      console.error("Failed to fetch knowledge status", e);
    } finally {
      if (showLoad) setLoading(false);
    }
  };

  const fetchDocs = async () => {
    try {
      const res = await fetch('/api/knowledge/documents');
      if (res.ok) {
        const json = await res.json();
        setDocs(json.data || []);
      }
    } catch (e) {
       console.error("Failed to fetch docs", e);
    }
  };

  const fetchProviders = async () => {
    try {
      // 1. Fetch all globally active providers
      const res = await fetch('/api/ai/config/providers');
      if (res.ok) {
        const json = await res.json();
        setAvailableProviders(json.map((p: any) => ({ provider: p.provider, label: p.dropdownLabel || p.provider })));
      }
      
      // 2. Fetch the specifically selected embedding provider
      const embedRes = await fetch('/api/knowledge/embedding-provider');
      if (embedRes.ok) {
        const json = await embedRes.json();
        setActiveEmbeddingProvider(json.provider);
      }
    } catch (e) {
      console.error("Failed to fetch settings", e);
    }
  };

  const saveEmbeddingProvider = async (provider: string) => {
    try {
      const res = await fetch('/api/knowledge/embedding-provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider })
      });
      if (!res.ok) throw new Error("Failed to save provider");
      setActiveEmbeddingProvider(provider);
      toast.success(`Embedding engine updated to ${provider || 'None'}`);
    } catch (e) {
      toast.error("Failed to save embedding configuration");
    }
  };

  const toggleModel = async (modelName: string, isEnabled: boolean) => {
    try {
      setModels(prev => prev.map(m => m.name === modelName ? { ...m, isEnabled } : m));
      const res = await fetch('/api/knowledge/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modelName, isEnabled })
      });
      if (!res.ok) throw new Error("Failed to save configuration");
      toast.success(`${modelName} indexing ${isEnabled ? 'enabled' : 'disabled'}`);
    } catch (e) {
      setModels(prev => prev.map(m => m.name === modelName ? { ...m, isEnabled: !isEnabled } : m));
      toast.error("Failed to update index configuration");
    }
  };

  const triggerSync = async (modelName: string) => {
    try {
      setSyncingModels(prev => ({ ...prev, [modelName]: { current: 0, total: 100 } }));
      toast.info(`Force Sync requested for ${modelName}`);
      const res = await fetch(`/api/knowledge/sync/${modelName}`, { method: 'POST' });
      if (!res.ok) throw new Error("Failed to trigger sync");
    } catch (e) {
      setSyncingModels(prev => {
        const next = {...prev};
        delete next[modelName];
        return next;
      });
      toast.error(`Failed to trigger sync for ${modelName}`);
    }
  };

  const handleCreateDoc = async () => {
    if (!docTitle.trim() || !docContent.trim()) {
      return toast.error("Title and content are required");
    }
    
    setCreatingDoc(true);
    try {
      const res = await fetch('/api/knowledge/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: docTitle, sourceType: 'MARKDOWN', content: docContent })
      });
      if (!res.ok) throw new Error("Failed to create document");
      toast.success("Document created & indexing started!");
      setDocTitle('');
      setDocContent('');
      fetchDocs();
    } catch (e) {
      toast.error("Failed to create document");
    } finally {
      setCreatingDoc(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      try {
        const res = await fetch('/api/knowledge/documents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: file.name, sourceType: 'UPLOAD', content: text })
        });
        if (!res.ok) throw new Error("Failed to upload");
        toast.success(`${file.name} uploaded and indexing started!`);
        fetchDocs();
      } catch (err) {
        toast.error("Failed to upload document");
      }
    };
    reader.readAsText(file);
  };

  const handleIndexCodebase = async () => {
    if (!codebasePath.trim()) return toast.error("Path is required");
    try {
      const title = codebasePath.split('/').pop() || codebasePath;
      const res = await fetch('/api/knowledge/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, sourceType: 'CODEBASE', filePath: codebasePath })
      });
      if (!res.ok) throw new Error("Failed to index codebase file");
      toast.success("Codebase file registered for indexing!");
      setCodebasePath('');
      fetchDocs();
    } catch (e) {
      toast.error("Failed to index codebase file. Ensure the path is correct.");
    }
  };

  const handleDeleteDoc = async (id: string) => {
    try {
      const res = await fetch(`/api/knowledge/documents/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error("Failed to delete document");
      toast.success("Document deleted");
      fetchDocs();
    } catch (e) {
      toast.error("Failed to delete document");
    }
  };

  const totalChunks = models.reduce((acc, curr) => acc + curr.chunkCount, 0);
  const activeModels = models.filter(m => m.isEnabled).length;

  return (
    <div className="flex-1 p-8 overflow-auto max-w-7xl mx-auto w-full">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Knowledge Studio</h1>
          <p className="text-muted-foreground mt-1 text-sm">Monitor and control the enterprise Retrieval-Augmented Generation (RAG) vector pipelines.</p>
        </div>
        <div className="flex items-center gap-4 bg-muted/30 p-2 px-4 border rounded-lg shadow-sm">
           <div className="text-center">
             <div className="text-2xl font-bold text-emerald-500">{activeModels}</div>
             <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Active DBs</div>
           </div>
           <div className="w-[1px] h-8 bg-zinc-200 dark:bg-zinc-800 mx-2" />
           <div className="text-center">
             <div className="text-2xl font-bold text-blue-500">{docs.length}</div>
             <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Documents</div>
           </div>
           <div className="w-[1px] h-8 bg-zinc-200 dark:bg-zinc-800 mx-2" />
           <div className="text-center">
             <div className="text-2xl font-bold text-indigo-500">{totalChunks.toLocaleString()}</div>
             <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Vectors</div>
           </div>
        </div>
      </div>

      <Tabs defaultValue="databases" className="w-full">
        <TabsList className="mb-6 grid grid-cols-4 max-w-3xl bg-muted/50 p-1 rounded-lg">
          <TabsTrigger value="databases" className="flex items-center gap-2 py-2 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md transition-all"><Database className="w-4 h-4" /> Relational Databases</TabsTrigger>
          <TabsTrigger value="documents" className="flex items-center gap-2 py-2 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md transition-all"><FileText className="w-4 h-4" /> Document Library</TabsTrigger>
          <TabsTrigger value="codebase" className="flex items-center gap-2 py-2 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md transition-all"><Code2 className="w-4 h-4" /> Codebase Sync</TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2 py-2 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md transition-all"><Settings className="w-4 h-4" /> Provider Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="databases" className="mt-0">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {loading ? (
              <div className="col-span-full h-64 flex items-center justify-center">
                 <RefreshCw className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : models.map(model => {
              const isSyncing = !!syncingModels[model.name];

              return (
                <Card key={model.name} className={`overflow-hidden transition-all border shadow-sm ${model.isEnabled ? 'border-primary/40 shadow-primary/5' : 'opacity-80'}`}>
                  <CardHeader className="p-4 pb-0 bg-muted/10 flex flex-row items-center justify-between border-b">
                    <div className="flex items-center gap-2">
                      <Database className="w-5 h-5 text-indigo-400" />
                      <CardTitle className="text-lg">{model.name}</CardTitle>
                    </div>
                    <Switch 
                      checked={model.isEnabled} 
                      onCheckedChange={(c) => toggleModel(model.name, c)} 
                    />
                  </CardHeader>
                  <CardContent className="p-5 flex justify-between items-end">
                    <div className="space-y-4 flex-1">
                      <div>
                         <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5 mt-1">Status</p>
                         {model.isEnabled ? 
                            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">Autonomous Indexing</Badge>
                          : <Badge variant="outline" className="text-muted-foreground">Dormant</Badge>
                         }
                      </div>
                      <div>
                         <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5">Index Coverage</p>
                         <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold">{model.chunkCount.toLocaleString()}</span>
                            <span className="text-xs text-muted-foreground font-medium">chunks from {model.recordCount.toLocaleString()} records</span>
                         </div>
                      </div>
                      
                      {isSyncing && (
                         <div className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-full h-1.5 mt-2 overflow-hidden">
                           <div className="bg-indigo-500 h-1.5 rounded-full animate-pulse w-full"></div>
                           <p className="text-[10px] text-indigo-500 text-right mt-1 font-medium tracking-wide">SYNCING VECTOR PIXELS</p>
                         </div>
                      )}

                      {!isSyncing && (
                        <Button 
                          variant="secondary" 
                          size="sm" 
                          onClick={() => triggerSync(model.name)}
                          disabled={!model.isEnabled}
                          className="w-full mt-2 group transition-all"
                        >
                          <Zap className="w-4 h-4 mr-2 text-muted-foreground group-hover:text-primary transition-colors" /> Force Bulk Sync
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="documents" className="mt-0">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-4">
              <h3 className="text-lg font-semibold flex items-center justify-between">
                Indexed Documents
                <div>
                  <Button variant="outline" size="sm" onClick={() => document.getElementById('file-upload')?.click()} className="h-8">
                    <Upload className="w-3.5 h-3.5 mr-1.5 text-indigo-500" /> Upload
                  </Button>
                  <input 
                    id="file-upload" 
                    type="file" 
                    accept=".txt,.md,.csv,.json"
                    className="hidden" 
                    onChange={handleFileUpload} 
                  />
                </div>
              </h3>
              <div className="space-y-3 max-h-[600px] overflow-y-auto custom-scrollbar pr-2">
                {docs.length === 0 ? (
                  <div className="p-8 text-center border border-dashed rounded-xl bg-muted/10 text-muted-foreground text-sm">
                    No documents indexed yet.
                  </div>
                ) : docs.map(doc => (
                  <div key={doc.id} className="p-4 rounded-xl border bg-card shadow-sm hover:shadow-md transition-all flex items-start justify-between group">
                    <div>
                      <h4 className="font-medium text-sm text-foreground line-clamp-1">{doc.title}</h4>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-wider">{doc.sourceType}</Badge>
                        {doc.isIndexed ? (
                          <span className="text-[10px] text-emerald-500 font-bold flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Vectorized</span>
                        ) : (
                          <span className="text-[10px] text-amber-500 font-bold flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" /> Pending</span>
                        )}
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleDeleteDoc(doc.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2">
              <Card className="h-full border shadow-sm">
                <CardHeader className="border-b bg-muted/10 p-4">
                  <CardTitle className="text-base flex items-center gap-2"><Plus className="w-4 h-4" /> Author Knowledge Document</CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1.5 block">Document Title</label>
                    <Input 
                      placeholder="e.g. Employee Onboarding Guide" 
                      value={docTitle} 
                      onChange={e => setDocTitle(e.target.value)} 
                      className="font-medium"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1.5 block">Markdown Content (Vectorized on Save)</label>
                    <Textarea 
                      placeholder="# Overview\n\nWrite your standard operating procedures or knowledge base articles here..." 
                      className="min-h-[350px] font-mono text-sm leading-relaxed resize-y custom-scrollbar"
                      value={docContent}
                      onChange={e => setDocContent(e.target.value)}
                    />
                  </div>
                  <div className="flex justify-end pt-2">
                    <Button 
                      className="bg-indigo-600 hover:bg-indigo-700 text-white min-w-[150px]" 
                      onClick={handleCreateDoc}
                      disabled={creatingDoc || !docTitle || !docContent}
                    >
                      {creatingDoc ? 'Indexing...' : 'Save & Extract Vectors'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="codebase" className="mt-0">
          <Card className="max-w-3xl">
            <CardHeader className="bg-muted/10 border-b p-5">
               <CardTitle className="flex items-center gap-2"><Code2 className="w-5 h-5 text-indigo-400" /> Monorepo Documentation Sync</CardTitle>
               <p className="text-sm text-muted-foreground mt-2">Index your physical local repository files directly into the AI Brain. Useful for reading `PROJECT.md` or architecture plans.</p>
            </CardHeader>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <Input 
                  placeholder="e.g. services/api-gateway/docs/PROJECT.md" 
                  value={codebasePath}
                  onChange={e => setCodebasePath(e.target.value)}
                  className="font-mono text-sm flex-1"
                />
                <Button onClick={handleIndexCodebase}>
                  Trigger File Read & Index
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="mt-0">
          <Card className="max-w-2xl border shadow-sm">
            <CardHeader className="border-b bg-muted/10 p-5">
              <CardTitle className="flex items-center gap-2"><Settings className="w-5 h-5 text-indigo-400" /> Vector Generation Engine</CardTitle>
              <p className="text-sm text-muted-foreground mt-2">Select the AI Provider to power the Retrieval-Augmented Generation capabilities. This provider requires an active API key to securely formulate vector float arrays.</p>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1.5 block">Active Embedding Provider</label>
                <div className="flex gap-4 items-center">
                  <select 
                    value={activeEmbeddingProvider || ''} 
                    onChange={e => saveEmbeddingProvider(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">Select an active provider...</option>
                    {availableProviders.map(p => (
                      <option key={p.provider} value={p.provider}>{p.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

      </Tabs>
    </div>
  );
}
