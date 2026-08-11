import * as React from 'react';
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Button, Input, Select, SelectTrigger, SelectValue, SelectContent, SelectItem, Tabs, TabsList, TabsTrigger, TabsContent, Badge } from '@appsimple/ui';
import { Key, PlayCircle, Loader2, Sparkles, Server, Plus, Network, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export function AiSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [configs, setConfigs] = useState<any[]>([]);

  const loadProviders = () => {
    fetch('/api/ai/config/providers?all=true')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) setConfigs(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => { loadProviders(); }, []);

  if (loading) return <div className="p-8"><Loader2 className="animate-spin w-8 h-8 mx-auto" /></div>;

  const geminiConfig = configs.find(c => c.provider === 'GEMINI') || { provider: 'GEMINI', allowedModels: [] };
  const openaiConfig = configs.find(c => c.provider === 'OPENAI') || { provider: 'OPENAI', allowedModels: [] };
  const anthropicConfig = configs.find(c => c.provider === 'ANTHROPIC') || { provider: 'ANTHROPIC', allowedModels: [] };
  const openSourceConfigs = configs.filter(c => c.provider === 'OPEN_SOURCE');

  const updateConfigInState = (updated: any) => {
    setConfigs(prev => {
      const idx = prev.findIndex(c => c.id === updated.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = updated;
        return next;
      }
      return [...prev, updated];
    });
  };

  return (
    <div className="flex-1 p-8 overflow-y-auto">
       <div className="max-w-5xl mx-auto space-y-8">
          <div>
             <h1 className="text-3xl font-bold tracking-tight">AI Provider Settings</h1>
             <p className="text-muted-foreground mt-2">
               Configure global LLM providers to power Chatbots, Workflow execution nodes, and Autonomous Agents across the enterprise.
             </p>
          </div>

          <Tabs defaultValue="GEMINI" className="w-full">
             <TabsList className="grid w-full grid-cols-4 max-w-2xl mb-8">
                <TabsTrigger value="GEMINI">Google Gemini</TabsTrigger>
                <TabsTrigger value="OPENAI">OpenAI</TabsTrigger>
                <TabsTrigger value="ANTHROPIC">Anthropic</TabsTrigger>
                <TabsTrigger value="OPEN_SOURCE">Open Source</TabsTrigger>
             </TabsList>
             
             <TabsContent value="GEMINI" className="space-y-4">
                <ProviderConfigCard initialConfig={geminiConfig} onUpdate={updateConfigInState} />
             </TabsContent>

             <TabsContent value="OPENAI" className="space-y-4">
                <ProviderConfigCard initialConfig={openaiConfig} onUpdate={updateConfigInState} />
             </TabsContent>

             <TabsContent value="ANTHROPIC" className="space-y-4">
                <ProviderConfigCard initialConfig={anthropicConfig} onUpdate={updateConfigInState} />
             </TabsContent>

             <TabsContent value="OPEN_SOURCE" className="space-y-4">
                <OpenSourceConnectionManager configs={openSourceConfigs} onReload={loadProviders} />
             </TabsContent>
          </Tabs>
       </div>
    </div>
  );
}

// ─── Standard Provider Card ────────────────────────────────────────────────────────

