import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, Button, Input, Textarea, Card, CardContent, Badge } from '@appsimple/ui';
import { Sparkles, CheckCircle2, Loader2, Trash2, Plus, FileText, Database, Workflow, Server, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../core/providers/auth-provider';

// ─── Shared Utilities ────────────────────────────────────────────────────────

const SUGGESTED_PROMPTS = {
  PageGenerator: [
    "Generate a standard dashboard view with a sidebar",
    "Focus on a mobile-first list view",
    "Design an administrator settings page"
  ],
  BusinessObjectGenerator: [
    "Extract core nouns from the strategy",
    "Focus on customer and order entities",
    "Include audit and compliance logs"
  ],
  StateModelGenerator: [
    "Standard Draft -> Active -> Archived lifecycle",
    "Include a review and approval state",
    "Focus on payment processing states"
  ],
  FlowItemGenerator: [
    "Data package for user input",
    "System response payload with error states",
    "Event payload for external webhooks"
  ],
  SystemComponentGenerator: [
    "Generate a RESTful microservice",
    "Define a serverless function worker",
    "Include a high-performance cache layer"
  ],
  ReverseSynthesizer: [
    "Infer intent based on the architecture entity name",
    "Generate standard CRUD operations",
    "Include admin and end-user flows"
  ]
};

async function generateWithAI(token: string, prompt: string, systemContext?: string) {
  const res = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ 
      agentId: 'blueprint-architect', 
      message: prompt + (systemContext ? `\n\nContext:\n${systemContext}` : '')
    })
  });
  if (!res.ok) throw new Error('API request failed');
  const data = await res.json();
  return JSON.parse(data.text.trim().replace(/^```json/, '').replace(/```$/, ''));
}

// ─── 1. Page Generator ──────────────────────────────────────────────────────

