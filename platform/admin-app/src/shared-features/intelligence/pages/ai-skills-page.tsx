import { useState, useEffect } from 'react';
import { Button, Input, Textarea, Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, Label, Badge, Switch, ScrollArea } from '@appsimple/ui';
import { Plus, Trash2, ShieldCheck, Wrench, Brain } from 'lucide-react';
import { toast } from 'sonner';

export function AiSkillsPage() {
  const [skills, setSkills] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [availableTools, setAvailableTools] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    instructions: "",
    isActive: true,
    toolNames: [] as string[]
  });

  const fetchSkills = () => {
    setIsLoading(true);
    fetch('/api/ai/skills')
      .then(res => res.json())
      .then(data => {
        setSkills(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Failed to fetch skills", err);
        setIsLoading(false);
        toast.error("Failed to load skills.");
      });
  };

  useEffect(() => {
    fetchSkills();
    fetch('/api/ai/tools')
      .then(res => res.json())
      .then(data => setAvailableTools(data.filter((t: any) => t.isActive)))
      .catch(e => console.error("Could not fetch tools", e));
  }, []);

  const handleOpen = (skill?: any) => {
    if (skill) {
      setEditingId(skill.id);
      setFormData({
        name: skill.name,
        description: skill.description || "",
        instructions: skill.instructions || "",
        isActive: skill.isActive ?? true,
        toolNames: skill.tools?.map((st: any) => st.tool.name) || []
      });
    } else {
      setEditingId(null);
      setFormData({
        name: "",
        description: "",
        instructions: "",
        isActive: true,
        toolNames: []
      });
    }
    setIsOpen(true);
  };

  const toggleTool = (toolName: string) => {
    setFormData(prev => ({
      ...prev,
      toolNames: prev.toolNames.includes(toolName)
        ? prev.toolNames.filter(t => t !== toolName)
        : [...prev.toolNames, toolName]
    }));
  };

  const handleSave = async () => {
    try {
      const url = editingId ? `/api/ai/skills/${editingId}` : `/api/ai/skills`;
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (!res.ok) throw new Error(await res.text());

      toast.success(editingId ? "Skill updated" : "Skill created");
      setIsOpen(false);
      fetchSkills();
    } catch (e: any) {
      toast.error(`Error saving skill: ${e.message}`);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this skill?')) return;
    try {
      const res = await fetch(`/api/ai/skills/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await res.text());
      toast.success("Skill deleted");
      fetchSkills();
    } catch (e: any) {
      toast.error(`Error deleting skill: ${e.message}`);
    }
  };

  return (
    <div className="flex-1 p-8 overflow-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Agent Skills</h1>
          <p className="text-muted-foreground mt-1 text-sm">Define specialized logic and tool bundles to train agents for specific roles.</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpen()}><Plus className="w-4 h-4 mr-2" /> New Skill</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit" : "Create"} Agent Skill</DialogTitle>
            </DialogHeader>

            <ScrollArea className="flex-1 mt-4 space-y-4 px-1">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Skill Name</Label>
                    <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g. Web Researcher" />
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Input value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="e.g. Can search the internet to summarize facts" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Skill Instructions (Directives)</Label>
                  <p className="text-xs text-muted-foreground">These instructions will be dynamically injected into the Agent's system prompt when this skill is assigned.</p>
                  <Textarea
                    value={formData.instructions}
                    onChange={e => setFormData({...formData, instructions: e.target.value})}
                    rows={8}
                    className="text-sm font-mono whitespace-pre-wrap resize-y"
                    placeholder="- Always cite sources using standard markdown links. \n- Fact-check quantitative claims. \n..."
                  />
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <ShieldCheck className={`w-5 h-5 ${formData.isActive ? 'text-emerald-500' : 'text-muted-foreground'}`} />
                    <div>
                      <p className="font-medium">Status {formData.isActive ? "Active" : "Disabled"}</p>
                      <p className="text-xs text-muted-foreground">{formData.isActive ? "Available for assignment to agents" : "Hidden from agent selectors"}</p>
                    </div>
                  </div>
                  <Switch checked={formData.isActive} onCheckedChange={(v) => setFormData({...formData, isActive: v})} />
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm font-semibold flex items-center gap-2"><Wrench className="w-4 h-4" /> Bundled Tools</h4>
                  <p className="text-xs text-muted-foreground">Select any tools that this skill fundamentally requires to operate. Being assigned this skill automatically grants these tools.</p>
                  <div className="space-y-1">
                    {availableTools.map((tool: any) => (
                      <div key={tool.name} className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${formData.toolNames.includes(tool.name) ? 'bg-primary/5 border-primary/20' : 'bg-muted/10 border-transparent opacity-60'}`}>
                         <div className="flex items-center gap-3">
                           <div>
                             <p className="text-sm font-medium">{tool.displayName}</p>
                             <p className="text-[10px] text-muted-foreground">{tool.description}</p>
                           </div>
                         </div>
                         <Switch
                           checked={formData.toolNames.includes(tool.name)}
                           onCheckedChange={() => toggleTool(tool.name)}
                         />
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            </ScrollArea>

            <div className="flex justify-end items-center pt-4 border-t mt-4">
              <Button onClick={handleSave}>{editingId ? "Update" : "Save"} Skill</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
           <p className="text-muted-foreground">Loading skills...</p>
        ) : skills.length === 0 ? (
           <p className="text-muted-foreground col-span-3">No skills created yet. Create one to train your agents.</p>
        ) : skills?.map((skill: any) => {
          return (
          <div key={skill.id} className="border rounded-xl overflow-hidden hover:shadow-lg transition-all shadow-sm bg-card relative group border-l-4 border-l-indigo-500">
            <div className="p-5">
              <div className="flex items-start justify-between mb-3">
                <div className={`w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center shrink-0`}>
                  <Brain className={`w-5 h-5 text-indigo-400`} />
                </div>
              </div>

              <h3 className="font-semibold text-lg mb-1">{skill.name}</h3>
              <p className="text-sm text-muted-foreground line-clamp-2 mb-3 h-10">{skill.description || "No description provided."}</p>

              <div className="bg-muted/30 rounded-md p-2 mb-4 border border-dashed">
                <p className="text-[10px] text-muted-foreground font-mono line-clamp-2">{skill.instructions?.slice(0, 120)}...</p>
              </div>

              <div className="flex items-center gap-3 mb-4">
                <Badge variant="outline" className="text-[10px] gap-1">
                  <Wrench className="w-2.5 h-2.5" />
                  {skill.tools?.length || 0} Tools
                </Badge>
              </div>
            </div>

            <div className="flex justify-between items-center px-5 py-3 border-t bg-muted/5">
              <span className={`text-xs flex items-center gap-1 ${skill.isActive ? 'text-emerald-500' : 'text-muted-foreground'}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${skill.isActive ? 'bg-emerald-500' : 'bg-muted-foreground'}`} />
                {skill.isActive ? "Active" : "Disabled"}
              </span>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => handleOpen(skill)}>Configure</Button>
                <Button variant="ghost" size="icon" className="text-rose-500 hover:text-rose-600 hover:bg-rose-50" onClick={() => handleDelete(skill.id)}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        )})}
      </div>
    </div>
  );
}