function ProviderConfigCard({ initialConfig, onUpdate }: { initialConfig: any; onUpdate: (c: any) => void }) {
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  
  // Keep local copy so inputs respond instantly
  const [config, setConfig] = useState(initialConfig);
  const [availableModels, setAvailableModels] = useState<string[]>(initialConfig.allowedModels || []);
  
  useEffect(() => {
    setConfig(initialConfig);
    setAvailableModels(initialConfig.allowedModels || []);
  }, [initialConfig]);

  const label = config.dropdownLabel || config.provider;

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/ai/config/provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      if (!res.ok) throw new Error('Failed to save');
      const updated = await res.json();
      onUpdate(updated);
      toast.success(`${label} settings saved successfully.`);
    } catch(e) {
      toast.error(`Failed to save ${label} configuration.`);
    } finally {
      setSaving(false);
    }
  };

  const testConnection = async () => {
    setTesting(true);
    try {
      const res = await fetch('/api/ai/config/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          id: config.id, 
          provider: config.provider, 
          apiKey: config.apiKey 
        })
      });
      const data = await res.json();
      if (data.success) {
         toast.success(`Passed! successfully connected to ${label}.`);
         // Let the parent reload to show it's active
         onUpdate({ ...config, isActive: true });
      } else {
         toast.error(data.message || `Failed to authenticate with ${label}.`);
      }
    } catch(e) {
      toast.error('Network error during connection test.');
    } finally {
      setTesting(false);
    }
  };

  const syncModels = async () => {
    setSyncing(true);
    try {
      const res = await fetch('/api/ai/config/sync-models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: config.apiKey })
      });
      const data = await res.json();
      if (data.success && data.models) {
         const uniqueModels = Array.from(new Set([...availableModels, ...data.models]));
         setAvailableModels(uniqueModels as string[]);
         toast.success(`Successfully resynced ${data.models.length} models for ${label}`);
      } else {
         toast.error(data.message || 'Failed to resync foundational models.');
      }
    } catch(e) {
      toast.error('Network error during model sync.');
    } finally {
      setSyncing(false);
    }
  };

  const fallbackModels = config.provider === 'GEMINI' 
    ? ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-1.5-flash', 'gemini-1.5-pro']
    : config.provider === 'ANTHROPIC'
    ? ['claude-3-5-sonnet', 'claude-3-opus', 'claude-3-haiku']
    : ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'];

  const modelOptions = availableModels.length > 0 ? availableModels : fallbackModels;

  return (
    <Card className="shadow-sm border-indigo-100">
       <CardHeader className="bg-indigo-50/50 border-b">
          <CardTitle className="flex items-center gap-2">
             <Sparkles className="w-5 h-5 text-indigo-500" />
             {label} Configuration
          </CardTitle>
          <CardDescription>
             Set up native inference connectivity to {label}'s foundational models.
          </CardDescription>
       </CardHeader>
       <CardContent className="p-6 space-y-6">
          <div className="grid gap-3">
             <label className="text-sm font-semibold flex items-center gap-2">
               <Key className="w-4 h-4 text-muted-foreground" />
               API Key
             </label>
             <Input 
               type="password"
               placeholder="Enter secure API token..."
               value={config.apiKey || ''}
               onChange={e => setConfig({...config, apiKey: e.target.value})}
               className="max-w-xl font-mono"
             />
             <p className="text-xs text-muted-foreground">This key will be seamlessly injected into the server-side proxy runtime environment during execution.</p>
          </div>

          <div className="grid gap-3">
             <label className="text-sm font-semibold flex items-center gap-2">
               <Server className="w-4 h-4 text-muted-foreground" />
               Default Inference Model
             </label>
             <Select value={config.defaultModel || ''} onValueChange={v => setConfig({...config, defaultModel: v})}>
                <SelectTrigger className="max-w-xl">
                   <SelectValue placeholder="Select a dynamic model..." />
                </SelectTrigger>
                <SelectContent>
                   {modelOptions.map(m => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                   ))}
                </SelectContent>
             </Select>
          </div>

          <div className="grid gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
             <div className="mb-2">
               <label className="text-sm font-semibold flex items-center gap-2">
                 <Server className="w-4 h-4 text-muted-foreground" />
                 Allowed Workflow Models
               </label>
               <p className="text-xs text-muted-foreground">Select the explicitly whitelisted foundational models that developers are authorized to route via the Intelligence Nodes natively.</p>
             </div>
             
             <div className="flex flex-wrap gap-4 max-w-xl">
                {modelOptions.map((model) => {
                   const isChecked = config.allowedModels?.includes(model);
                   return (
                      <label key={model} className={`flex items-center gap-2 px-4 py-3 rounded-lg border cursor-pointer select-none transition-all ${isChecked ? 'bg-indigo-500/10 border-indigo-500/30' : 'bg-transparent border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'}`}>
                         <input 
                           type="checkbox" 
                           className="w-4 h-4 accent-indigo-600 rounded"
                           checked={isChecked || false}
                           onChange={(e) => {
                              const next = e.target.checked 
                                ? [...(config.allowedModels || []), model]
                                : (config.allowedModels || []).filter((m: string) => m !== model);
                              setConfig({...config, allowedModels: next});
                           }}
                         />
                         <span className="text-sm font-medium">{model}</span>
                      </label>
                   )
                })}
             </div>
          </div>

          <div className="pt-4 border-t flex items-center gap-3">
             <Button onClick={handleSave} disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Save Configuration
             </Button>
             <Button onClick={testConnection} disabled={testing || !config.apiKey} variant="outline" className="border-indigo-200">
                {testing ? <Loader2 className="w-4 h-4 mr-2 animate-spin text-indigo-500" /> : <PlayCircle className="w-4 h-4 mr-2 text-indigo-500" />}
                Test Connection
             </Button>
             {config.provider === 'GEMINI' && (
               <Button onClick={syncModels} disabled={syncing || !config.apiKey} variant="outline" className="border-indigo-200">
                  {syncing ? <Loader2 className="w-4 h-4 mr-2 animate-spin text-indigo-500" /> : <Server className="w-4 h-4 mr-2 text-indigo-500" />}
                  Sync Available Models
               </Button>
             )}
          </div>
       </CardContent>
    </Card>
  );
}