export function PageGeneratorDialog({ 
  open, onOpenChange, onApply, useCaseName 
}: { 
  open: boolean; onOpenChange: (open: boolean) => void; onApply: (drafts: any[]) => void; 
  useCaseName: string;
}) {
  const { token } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<any[] | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const fullPrompt = `Generate a list of UI Pages needed to fulfill the Use Case "${useCaseName}" based on this input: "${prompt}". 
Return ONLY a JSON array of objects with keys: "name", "route_path" (e.g. /my-page), "purpose", "layout_component" (e.g. StandardPage), "is_public" (boolean), "required_roles" (array of strings). No markdown wrappers, pure JSON.`;
      
      const generated = await generateWithAI(token || '', fullPrompt);
      setDraft(Array.isArray(generated) ? generated : [generated]);
    } catch (e) {
      alert('Generation failed. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApply = () => {
    if (draft) {
      onApply(draft);
      onOpenChange(false);
      setDraft(null);
      setPrompt('');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => { onOpenChange(val); if (!val) { setDraft(null); setPrompt(''); } }}>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-indigo-500">
            <FileText className="w-5 h-5" /> Generate Pages
          </DialogTitle>
          <DialogDescription>
            Ask the AI to brainstorm required pages for Use Case "{useCaseName}".
          </DialogDescription>
        </DialogHeader>

        {!draft ? (
          <div className="space-y-4 py-4">
            <Textarea 
              placeholder={`e.g. Generate 2 pages for ${useCaseName}...`} 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {SUGGESTED_PROMPTS.PageGenerator.map((suggestion, i) => (
                <Badge key={i} variant="secondary" className="cursor-pointer hover:bg-secondary/80 font-normal text-xs" onClick={() => setPrompt(suggestion)}>
                  {suggestion}
                </Badge>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-2">
            {draft.map((item, i) => (
              <Card key={i} className="shadow-sm">
                <CardContent className="p-4 flex gap-4">
                  <div className="flex-1 space-y-3">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Name</label>
                      <Input value={item.name || ''} onChange={e => { const d = [...draft]; d[i].name = e.target.value; setDraft(d); }} className="h-8 text-sm font-semibold" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-semibold uppercase text-muted-foreground">Route Path</label>
                        <Input value={item.route_path || ''} onChange={e => { const d = [...draft]; d[i].route_path = e.target.value; setDraft(d); }} className="h-8 text-sm font-mono" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-semibold uppercase text-muted-foreground">Component</label>
                        <Input value={item.layout_component || ''} onChange={e => { const d = [...draft]; d[i].layout_component = e.target.value; setDraft(d); }} className="h-8 text-sm" />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Purpose</label>
                      <Textarea value={item.purpose || ''} onChange={e => { const d = [...draft]; d[i].purpose = e.target.value; setDraft(d); }} className="min-h-[60px] text-sm" />
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="text-destructive shrink-0 mt-4" onClick={() => { const d = [...draft]; d.splice(i, 1); setDraft(d); }}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
            <Button variant="outline" size="sm" className="w-full border-dashed" onClick={() => setDraft([...draft, { name: '', route_path: '', purpose: '', layout_component: 'StandardPage' }])}>
              <Plus className="w-4 h-4 mr-2" /> Add Row
            </Button>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          {!draft ? (
            <Button onClick={handleGenerate} disabled={isGenerating || !prompt.trim()} className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2">
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} Generate Draft
            </Button>
          ) : (
            <Button onClick={handleApply} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
              <CheckCircle2 className="w-4 h-4" /> Apply {draft.length} Pages
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── 2. Business Object Generator ──────────────────────────────────────────

export function BusinessObjectGeneratorDialog({ 
  open, onOpenChange, onApply, strategyContext 
}: { 
  open: boolean; onOpenChange: (open: boolean) => void; onApply: (drafts: any[]) => void; 
  strategyContext?: any;
}) {
  const { token } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<any[] | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const fullPrompt = `Generate a list of Domain Business Objects based on the overall strategy. User prompt: "${prompt}". 
Return ONLY a JSON array of objects with keys: "name" (PascalCase), "description", "object_type" (Master, Transactional, Reference), "attributes" (array of objects: "name", "type", "required", "description"), and "relationships" (array of objects: "relationship_type", "target_object_name", "source_cardinality", "target_cardinality", "description"). No markdown wrappers, pure JSON.`;
      
      const generated = await generateWithAI(token || '', fullPrompt, JSON.stringify(strategyContext));
      setDraft(Array.isArray(generated) ? generated : [generated]);
    } catch (e) {
      alert('Generation failed. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApply = () => {
    if (draft) {
      onApply(draft);
      onOpenChange(false);
      setDraft(null);
      setPrompt('');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => { onOpenChange(val); if (!val) { setDraft(null); setPrompt(''); } }}>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-blue-500">
            <Database className="w-5 h-5" /> Generate Business Objects
          </DialogTitle>
          <DialogDescription>
            Ask the AI to extract and generate the required domain entities.
          </DialogDescription>
        </DialogHeader>

        {!draft ? (
          <div className="space-y-4 py-4">
            <Textarea 
              placeholder="e.g. Generate core domain models..." 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {SUGGESTED_PROMPTS.BusinessObjectGenerator.map((suggestion, i) => (
                <Badge key={i} variant="secondary" className="cursor-pointer hover:bg-secondary/80 font-normal text-xs" onClick={() => setPrompt(suggestion)}>
                  {suggestion}
                </Badge>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-2">
            {draft.map((item, i) => (
              <Card key={i} className="shadow-sm">
                <CardContent className="p-4 flex gap-4">
                  <div className="flex-1 space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-semibold uppercase text-muted-foreground">Name</label>
                        <Input value={item.name || ''} onChange={e => { const d = [...draft]; d[i].name = e.target.value; setDraft(d); }} className="h-8 text-sm font-semibold" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-semibold uppercase text-muted-foreground">Type</label>
                        <select value={item.object_type || 'Master'} onChange={e => { const d = [...draft]; d[i].object_type = e.target.value; setDraft(d); }} className="w-full h-8 rounded-md border bg-transparent px-3 text-sm">
                          <option value="Master">Master</option>
                          <option value="Transactional">Transactional</option>
                          <option value="Reference">Reference</option>
                        </select>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Description</label>
                      <Textarea value={item.description || ''} onChange={e => { const d = [...draft]; d[i].description = e.target.value; setDraft(d); }} className="min-h-[60px] text-sm" />
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="text-destructive shrink-0 mt-4" onClick={() => { const d = [...draft]; d.splice(i, 1); setDraft(d); }}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
            <Button variant="outline" size="sm" className="w-full border-dashed" onClick={() => setDraft([...draft, { name: '', description: '', object_type: 'Master' }])}>
              <Plus className="w-4 h-4 mr-2" /> Add Row
            </Button>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          {!draft ? (
            <Button onClick={handleGenerate} disabled={isGenerating || !prompt.trim()} className="bg-blue-600 hover:bg-blue-700 text-white gap-2">
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} Generate Draft
            </Button>
          ) : (
            <Button onClick={handleApply} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
              <CheckCircle2 className="w-4 h-4" /> Apply {draft.length} Objects
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── 3. Flow Item Generator ────────────────────────────────────────────────

export function FlowItemGeneratorDialog({ 
  open, onOpenChange, onApply, entityName 
}: { 
  open: boolean; onOpenChange: (open: boolean) => void; onApply: (drafts: any[]) => void; 
  entityName: string;
}) {
  const { token } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<any[] | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const fullPrompt = `Generate a list of Flow Items (data packages) for "${entityName}" based on: "${prompt}". 
Return ONLY a JSON array of objects with keys: "name", "description", "flow_item_type" (Input Package, Review Package, Output Package, Decision Package, Generated Artifact), "schema_summary" (array of strings, e.g. ["id: string", "status: string"]), "source_type" (User, System, Agent), and "destination_type". No markdown wrappers, pure JSON.`;
      
      const generated = await generateWithAI(token || '', fullPrompt);
      setDraft(Array.isArray(generated) ? generated : [generated]);
    } catch (e) {
      alert('Generation failed. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApply = () => {
    if (draft) {
      onApply(draft);
      onOpenChange(false);
      setDraft(null);
      setPrompt('');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => { onOpenChange(val); if (!val) { setDraft(null); setPrompt(''); } }}>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-emerald-500">
            <Workflow className="w-5 h-5" /> Generate Flow Items
          </DialogTitle>
          <DialogDescription>
            Brainstorm data packages and flow items for "{entityName}".
          </DialogDescription>
        </DialogHeader>

        {!draft ? (
          <div className="space-y-4 py-4">
            <Textarea 
              placeholder={`e.g. Generate input/output flow items...`} 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {SUGGESTED_PROMPTS.FlowItemGenerator.map((suggestion, i) => (
                <Badge key={i} variant="secondary" className="cursor-pointer hover:bg-secondary/80 font-normal text-xs" onClick={() => setPrompt(suggestion)}>
                  {suggestion}
                </Badge>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-2">
            {draft.map((item, i) => (
              <Card key={i} className="shadow-sm">
                <CardContent className="p-4 flex gap-4">
                  <div className="flex-1 space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-semibold uppercase text-muted-foreground">Name</label>
                        <Input value={item.name || ''} onChange={e => { const d = [...draft]; d[i].name = e.target.value; setDraft(d); }} className="h-8 text-sm font-semibold" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-semibold uppercase text-muted-foreground">Type</label>
                        <select value={item.flow_item_type || 'Input Package'} onChange={e => { const d = [...draft]; d[i].flow_item_type = e.target.value; setDraft(d); }} className="w-full h-8 rounded-md border bg-transparent px-3 text-sm">
                          <option value="Input Package">Input Package</option>
                          <option value="Review Package">Review Package</option>
                          <option value="Output Package">Output Package</option>
                          <option value="Decision Package">Decision Package</option>
                          <option value="Generated Artifact">Generated Artifact</option>
                        </select>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Description</label>
                      <Textarea value={item.description || ''} onChange={e => { const d = [...draft]; d[i].description = e.target.value; setDraft(d); }} className="min-h-[60px] text-sm" />
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="text-destructive shrink-0 mt-4" onClick={() => { const d = [...draft]; d.splice(i, 1); setDraft(d); }}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
            <Button variant="outline" size="sm" className="w-full border-dashed" onClick={() => setDraft([...draft, { name: '', description: '', flow_item_type: 'Input Package' }])}>
              <Plus className="w-4 h-4 mr-2" /> Add Row
            </Button>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          {!draft ? (
            <Button onClick={handleGenerate} disabled={isGenerating || !prompt.trim()} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} Generate Draft
            </Button>
          ) : (
            <Button onClick={handleApply} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
              <CheckCircle2 className="w-4 h-4" /> Apply {draft.length} Items
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── 4. State Model Generator ──────────────────────────────────────────────

export function StateModelGeneratorDialog({ 
  open, onOpenChange, onApply, businessObjectName 
}: { 
  open: boolean; onOpenChange: (open: boolean) => void; onApply: (draft: any) => void; 
  businessObjectName: string;
}) {
  const { token } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<any | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const fullPrompt = `Generate a State Model for Business Object "${businessObjectName}" based on: "${prompt}". 
Return ONLY a JSON object with keys: "name" (e.g., "${businessObjectName} Lifecycle"), "states" (array of strings, ordered from initial to final), and "transitions" (array of objects: "from_state_name", "to_state_name", "trigger" string). No markdown wrappers, pure JSON.`;
      
      const generated = await generateWithAI(token || '', fullPrompt);
      setDraft(generated);
    } catch (e) {
      alert('Generation failed. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApply = () => {
    if (draft) {
      onApply(draft);
      onOpenChange(false);
      setDraft(null);
      setPrompt('');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => { onOpenChange(val); if (!val) { setDraft(null); setPrompt(''); } }}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-500">
            <Workflow className="w-5 h-5" /> Generate State Model
          </DialogTitle>
          <DialogDescription>
            Generate lifecycle states for {businessObjectName}.
          </DialogDescription>
        </DialogHeader>

        {!draft ? (
          <div className="space-y-4 py-4">
            <Textarea 
              placeholder={`e.g. Generate states for a standard approval flow...`} 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {SUGGESTED_PROMPTS.StateModelGenerator.map((suggestion, i) => (
                <Badge key={i} variant="secondary" className="cursor-pointer hover:bg-secondary/80 font-normal text-xs" onClick={() => setPrompt(suggestion)}>
                  {suggestion}
                </Badge>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold uppercase text-muted-foreground">Name</label>
              <Input value={draft.name || ''} onChange={e => setDraft({ ...draft, name: e.target.value })} className="h-8 text-sm font-semibold" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold uppercase text-muted-foreground">States (Comma separated)</label>
              <Textarea 
                value={(draft.states || []).join(', ')} 
                onChange={e => setDraft({ ...draft, states: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })} 
                className="min-h-[80px] text-sm" 
              />
              <p className="text-xs text-muted-foreground mt-2">The first state will be Initial, the last will be Final.</p>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          {!draft ? (
            <Button onClick={handleGenerate} disabled={isGenerating || !prompt.trim()} className="bg-amber-600 hover:bg-amber-700 text-white gap-2">
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} Generate Draft
            </Button>
          ) : (
            <Button onClick={handleApply} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
              <CheckCircle2 className="w-4 h-4" /> Apply Changes
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── 5. System Component Generator ────────────────────────────────────────

export function SystemComponentGeneratorDialog({ 
  open, onOpenChange, onApply, systemName 
}: { 
  open: boolean; onOpenChange: (open: boolean) => void; onApply: (drafts: any[]) => void; 
  systemName: string;
}) {
  const { token } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<any[] | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const fullPrompt = `Generate a list of technical System Components required for the Integration System "${systemName}" based on: "${prompt}". 
Return ONLY a JSON array of objects with keys: "name", "description", "type" (Application, Service, Database, External, Package). No markdown wrappers, pure JSON.`;
      
      const generated = await generateWithAI(token || '', fullPrompt);
      setDraft(Array.isArray(generated) ? generated : [generated]);
    } catch (e) {
      alert('Generation failed. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApply = () => {
    if (draft) {
      onApply(draft);
      onOpenChange(false);
      setDraft(null);
      setPrompt('');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => { onOpenChange(val); if (!val) { setDraft(null); setPrompt(''); } }}>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-violet-500">
            <Server className="w-5 h-5" /> Generate System Components
          </DialogTitle>
          <DialogDescription>
            Ask the AI to design the physical components for {systemName}.
          </DialogDescription>
        </DialogHeader>

        {!draft ? (
          <div className="space-y-4 py-4">
            <Textarea 
              placeholder={`e.g. Generate microservices and databases...`} 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {SUGGESTED_PROMPTS.SystemComponentGenerator.map((suggestion, i) => (
                <Badge key={i} variant="secondary" className="cursor-pointer hover:bg-secondary/80 font-normal text-xs" onClick={() => setPrompt(suggestion)}>
                  {suggestion}
                </Badge>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-2">
            {draft.map((item, i) => (
              <Card key={i} className="shadow-sm">
                <CardContent className="p-4 flex gap-4">
                  <div className="flex-1 space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-semibold uppercase text-muted-foreground">Name</label>
                        <Input value={item.name || ''} onChange={e => { const d = [...draft]; d[i].name = e.target.value; setDraft(d); }} className="h-8 text-sm font-semibold" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-semibold uppercase text-muted-foreground">Type</label>
                        <select value={item.type || 'Service'} onChange={e => { const d = [...draft]; d[i].type = e.target.value; setDraft(d); }} className="w-full h-8 rounded-md border bg-transparent px-3 text-sm">
                          <option value="Application">Application</option>
                          <option value="Service">Service</option>
                          <option value="Database">Database</option>
                          <option value="External">External</option>
                          <option value="Package">Package</option>
                        </select>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Description</label>
                      <Textarea value={item.description || ''} onChange={e => { const d = [...draft]; d[i].description = e.target.value; setDraft(d); }} className="min-h-[60px] text-sm" />
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="text-destructive shrink-0 mt-4" onClick={() => { const d = [...draft]; d.splice(i, 1); setDraft(d); }}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
            <Button variant="outline" size="sm" className="w-full border-dashed" onClick={() => setDraft([...draft, { name: '', description: '', type: 'Service' }])}>
              <Plus className="w-4 h-4 mr-2" /> Add Row
            </Button>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          {!draft ? (
            <Button onClick={handleGenerate} disabled={isGenerating || !prompt.trim()} className="bg-violet-600 hover:bg-violet-700 text-white gap-2">
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} Generate Draft
            </Button>
          ) : (
            <Button onClick={handleApply} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
              <CheckCircle2 className="w-4 h-4" /> Apply {draft.length} Components
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── 6. Bulk AI Generator ──────────────────────────────────────────────────

export function BulkArchitectureAIGeneratorDialog({ 
  open, onOpenChange, items, onApplyItem 
}: { 
  open: boolean; onOpenChange: (open: boolean) => void; items: any[]; onApplyItem: (item: any, drafts: any) => void; 
}) {
  const { token } = useAuth();
  const [progress, setProgress] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleBulkGenerate = async () => {
    setIsGenerating(true);
    setProgress(0);
    
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item.aiAssist) continue;
      
      const { dialogType, entityName } = item.aiAssist;
      
      try {
        let fullPrompt = '';
        if (dialogType === 'PageGenerator') fullPrompt = `Generate UI Pages for Use Case "${entityName}". Return ONLY a JSON array with keys: "name", "route_path", "purpose", "layout_component".`;
        else if (dialogType === 'BusinessObjectGenerator') fullPrompt = `Generate Domain Business Objects. Return ONLY a JSON array with keys: "name", "description", "object_type".`;
        else if (dialogType === 'StateModelGenerator') fullPrompt = `Generate a State Model for Business Object "${entityName}". Return ONLY a JSON object with keys: "name", "states" (array of strings).`;
        else if (dialogType === 'FlowItemGenerator') fullPrompt = `Generate Flow Items for "${entityName}". Return ONLY a JSON array with keys: "name", "description", "flow_item_type".`;
        else if (dialogType === 'SystemComponentGenerator') fullPrompt = `Generate System Components for "${entityName}". Return ONLY a JSON array with keys: "name", "description", "type".`;
        else fullPrompt = `Generate Strategy Elements (L2 Functions) based on the Orphaned Architecture Entity "${entityName}". Return ONLY a JSON array with keys: "name", "description".`;

        const generated = await generateWithAI(token || '', fullPrompt);
        
        const draft = dialogType === 'StateModelGenerator' 
          ? generated 
          : (Array.isArray(generated) ? generated : [generated]);
          
        onApplyItem(item, draft);
      } catch (err) {
        console.error('Failed to generate item', item.id, err);
      }
      setProgress(Math.round(((i + 1) / items.length) * 100));
    }
    
    setIsGenerating(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={isGenerating ? undefined : onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-violet-500" /> Bulk AI Complete
          </DialogTitle>
          <DialogDescription>
            Automatically generate the missing architecture elements using AI.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <p className="text-sm text-muted-foreground">
            You are about to automatically generate missing definitions for <strong>{items.length}</strong> items. 
            The AI will use context from your strategy layer to propose and apply structural changes.
          </p>

          {isGenerating && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Generating...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div className="bg-violet-600 h-full transition-all duration-300 ease-in-out" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isGenerating}>Cancel</Button>
          <Button onClick={handleBulkGenerate} disabled={isGenerating || items.length === 0} className="bg-violet-600 hover:bg-violet-700 text-white gap-2">
            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} Start Bulk Generation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── 7. Reverse Synthesizer Dialog (Bottom-Up) ─────────────────────────────

export function ReverseSynthesizerDialog({ 
  open, onOpenChange, onApply, targetDomain, entityName, dialogTitle, dialogDescription 
}: { 
  open: boolean; onOpenChange: (open: boolean) => void; onApply: (drafts: any[]) => void; 
  targetDomain: string; entityName: string; dialogTitle: string; dialogDescription: string;
}) {
  const { token } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<any[] | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const fullPrompt = `Generate Strategy Elements (L2 Functions) for the Domain "${targetDomain}" based on the Orphaned Architecture Entity "${entityName}" and user prompt: "${prompt}". 
Return ONLY a JSON array of objects with keys: "name", "description". No markdown wrappers, pure JSON.`;
      
      const generated = await generateWithAI(token || '', fullPrompt);
      setDraft(Array.isArray(generated) ? generated : [generated]);
    } catch (e) {
      alert('Generation failed. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApply = () => {
    if (draft) {
      onApply(draft);
      onOpenChange(false);
      setDraft(null);
      setPrompt('');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => { onOpenChange(val); if (!val) { setDraft(null); setPrompt(''); } }}>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-rose-500">
            <Sparkles className="w-5 h-5" /> {dialogTitle}
          </DialogTitle>
          <DialogDescription>
            {dialogDescription}
          </DialogDescription>
        </DialogHeader>

        {!draft ? (
          <div className="space-y-4 py-4">
            <Textarea 
              placeholder={`e.g. Generate strategy for ${entityName}...`} 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {SUGGESTED_PROMPTS.ReverseSynthesizer.map((suggestion, i) => (
                <Badge key={i} variant="secondary" className="cursor-pointer hover:bg-secondary/80 font-normal text-xs" onClick={() => setPrompt(suggestion)}>
                  {suggestion}
                </Badge>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-2">
            {draft.map((item, i) => (
              <Card key={i} className="shadow-sm border-rose-100">
                <CardContent className="p-4 flex gap-4">
                  <div className="flex-1 space-y-3">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Name</label>
                      <Input value={item.name || ''} onChange={e => { const d = [...draft]; d[i].name = e.target.value; setDraft(d); }} className="h-8 text-sm font-semibold" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Description</label>
                      <Textarea value={item.description || ''} onChange={e => { const d = [...draft]; d[i].description = e.target.value; setDraft(d); }} className="min-h-[60px] text-sm" />
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="text-destructive shrink-0 mt-4" onClick={() => { const d = [...draft]; d.splice(i, 1); setDraft(d); }}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
            <Button variant="outline" size="sm" className="w-full border-dashed" onClick={() => setDraft([...draft, { name: '', description: '' }])}>
              <Plus className="w-4 h-4 mr-2" /> Add Row
            </Button>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          {!draft ? (
            <Button onClick={handleGenerate} disabled={isGenerating || !prompt.trim()} className="bg-rose-600 hover:bg-rose-700 text-white gap-2">
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} Synthesize Upstream
            </Button>
          ) : (
            <Button onClick={handleApply} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
              <CheckCircle2 className="w-4 h-4" /> Apply {draft.length} Strategy Items
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── 8. Global Architecture Orchestrator ───────────────────────────────────

export function GlobalArchitectureOrchestratorDialog({ 
  open, onOpenChange, strategy, onApplyAll, projectStatus 
}: { 
  open: boolean; onOpenChange: (open: boolean) => void; strategy: any; onApplyAll: (architecturePayload: any) => void; projectStatus?: string; 
}) {
  const { token } = useAuth();
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const showWarning = projectStatus === 'Published' || projectStatus === 'Active';

  const steps = [
    { id: 'info', name: 'Information Architecture (Business Objects)', icon: Database },
    { id: 'process', name: 'Process Architecture (Flows & State Models)', icon: Workflow },
    { id: 'experience', name: 'Experience Architecture (Pages)', icon: FileText },
    { id: 'resources', name: 'Resource Architecture (System Components)', icon: Server },
  ];

  const handleGlobalGenerate = async () => {
    setIsGenerating(true);
    setError(null);
    setCurrentStep(1);

    try {
      // We will build up the architecture layer step-by-step to feed into the next prompt
      const normalizeArray = (val: any) => {
        if (!val) return [];
        if (Array.isArray(val)) return val;
        if (typeof val === 'object') return Object.values(val).flat();
        return [];
      };

      const generatedArchitecture: any = {
        business_objects: [],
        flow_items: [],
        state_models: [],
        pages: [],
        system_components: []
      };

      const baseContext = JSON.stringify({
        use_cases: strategy.functions?.use_cases?.map((uc:any) => ({ id: uc.function_id, name: uc.name, desc: uc.description })),
        workflows: strategy.functions?.workflow_steps?.map((ws:any) => ({ id: ws.function_id, name: ws.name, desc: ws.description })),
        systems: strategy.functions?.systems?.map((sys:any) => ({ id: sys.function_id, name: sys.name, desc: sys.description })),
      });

      // --- Pass 1: Information ---
      setCurrentStep(1);
      const prompt1 = `Based on the following Strategy Context, generate the core Information Architecture. Return ONLY a JSON array of Business Objects with keys: "name", "description", "object_type", "attributes" (array of objects: "name", "type", "required" boolean, "description"), and "relationships" (array of objects: "relationship_type", "target_object_name", "source_cardinality", "target_cardinality", "description"). 
CRITICAL: You MUST generate at least 3 attributes and at least 1 relationship for EVERY SINGLE Business Object you create. Do not leave these arrays empty.
Strategy Context: ${baseContext}`;
      generatedArchitecture.business_objects = normalizeArray(await generateWithAI(token || '', prompt1));

      // --- Pass 2: Process ---
      setCurrentStep(2);
      const prompt2 = `Based on the Strategy Context and the newly defined Business Objects, generate the Process Architecture (Flow Items AND State Models). A Flow Item represents a payload of data. A State Model represents the lifecycle of a Business Object.
Return ONLY a JSON object with two keys: "flow_items" (array with keys: "name", "description", "flow_item_type", "schema_summary" (array of strings), "source_type", "destination_type", "linked_strategy_ref" (must be an id from use_cases or workflows), "linked_bo_names") and "state_models" (array with keys: "name", "states" [array of strings], "transitions" (array of objects: "from_state_name", "to_state_name", "trigger"), "applies_to_bo_name").
CRITICAL: You MUST generate at least one Flow Item for EVERY SINGLE use_case AND EVERY SINGLE workflow provided in the context. Do not skip any.
CRITICAL: You MUST generate exactly one State Model for EVERY SINGLE Business Object provided in the context. Do not skip any.
Strategy Context: ${baseContext}
Business Objects: ${JSON.stringify(generatedArchitecture.business_objects.map((b:any) => ({ name: b.name, desc: b.description })))}`;
      const processRes = await generateWithAI(token || '', prompt2);
      generatedArchitecture.flow_items = normalizeArray(processRes.flow_items);
      generatedArchitecture.state_models = normalizeArray(processRes.state_models);

      // --- Pass 3: Experience ---
      setCurrentStep(3);
      const prompt3 = `Based on the Strategy Context, Business Objects, and Flow Items, generate the Experience Architecture (UI Pages). 
Return ONLY a JSON array of Pages with keys: "name", "route_path", "purpose", "layout_component" (e.g. Standard Layout), "is_public" (boolean), "required_roles" (array of strings), and "linked_strategy_ref" (the ID of the Use Case it implements).
CRITICAL: You MUST generate at least one Page for EVERY SINGLE use_case provided in the context. Do not skip any.
Strategy Context: ${baseContext}
Flow Items: ${JSON.stringify(generatedArchitecture.flow_items.map((f:any) => f.name))}`;
      generatedArchitecture.pages = normalizeArray(await generateWithAI(token || '', prompt3));

      // --- Pass 4: Resources ---
      setCurrentStep(4);
      const prompt4 = `Based on the Strategy Context and Flow Items, generate the Resources Architecture (System Components). 
Return ONLY a JSON array of System Components with keys: "name", "description", "type" (e.g., Microservice, API Gateway), and "linked_strategy_ref" (the ID of the Integration System it implements).
CRITICAL: You MUST generate at least one System Component for EVERY SINGLE system provided in the context. Do not skip any.
Strategy Context: ${baseContext}
Flow Items: ${JSON.stringify(generatedArchitecture.flow_items.map((f:any) => f.name))}`;
      generatedArchitecture.system_components = normalizeArray(await generateWithAI(token || '', prompt4));

      // Finalize
      onApplyAll(generatedArchitecture);
      onOpenChange(false);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Generation failed.');
    } finally {
      setIsGenerating(false);
      setCurrentStep(0);
    }
  };

  return (
    <Dialog open={open} onOpenChange={isGenerating ? undefined : onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-500" /> Global Architecture Engine
          </DialogTitle>
          <DialogDescription>
            The AI orchestrator will analyze your entire Strategy layer and generate a fully cohesive Architecture across 4 passes.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {showWarning && !isGenerating && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-md space-y-2">
              <div className="flex items-center gap-2 text-rose-700 font-semibold">
                <AlertTriangle className="w-5 h-5" />
                Destructive Action Warning
              </div>
              <p className="text-sm text-rose-600">
                This blueprint is currently <strong>{projectStatus}</strong>. Regenerating the global architecture will perform a "Clear and Rebuild", wiping existing architectural objects and strategy back-references. This may cause schema drift and data loss in the runtime environment.
              </p>
              <label className="flex items-center gap-2 mt-2 text-sm text-rose-700 cursor-pointer">
                <input type="checkbox" checked={acknowledged} onChange={e => setAcknowledged(e.target.checked)} className="rounded border-rose-300 text-rose-600 focus:ring-rose-500" />
                I acknowledge the risk and want to proceed.
              </label>
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            This operation will generate Business Objects, Flow Items, State Models, Pages, and System Components all at once, ensuring perfect cross-domain traceability.
          </p>

          <div className="space-y-3">
            {steps.map((step, idx) => {
              const StepIcon = step.icon;
              const isPast = currentStep > idx + 1;
              const isCurrent = currentStep === idx + 1;

              return (
                <div key={step.id} className={`flex items-center gap-3 p-3 border rounded-lg transition-colors ${isCurrent ? 'bg-indigo-50 border-indigo-200' : isPast ? 'bg-emerald-50 border-emerald-200 opacity-80' : 'bg-muted/30 border-border/50 opacity-60'}`}>
                  {isPast ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : isCurrent ? (
                    <Loader2 className="w-5 h-5 text-indigo-600 animate-spin" />
                  ) : (
                    <StepIcon className="w-5 h-5 text-muted-foreground" />
                  )}
                  <span className={`text-sm font-medium ${isCurrent ? 'text-indigo-700' : isPast ? 'text-emerald-700' : 'text-muted-foreground'}`}>
                    Pass {idx + 1}: {step.name}
                  </span>
                </div>
              );
            })}
          </div>

          {error && (
            <div className="p-3 bg-rose-50 text-rose-700 text-sm rounded-md border border-rose-200">
              {error}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isGenerating}>Cancel</Button>
          <Button onClick={handleGlobalGenerate} disabled={isGenerating || (showWarning && !acknowledged)} className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2">
            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} 
            {isGenerating ? 'Orchestrating...' : 'Generate Full Architecture'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
