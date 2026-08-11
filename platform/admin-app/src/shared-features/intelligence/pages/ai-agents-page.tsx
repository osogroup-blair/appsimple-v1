import { useState, useEffect } from 'react';
import { Button, Input, Textarea, Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, Label, Select, SelectTrigger, SelectValue, SelectContent, SelectItem, Badge, Switch, Tabs, TabsList, TabsTrigger, TabsContent, ScrollArea } from '@appsimple/ui';
import { useModelData, useCreateRecord, useUpdateRecord, useDeleteRecord } from '../../data-objects/api/data';
import { Bot, Plus, Trash2, KeyRound, Shield, ShieldCheck, Wrench, Brain, Lock, Unlock, Cpu, Database, Search, FileText, Play } from 'lucide-react';
import { AgentPlaygroundPanel } from '../components/agent-playground-panel';
import { toast } from 'sonner';

// Dynamic tools will be loaded from DB

const providerColors: Record<string, { bg: string; text: string; border: string; accent: string }> = {
  openai:    { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30', accent: 'border-l-emerald-500' },
  anthropic: { bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/30', accent: 'border-l-orange-500' },
  gemini:    { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30', accent: 'border-l-blue-500' },
};

export function AiAgentsPage() {
  const { data: agents, isLoading } = useModelData("aiAgent");
  const createAgent = useCreateRecord("aiAgent");
  const updateAgent = useUpdateRecord("aiAgent");
  const deleteAgent = useDeleteRecord("aiAgent");

  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("identity");
  const [testingAgent, setTestingAgent] = useState<any>(null);

  const [aiProviders, setAiProviders] = useState<any[]>([]);

  const [availableTools, setAvailableTools] = useState<any[]>([]);
  const [availableKnowledgeSources, setAvailableKnowledgeSources] = useState<{name: string, isEnabled: boolean, recordCount: number, chunkCount: number}[]>([]);
  const [availableSkills, setAvailableSkills] = useState<any[]>([]);
  const [knowledgeSearch, setKnowledgeSearch] = useState('');

  const documentModels = ['KnowledgeDocument'];
  const filteredKnowledge = availableKnowledgeSources.filter(s =>
     s.name.toLowerCase().includes(knowledgeSearch.toLowerCase())
  );
  const documentSources = filteredKnowledge.filter(s => documentModels.includes(s.name));
  const databaseSources = filteredKnowledge.filter(s => !documentModels.includes(s.name));

  useEffect(() => {
    fetch('/api/ai/config/providers?all=true')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) {
          setAiProviders(data);
          // If the currently selected provider is not in the active connections, overwrite it with the best available
          setFormData(prev => {
             const isValid = data.some(p => p.provider.toLowerCase() === prev.provider.toLowerCase());
             if (!isValid && data.length > 0) {
                return { ...prev, provider: data[0].provider.toLowerCase(), model: data[0].defaultModel || '' };
             }
             return prev;
          });
        }
      })
      .catch((e) => console.error("Could not fetch global AI configs", e));

    fetch('/api/ai/tools')
      .then(r => r.json())
      .then(data => setAvailableTools(data.filter((t: any) => t.isActive)))
      .catch(e => console.error("Could not fetch dynamic tools", e));

    fetch('/api/knowledge/status')
      .then(r => r.json())
      .then(res => {
        if(res.success && res.data) {
           setAvailableKnowledgeSources(res.data.filter((m: any) => m.isEnabled || m.chunkCount > 0));
        }
      })
      .catch(e => console.error("Could not fetch knowledge status", e));

    fetch('/api/ai/skills')
      .then(r => r.json())
      .then(data => setAvailableSkills(data.filter((s:any) => s.isActive)))
      .catch(e => console.error("Could not fetch available skills", e));
  }, []);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    systemPrompt: "You are a helpful assistant.",
    provider: "openai",
    model: "gpt-4o",
    customApiKeys: "{}",
    readOnly: false,
    isActive: true,
    enabledTools: [] as string[],
    allowedKnowledge: [] as string[],
    assignedSkills: [] as string[],
  });

  const handleOpen = async (agent?: any) => {
    if (agent) {
      setEditingId(agent.id);
      
      // Fetch tool grants for this agent
      let grants: string[] = [];
      try {
        const res = await fetch(`/api/ai/tools/grants/${agent.id}`);
        if (res.ok) grants = await res.json();
      } catch (e) {
        console.error("Failed to fetch agent grants", e);
      }

      // Fetch skills for this agent
      let skills: string[] = [];
      try {
        const res = await fetch(`/api/ai/skills/agent/${agent.id}`);
        if (res.ok) skills = await res.json();
      } catch (e) {
        console.error("Failed to fetch agent skills", e);
      }

      setFormData({
        name: agent.name,
        description: agent.description || "",
        systemPrompt: agent.systemPrompt,
        provider: agent.provider || (aiProviders[0]?.provider?.toLowerCase() || "none"),
        model: agent.model || (aiProviders[0]?.defaultModel || ""),
        customApiKeys: agent.customApiKeys ? JSON.stringify(agent.customApiKeys, null, 2) : "{}",
        readOnly: agent.readOnly || false,
        isActive: agent.isActive ?? true,
        enabledTools: grants,
        allowedKnowledge: agent.allowedKnowledge || [],
        assignedSkills: skills,
      });
    } else {
      setEditingId(null);
      setFormData({
        name: "",
        description: "",
        systemPrompt: "You are a helpful assistant.",
        provider: aiProviders[0]?.provider?.toLowerCase() || "none",
        model: aiProviders[0]?.defaultModel || "",
        customApiKeys: "{}",
        readOnly: false,
        isActive: true,
        enabledTools: availableTools.map(t => t.name),
        allowedKnowledge: [],
        assignedSkills: [],
      });
    }
    setActiveTab("identity");
    setIsOpen(true);
  };

  const toggleTool = (toolName: string) => {
    setFormData(prev => ({
      ...prev,
      enabledTools: prev.enabledTools.includes(toolName)
        ? prev.enabledTools.filter(t => t !== toolName)
        : [...prev.enabledTools, toolName]
    }));
  };

  const toggleSkill = (skillName: string) => {
    setFormData(prev => ({
      ...prev,
      assignedSkills: prev.assignedSkills.includes(skillName)
        ? prev.assignedSkills.filter(s => s !== skillName)
        : [...prev.assignedSkills, skillName]
    }));
  };

  const handleSave = async () => {
    try {
      let customApiKeys = null;
      if (formData.customApiKeys && formData.customApiKeys.trim() !== "{}") {
        customApiKeys = JSON.parse(formData.customApiKeys);
      }

      const payload = {
        name: formData.name,
        description: formData.description,
        systemPrompt: formData.systemPrompt,
        provider: formData.provider,
        model: formData.model,
        customApiKeys,
        readOnly: formData.readOnly,
        isActive: formData.isActive,
        allowedKnowledge: formData.allowedKnowledge
      };

      let agentId = editingId;
      if (editingId) {
        await updateAgent.mutateAsync({ id: editingId, data: payload });
        toast.success("Agent configuration updated.");
      } else {
        agentId = crypto.randomUUID();
        await createAgent.mutateAsync({ id: agentId, ...payload });
        toast.success("Agent registered in the Gateway.");
      }
      
      // Save granted tools and skills
      if (agentId) {
         try {
           await fetch(`/api/ai/tools/grants/${agentId}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ toolNames: formData.enabledTools })
           });
           
           await fetch(`/api/ai/skills/agent/${agentId}/assign`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ skillNames: formData.assignedSkills })
           });
         } catch (e) {
           console.error("Failed to save agent relations", e);
           toast.error("Agent saved, but relations failed to update.");
         }
      }

      setIsOpen(false);
    } catch (e: any) {
      toast.error(`Error saving agent: ${e.message}`);
    }
  };

  const getToolCount = (_agent: any) => {
    // We approximate this from the array length of grants if available, else 0
    // Actually, we'd need the real grant count, but we can't easily display it synchronously without modifying the useModelData fetching logic.
    // For now we just return a static placeholder or say "Dynamic Tools" unless we have agent.toolGrants
    return "Assigned";
  };

  const colors = (p: string) => providerColors[p] || providerColors.openai;

  return (
    <div className="flex-1 p-8 overflow-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">AI Agent Registry</h1>
          <p className="text-muted-foreground mt-1 text-sm">Configure LLM providers, models, system prompts, tool grants, and BYOK per agent.</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpen()}><Plus className="w-4 h-4 mr-2" /> New Agent</Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit" : "Configure"} Agent</DialogTitle>
            </DialogHeader>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
              <TabsList className="grid grid-cols-6 w-full">
                <TabsTrigger value="identity"><Cpu className="w-3.5 h-3.5 mr-1.5" /> Identity</TabsTrigger>
                <TabsTrigger value="directives"><Brain className="w-3.5 h-3.5 mr-1.5" /> Directives</TabsTrigger>
                <TabsTrigger value="skills"><Brain className="w-3.5 h-3.5 mr-1.5" /> Skills</TabsTrigger>
                <TabsTrigger value="security"><Shield className="w-3.5 h-3.5 mr-1.5" /> Security</TabsTrigger>
                <TabsTrigger value="tools"><Wrench className="w-3.5 h-3.5 mr-1.5" /> Tools</TabsTrigger>
                <TabsTrigger value="knowledge"><Database className="w-3.5 h-3.5 mr-1.5" /> Knowledge</TabsTrigger>
              </TabsList>

              <ScrollArea className="flex-1 mt-4">
                {/* ─── IDENTITY TAB ─── */}
                <TabsContent value="identity" className="space-y-4 px-1">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Agent Name</Label>
                      <Input value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="e.g. Super Admin Agent" />
                    </div>
                    <div className="space-y-2">
                      <Label>Description</Label>
                      <Input value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} placeholder="e.g. Full platform access for admins" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>LLM Provider</Label>
                      <Select value={formData.provider} onValueChange={(v) => { 
                          const p = aiProviders.find(px => px.provider.toLowerCase() === v.toLowerCase()); 
                          setFormData({...formData, provider: v, model: p?.defaultModel || ''}); 
                      }}>
                        <SelectTrigger><SelectValue placeholder="Select Provider" /></SelectTrigger>
                        <SelectContent>
                          {aiProviders.length > 0 ? (
                            aiProviders.map(p => (
                               <SelectItem key={p.id} value={p.provider.toLowerCase()}>{p.dropdownLabel || p.provider}</SelectItem>
                            ))
                          ) : (
                            <SelectItem value="none" disabled>No Active Providers Found</SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Model</Label>
                      {(() => {
                         const selectedProvider = aiProviders.find(p => p.provider.toLowerCase() === formData.provider?.toLowerCase());
                         const models = selectedProvider?.allowedModels || [];
                         if (models.length > 0) {
                            return (
                              <Select value={formData.model} onValueChange={(v) => setFormData({...formData, model: v})}>
                                <SelectTrigger><SelectValue placeholder="Select Model" /></SelectTrigger>
                                <SelectContent>
                                  {models.map((m: string) => (
                                    <SelectItem key={m} value={m}>{m}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            );
                         } else {
                            return <Input value={formData.model} onChange={(e) => setFormData({...formData, model: e.target.value})} placeholder="e.g. gpt-4o, claude-3-5-sonnet" />;
                         }
                      })()}
                    </div>
                  </div>
                </TabsContent>

                {/* ─── DIRECTIVES TAB ─── */}
                <TabsContent value="directives" className="space-y-4 px-1">
                  <div className="space-y-2">
                    <Label>System Prompt / Core Directives</Label>
                    <p className="text-xs text-muted-foreground">This is injected as the system message before every conversation. The AI will strictly follow these instructions.</p>
                    <Textarea
                      value={formData.systemPrompt}
                      onChange={(e) => setFormData({...formData, systemPrompt: e.target.value})}
                      rows={14}
                      className="text-sm font-mono whitespace-pre-wrap resize-y"
                      placeholder="You are a helpful assistant that..."
                    />
                    <p className="text-xs text-muted-foreground">{formData.systemPrompt.length} characters</p>
                  </div>
                </TabsContent>

                {/* ─── SKILLS TAB ─── */}
                <TabsContent value="skills" className="space-y-4 px-1">
                  <p className="text-xs text-muted-foreground">Assign trained Skills to this agent to inject specialized logic and automatically grant related tools.</p>
                  <div className="space-y-2">
                     {availableSkills.length === 0 ? (
                        <p className="text-sm text-muted-foreground italic p-4 border rounded-lg bg-muted/20 text-center">No skills available. Create them in the Agent Skills studio.</p>
                     ) : (
                        availableSkills.map((skill: any) => (
                           <div key={skill.name} className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${formData.assignedSkills.includes(skill.name) ? 'bg-primary/5 border-primary/20' : 'bg-muted/10 border-transparent opacity-60'}`}>
                             <div className="flex items-center gap-3">
                               <Brain className="w-4 h-4 text-indigo-500" />
                               <div>
                                 <p className="text-sm font-medium">{skill.name}</p>
                                 <p className="text-[10px] text-muted-foreground">{skill.description}</p>
                               </div>
                             </div>
                             <Switch
                               checked={formData.assignedSkills.includes(skill.name)}
                               onCheckedChange={() => toggleSkill(skill.name)}
                             />
                           </div>
                        ))
                     )}
                  </div>
                </TabsContent>

                {/* ─── SECURITY TAB ─── */}
                <TabsContent value="security" className="space-y-6 px-1">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      {formData.readOnly ? <Lock className="w-5 h-5 text-amber-500" /> : <Unlock className="w-5 h-5 text-emerald-500" />}
                      <div>
                        <p className="font-medium">{formData.readOnly ? "Read-Only Mode" : "Full Access Mode"}</p>
                        <p className="text-xs text-muted-foreground">{formData.readOnly ? "Agent can only read data — all mutation tools are disabled" : "Agent can read AND write data via the Zod-validated tool layer"}</p>
                      </div>
                    </div>
                    <Switch checked={!formData.readOnly} onCheckedChange={(v) => setFormData({...formData, readOnly: !v})} />
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <ShieldCheck className={`w-5 h-5 ${formData.isActive ? 'text-emerald-500' : 'text-muted-foreground'}`} />
                      <div>
                        <p className="font-medium">Agent {formData.isActive ? "Active" : "Disabled"}</p>
                        <p className="text-xs text-muted-foreground">{formData.isActive ? "Available for selection across all platform spokes" : "Hidden from agent selectors — cannot be invoked"}</p>
                      </div>
                    </div>
                    <Switch checked={formData.isActive} onCheckedChange={(v) => setFormData({...formData, isActive: v})} />
                  </div>

                  <div className="space-y-2 border-l-4 border-rose-500 pl-4 bg-muted/30 p-4 rounded-r-lg">
                    <Label className="flex items-center gap-2"><KeyRound className="w-4 h-4 text-rose-500" /> Bring-Your-Own-Key (BYOK)</Label>
                    <p className="text-xs text-muted-foreground mb-2">Leave {"{ }"} to use Gateway environment keys. Otherwise: {"{ \"OPENAI\": \"sk-...\" }"}.</p>
                    <Textarea value={formData.customApiKeys} onChange={(e) => setFormData({...formData, customApiKeys: e.target.value})} className="font-mono text-xs" rows={3} />
                  </div>
                </TabsContent>

                {/* ─── TOOLS TAB ─── */}
                <TabsContent value="tools" className="space-y-4 px-1">
                  <p className="text-xs text-muted-foreground">Choose which system or external tools this agent is authorized to invoke. {formData.readOnly && <span className="text-amber-500 font-medium">⚠ Read-Only mode is active — any mutating tools will be safely suppressed at runtime regardless of selection.</span>}</p>

                  {['SYSTEM', 'CONNECTOR', 'CUSTOM'].map(category => {
                    const categoryTools = availableTools.filter(t => t.category === category);
                    if (categoryTools.length === 0) return null;
                    return (
                      <div key={category} className="space-y-2">
                        <h4 className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">{category} TOOLS</h4>
                        <div className="space-y-1">
                          {categoryTools.map((tool: any) => (
                            <div key={tool.name} className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${formData.enabledTools.includes(tool.name) ? 'bg-primary/5 border-primary/20' : 'bg-muted/10 border-transparent opacity-50'} ${formData.readOnly && tool.isMutation ? 'opacity-30 pointer-events-none' : ''}`}>
                              <div className="flex items-center gap-3">
                                <span className="text-lg">{category === 'SYSTEM' ? '⚙️' : category === 'CONNECTOR' ? '🔌' : '🧩'}</span>
                                <div>
                                  <p className="text-sm font-medium">{tool.displayName}</p>
                                  <p className="text-xs text-muted-foreground">{tool.description}</p>
                                </div>
                              </div>
                              <Switch
                                checked={formData.enabledTools.includes(tool.name)}
                                onCheckedChange={() => toggleTool(tool.name)}
                                disabled={formData.readOnly && tool.isMutation}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </TabsContent>

                {/* ─── KNOWLEDGE TAB ─── */}
                <TabsContent value="knowledge" className="space-y-4 px-1 min-h-[400px]">
                  <div>
                    <Label className="text-sm font-semibold mb-1 block">RAG Access Control</Label>
                    <p className="text-xs text-muted-foreground mb-4">Select the databases and documents this agent is authorized to search during conversational RAG workflows.</p>
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
                      <Input 
                        placeholder="Search available models and documents..."
                        value={knowledgeSearch}
                        onChange={e => setKnowledgeSearch(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-6">
                    {availableKnowledgeSources.length === 0 && (
                      <p className="text-sm text-muted-foreground italic p-4 border rounded-lg bg-muted/20 text-center">No knowledge sources have been indexed yet. Go to the Knowledge Studio to ingest data.</p>
                    )}

                    {documentSources.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs uppercase tracking-wider font-semibold text-muted-foreground flex items-center gap-2"><FileText className="w-3.5 h-3.5" /> Document Library</h4>
                        {documentSources.map((source) => (
                           <div key={source.name} className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${formData.allowedKnowledge.includes(source.name) ? 'bg-primary/5 border-primary/20' : 'bg-muted/10 border-transparent opacity-60'}`}>
                              <div className="flex items-center gap-3">
                                <FileText className="w-4 h-4 text-indigo-500" />
                                <div>
                                  <p className="text-sm font-medium">{source.name === 'KnowledgeDocument' ? 'Multi-Source Document Index' : source.name}</p>
                                  <p className="text-[10px] text-muted-foreground">Indexed Vectors: {source.chunkCount || 0}</p>
                                </div>
                              </div>
                              <Switch
                                checked={formData.allowedKnowledge.includes(source.name)}
                                onCheckedChange={() => {
                                  setFormData(prev => ({
                                    ...prev,
                                    allowedKnowledge: prev.allowedKnowledge.includes(source.name)
                                      ? prev.allowedKnowledge.filter(k => k !== source.name)
                                      : [...prev.allowedKnowledge, source.name]
                                  }));
                                }}
                              />
                            </div>
                        ))}
                      </div>
                    )}

                    {databaseSources.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs uppercase tracking-wider font-semibold text-muted-foreground flex items-center gap-2"><Database className="w-3.5 h-3.5" /> Relational Databases</h4>
                        {databaseSources.map((source) => (
                           <div key={source.name} className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${formData.allowedKnowledge.includes(source.name) ? 'bg-primary/5 border-primary/20' : 'bg-muted/10 border-transparent opacity-60'}`}>
                              <div className="flex items-center gap-3">
                                <Database className="w-4 h-4 text-indigo-500" />
                                <div>
                                  <p className="text-sm font-medium">{source.name}</p>
                                  <p className="text-[10px] text-muted-foreground">Indexed Vectors: {source.chunkCount || 0}</p>
                                </div>
                              </div>
                              <Switch
                                checked={formData.allowedKnowledge.includes(source.name)}
                                onCheckedChange={() => {
                                  setFormData(prev => ({
                                    ...prev,
                                    allowedKnowledge: prev.allowedKnowledge.includes(source.name)
                                      ? prev.allowedKnowledge.filter(k => k !== source.name)
                                      : [...prev.allowedKnowledge, source.name]
                                  }));
                                }}
                              />
                            </div>
                        ))}
                      </div>
                    )}
                  </div>
                </TabsContent>
              </ScrollArea>

              <div className="flex justify-between items-center pt-4 border-t mt-4">
                <p className="text-xs text-muted-foreground">{formData.enabledTools.length} tools enabled</p>
                <Button onClick={handleSave}>{editingId ? "Update" : "Register"} Agent</Button>
              </div>
            </Tabs>
          </DialogContent>
        </Dialog>
      </div>

      {/* ─── AGENT CARDS GRID ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
           <p className="text-muted-foreground">Loading gateway intelligence...</p>
        ) : agents?.map((agent: any) => {
          const c = colors(agent.provider);
          return (
          <div key={agent.id} className={`border rounded-xl overflow-hidden hover:shadow-lg transition-all shadow-sm bg-card relative group border-l-4 ${c.accent}`}>
            <div className="p-5">
              <div className="flex items-start justify-between mb-3">
                <div className={`w-10 h-10 rounded-lg ${c.bg} flex items-center justify-center shrink-0`}>
                  <Bot className={`w-5 h-5 ${c.text}`} />
                </div>
                <div className="flex gap-1.5">
                  <Badge variant="outline" className={`${c.text} ${c.border} ${c.bg} uppercase text-[10px]`}>
                    {agent.provider}
                  </Badge>
                  <Badge variant="outline" className="text-[10px]">
                    {agent.model}
                  </Badge>
                </div>
              </div>

              <h3 className="font-semibold text-lg mb-1">{agent.name}</h3>
              <p className="text-sm text-muted-foreground line-clamp-2 mb-3 h-10">{agent.description || "No description provided."}</p>

              {/* System Prompt Preview */}
              <div className="bg-muted/30 rounded-md p-2 mb-4 border border-dashed">
                <p className="text-[10px] text-muted-foreground font-mono line-clamp-2">{agent.systemPrompt?.slice(0, 120)}...</p>
              </div>

              {/* Status Indicators */}
              <div className="flex items-center gap-3 mb-4">
                <Badge variant={agent.readOnly ? "secondary" : "default"} className="text-[10px] gap-1">
                  {agent.readOnly ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
                  {agent.readOnly ? "Read-Only" : "Full Access"}
                </Badge>
                <Badge variant="outline" className="text-[10px] gap-1">
                  <Brain className="w-2.5 h-2.5" /> Skills
                </Badge>
                <Badge variant="outline" className="text-[10px] gap-1">
                  <Wrench className="w-2.5 h-2.5" />
                  {getToolCount(agent)} Tools
                </Badge>
                {agent.customApiKeys && Object.keys(agent.customApiKeys).length > 0 && (
                  <Badge variant="outline" className="text-[10px] gap-1 text-emerald-600 border-emerald-200 bg-emerald-50">
                    <KeyRound className="w-2.5 h-2.5" /> BYOK
                  </Badge>
                )}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex justify-between items-center px-5 py-3 border-t bg-muted/5">
              <span className={`text-xs flex items-center gap-1 ${agent.isActive ? 'text-emerald-500' : 'text-muted-foreground'}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${agent.isActive ? 'bg-emerald-500' : 'bg-muted-foreground'}`} />
                {agent.isActive ? "Active" : "Disabled"}
              </span>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" className="text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50" onClick={() => setTestingAgent(agent)}>
                  <Play className="w-3.5 h-3.5 mr-1" /> Test
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleOpen(agent)}>Configure</Button>
                <Button variant="ghost" size="icon" className="text-rose-500 hover:text-rose-600 hover:bg-rose-50" onClick={async () => {
                   if(confirm('Delete agent?')) await deleteAgent.mutateAsync(agent.id);
                }}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        )})}
      </div>

      {testingAgent && (
        <AgentPlaygroundPanel agent={testingAgent} onClose={() => setTestingAgent(null)} />
      )}
    </div>
  );
}