// ─── Open Source Connection Manager ─────────────────────────────────────────────

function OpenSourceConnectionManager({ configs, onReload }: { configs: any[]; onReload: () => void }) {
  const [selectedId, setSelectedId] = useState<string | null>(configs.length > 0 ? configs[0].id : null);
  const [isCreating, setIsCreating] = useState(configs.length === 0);

  useEffect(() => {
    if (configs.length > 0 && isCreating && !selectedId) {
      setSelectedId(configs[0].id);
      setIsCreating(false);
    }
  }, [configs, isCreating, selectedId]);

  return (
    <div className="grid grid-cols-4 gap-6">
      <div className="col-span-1 space-y-4">
        <h3 className="text-sm font-medium text-muted-foreground px-1 uppercase tracking-wider">Connections</h3>
        <div className="space-y-1">
          {configs.map(c => (
            <button
              key={c.id}
              onClick={() => { setSelectedId(c.id); setIsCreating(false); }}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-md transition-colors ${
                selectedId === c.id && !isCreating ? 'bg-indigo-100 text-indigo-900 font-medium' : 'hover:bg-muted text-muted-foreground'
              }`}
            >
              <span className="truncate">{c.name || 'Unnamed Config'}</span>
              <Badge variant="outline" className="text-[10px] ml-2 shrink-0">{c.allowedModels?.length || 0} models</Badge>
            </button>
          ))}
          <button
            onClick={() => { setSelectedId(null); setIsCreating(true); }}
            className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md border border-dashed transition-colors ${
              isCreating ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'hover:bg-muted text-muted-foreground'
            }`}
          >
            <Plus className="w-4 h-4" /> Add Connection
          </button>
        </div>
      </div>
      
      <div className="col-span-3">
        {isCreating ? (
           <OpenSourceConfigForm 
             initialConfig={{ provider: 'OPEN_SOURCE', name: '', baseUrl: '', apiKey: '', allowedModels: [] }} 
             onSaved={(saved) => { onReload(); setSelectedId(saved.id); setIsCreating(false); }} 
           />
        ) : selectedId ? (
           <OpenSourceConfigForm 
             key={selectedId}
             initialConfig={configs.find(c => c.id === selectedId) || {}} 
             onSaved={onReload} 
             onDeleted={() => { onReload(); setIsCreating(true); }}
           />
        ) : null}
      </div>
    </div>
  );
}

function OpenSourceConfigForm({ initialConfig, onSaved, onDeleted }: { initialConfig: any; onSaved: (c: any) => void, onDeleted?: () => void }) {
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [config, setConfig] = useState(initialConfig);
  const [newModelInput, setNewModelInput] = useState("");

  const handleSave = async () => {
    if (!config.name || !config.baseUrl) {
      toast.error('Name and Base URL are required.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/ai/config/provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      if (!res.ok) throw new Error('Failed to save');
      const updated = await res.json();
      toast.success(`${config.name} connection saved. Please test connection to activate.`);
      onSaved(updated);
    } catch(e) {
      toast.error(`Failed to save configuration.`);
    } finally {
      setSaving(false);
    }
  };

  const [testing, setTesting] = useState(false);
  const testConnection = async () => {
    setTesting(true);
    try {
      const res = await fetch('/api/ai/config/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          id: config.id, 
          provider: config.provider, 
          apiKey: config.apiKey 
        })
      });
      const data = await res.json();
      if (data.success) {
         toast.success(`Passed! successfully connected to ${config.name}.`);
         onSaved({ ...config, isActive: true });
      } else {
         toast.error(data.message || `Failed to authenticate with ${config.name}.`);
      }
    } catch(e) {
      toast.error('Network error during connection test.');
    } finally {
      setTesting(false);
    }
  };

  const handleDelete = async () => {
    if (!config.id || !onDeleted) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/ai/config/provider/${config.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      toast.success(`${config.name} connection deleted.`);
      onDeleted();
    } catch(e) {
      toast.error('Failed to delete connection.');
      setDeleting(false);
    }
  };

  const addModel = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && newModelInput.trim()) {
      e.preventDefault();
      const nextModels = Array.from(new Set([...(config.allowedModels || []), newModelInput.trim()]));
      // Automatically set the default model if it's the first one added
      const defaultModel = config.defaultModel || newModelInput.trim();
      setConfig({ ...config, allowedModels: nextModels, defaultModel });
      setNewModelInput("");
    }
  };

  const removeModel = (model: string) => {
    const nextModels = (config.allowedModels || []).filter((m: string) => m !== model);
    const defaultModel = config.defaultModel === model ? (nextModels[0] || "") : config.defaultModel;
    setConfig({ ...config, allowedModels: nextModels, defaultModel });
  };

  return (
    <Card className="shadow-sm border-indigo-100">
      <CardHeader className="bg-indigo-50/50 border-b">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Network className="w-5 h-5 text-indigo-500" />
              {config.id ? 'Edit Connection' : 'New Open Source Connection'}
            </CardTitle>
            <CardDescription>
              Connect to any OpenAI-compatible endpoint (Ollama, vLLM, Groq, Together).
            </CardDescription>
          </div>
          {config.id && onDeleted && (
            <Button variant="ghost" size="icon" onClick={handleDelete} disabled={deleting} className="text-destructive hover:bg-destructive/10">
              {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="grid gap-2">
            <label className="text-sm font-semibold">Connection Name</label>
            <Input 
              placeholder="e.g. Local Desktop Ollama" 
              value={config.name || ''} 
              onChange={e => setConfig({...config, name: e.target.value})} 
            />
          </div>
          <div className="grid gap-2">
            <label className="text-sm font-semibold">Base URL</label>
            <Input 
              placeholder="http://localhost:11434/v1" 
              value={config.baseUrl || ''} 
              onChange={e => setConfig({...config, baseUrl: e.target.value})} 
              className="font-mono"
            />
          </div>
        </div>

        <div className="grid gap-2">
          <label className="text-sm font-semibold flex items-center gap-2">
            <Key className="w-4 h-4 text-muted-foreground" />
            API Key (Optional)
          </label>
          <Input 
            type="password"
            placeholder="Enter secure API token if required by host..."
            value={config.apiKey || ''}
            onChange={e => setConfig({...config, apiKey: e.target.value})}
            className="font-mono"
          />
        </div>

        <div className="grid gap-4 pt-4 border-t">
          <div className="mb-2">
            <label className="text-sm font-semibold flex items-center gap-2">
              <Server className="w-4 h-4 text-muted-foreground" />
              Models Validation
            </label>
            <p className="text-xs text-muted-foreground mb-3">Type the exact model identifier (e.g. <code>llama3</code>) and press Enter.</p>
            
            <Input 
              placeholder="Add model..." 
              value={newModelInput}
              onChange={e => setNewModelInput(e.target.value)}
              onKeyDown={addModel}
              className="font-mono mb-3 max-w-sm"
            />

            <div className="flex flex-wrap gap-2">
              {(config.allowedModels || []).map((model: string) => (
                <Badge key={model} variant="secondary" className="px-3 py-1 text-sm bg-indigo-50 hover:bg-indigo-100 flex items-center gap-2">
                  {model}
                  <button onClick={() => removeModel(model)} className="text-muted-foreground hover:text-foreground">×</button>
                </Badge>
              ))}
              {(config.allowedModels || []).length === 0 && (
                <span className="text-sm text-muted-foreground italic">No models added yet.</span>
              )}
            </div>
          </div>
          
          {(config.allowedModels || []).length > 0 && (
            <div className="grid gap-2 max-w-sm">
              <label className="text-sm font-semibold">Default Target Model</label>
              <Select value={config.defaultModel || ''} onValueChange={v => setConfig({...config, defaultModel: v})}>
                <SelectTrigger>
                  <SelectValue placeholder="Select default" />
                </SelectTrigger>
                <SelectContent>
                  {(config.allowedModels || []).map((m: string) => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <div className="pt-4 border-t flex items-center gap-3">
          <Button onClick={handleSave} disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white">
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Save Connection
          </Button>
          {config.id && (
             <Button onClick={testConnection} disabled={testing} variant="outline" className="border-indigo-200">
                {testing ? <Loader2 className="w-4 h-4 mr-2 animate-spin text-indigo-500" /> : <PlayCircle className="w-4 h-4 mr-2 text-indigo-500" />}
                Test Connection
             </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
