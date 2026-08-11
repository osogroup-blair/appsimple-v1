import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, Button, Input, Textarea, Card, CardContent, Badge } from '@appsimple/ui';
import { Sparkles, CheckCircle2, Loader2, Trash2, Plus, Layers, Network, Zap, Users, Box, Shield, Workflow, FileText, Activity } from 'lucide-react';
import { useAuth } from '../../core/providers/auth-provider';

// ─── Shared Utilities ────────────────────────────────────────────────────────

const DOMAIN_ICONS: Record<string, React.ElementType> = {
  Experience: Users, Agent: Zap, Workflow: Workflow,
  Integration: Shield, Foundation: Box,
};

const L2_TERM: Record<string, string> = {
  Experience: 'Use Cases', Agent: 'Skills', Workflow: 'Workflow Steps',
  Integration: 'Systems', Foundation: 'Subsystems',
};

const SUGGESTED_PROMPTS = {
  L1Details: {
    Experience: ["Focus on intuitive user onboarding", "Design for an enterprise admin portal", "Optimize for mobile-first engagement"],
    Agent: ["Optimize for autonomous decision making", "Act as a helpful customer support assistant", "Focus on strict human-in-the-loop oversight"],
    Workflow: ["Focus on straight-through processing", "Design for complex multi-stage approvals", "Prioritize robust error handling and retries"],
    Integration: ["Prioritize high-throughput real-time sync", "Focus on secure batched data transfers", "Design for eventual consistency"],
    Foundation: ["Ensure high availability and auto-scaling", "Optimize for strict compliance and auditing", "Focus on centralized data governance"]
  },
  L2List: {
    Experience: ["Generate core user-facing features", "Brainstorm administrative management views", "List dashboard and reporting features"],
    Agent: ["List specialized skills for data analysis", "Brainstorm skills for natural language understanding", "Generate tasks for system automation"],
    Workflow: ["Generate sequential processing steps", "List steps including manual review gates", "Brainstorm parallel execution branches"],
    Integration: ["List endpoints for CRUD operations", "Brainstorm webhook listeners and event publishers", "Generate data transformation pipelines"],
    Foundation: ["List core service components", "Brainstorm caching and storage subsystems", "Generate security and auth services"]
  },
  L2Details: {
    Experience: ["Focus on accessibility and responsive design", "Optimize for power-user efficiency", "Ensure seamless error state handling"],
    Agent: ["Ensure deterministic output formatting", "Focus on conversational context retention", "Optimize for rapid tool execution"],
    Workflow: ["Focus on transaction atomicity", "Ensure idempotency for retries", "Optimize for long-running state tracking"],
    Integration: ["Prioritize payload validation", "Ensure backward compatibility", "Focus on rate-limiting and backoff"],
    Foundation: ["Optimize for low-latency queries", "Ensure zero-downtime deployments", "Focus on disaster recovery readiness"]
  },
  L3List: {
    Experience: ["Generate stories for the happy path", "Focus on edge cases and error handling", "Include stories for accessibility compliance"],
    Agent: ["Include tools for fetching external data", "Focus on data validation and formatting tools", "Generate tools for state manipulation"],
    Workflow: ["List actions for data transformation", "Generate notification and alerting actions", "Focus on external system triggers"],
    Integration: ["Generate GET and POST specs", "Focus on error response schemas", "List pagination and filtering endpoints"],
    Foundation: ["Generate environment-specific variables", "List secrets and credential configs", "Focus on resource scaling parameters"]
  },
  AcceptanceCriteria: [
    "Focus on standard happy-path scenarios",
    "Generate edge cases and error handling",
    "Include performance and security criteria",
    "Focus on boundary testing and invalid inputs"
  ],
  TestCases: [
    "Generate 3 positive and 2 negative edge cases",
    "Focus on boundary testing and invalid inputs",
    "Cover standard happy-path scenarios",
    "Include performance and concurrency edge cases"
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

// ─── 1. L1 Details Generator ────────────────────────────────────────────────

export function L1DetailsGeneratorDialog({ 
  open, onOpenChange, onApply, domain, capabilityName 
}: { 
  open: boolean; onOpenChange: (open: boolean) => void; onApply: (draft: any) => void; 
  domain: string; capabilityName: string; 
}) {
  const { token } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<any | null>(null);

  const Icon = DOMAIN_ICONS[domain] || Sparkles;

  const getDomainSpecificPromptFields = () => {
    switch(domain) {
      case 'Agent': return '"autonomy_level" (Human-in-the-loop, Supervised, Autonomous), "model_preference" (e.g., gpt-4-turbo), "escalation_rules" (array of strings)';
      case 'Workflow': return '"trigger_type" (CRON, Webhook, Manual, Event), "sla_duration" (e.g., 2h), "inputs" (array of strings), "outputs" (array of strings)';
      case 'Experience': return '"delivery_channels" (array of strings), "audience_segment" (string)';
      case 'Integration': return '"protocol" (REST, GraphQL, gRPC, WebSocket, SOAP), "vendor_support_tier" (string)';
      case 'Foundation': return '"compliance_standards" (array of strings), "deployment_region" (string)';
      default: return '';
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const fullPrompt = `Generate capability details for a ${domain} capability named "${capabilityName}" based on this input: "${prompt}". 
Return ONLY a JSON object with keys: "description", "complexity" (Low, Medium, High), "effort" (number as string, e.g. "5").
Additionally, include these domain-specific keys: ${getDomainSpecificPromptFields()}.
No markdown wrappers, pure JSON.`;
      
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
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-violet-500">
            <Icon className="w-5 h-5" /> Generate {domain} Details
          </DialogTitle>
          <DialogDescription>
            Provide instructions to generate the details and specific configurations for this {domain} capability.
          </DialogDescription>
        </DialogHeader>

        {!draft ? (
          <div className="space-y-4 py-4">
            <Textarea 
              placeholder={`e.g. This ${domain} handles core logic and operates mostly autonomously...`} 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {(SUGGESTED_PROMPTS.L1Details[domain as keyof typeof SUGGESTED_PROMPTS.L1Details] || []).map((suggestion, i) => (
                <Badge 
                  key={i} 
                  variant="secondary" 
                  className="cursor-pointer hover:bg-secondary/80 font-normal text-xs transition-colors"
                  onClick={() => setPrompt(suggestion)}
                >
                  {suggestion}
                </Badge>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-muted-foreground">Description</label>
              <Textarea value={draft.description || ''} onChange={e => setDraft({ ...draft, description: e.target.value })} className="min-h-[80px] text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-muted-foreground">Complexity</label>
                <select value={draft.complexity || 'Medium'} onChange={e => setDraft({ ...draft, complexity: e.target.value })} className="w-full h-9 rounded-md border bg-transparent px-3 text-sm">
                  <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-muted-foreground">Effort (pts)</label>
                <Input value={draft.effort || ''} onChange={e => setDraft({ ...draft, effort: e.target.value })} className="text-sm font-mono" />
              </div>
            </div>
            
            {/* Domain Specific Fields mapping for draft review */}
            {Object.keys(draft).filter(k => !['description', 'complexity', 'effort'].includes(k)).map(key => (
              <div key={key} className="space-y-1.5">
                <label className="text-[10px] font-semibold uppercase text-muted-foreground">{key.replace('_', ' ')}</label>
                {Array.isArray(draft[key]) ? (
                  <Input value={draft[key].join(', ')} onChange={e => setDraft({ ...draft, [key]: e.target.value.split(',').map((s: string) => s.trim()) })} className="text-sm" />
                ) : (
                  <Input value={draft[key] || ''} onChange={e => setDraft({ ...draft, [key]: e.target.value })} className="text-sm" />
                )}
              </div>
            ))}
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
              <CheckCircle2 className="w-4 h-4" /> Apply Changes
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── 2. L2 List Generator (Execution Board Bulk Add) ─────────────────────────

export function L2ListGeneratorDialog({ 
  open, onOpenChange, onApply, domain, capabilityName 
}: { 
  open: boolean; onOpenChange: (open: boolean) => void; onApply: (drafts: any[]) => void; 
  domain: string; capabilityName: string; 
}) {
  const { token } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<any[] | null>(null);

  const term = L2_TERM[domain] || 'Functions';

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const fullPrompt = `Generate a list of ${term} for a ${domain} capability named "${capabilityName}" based on this input: "${prompt}". 
Return ONLY a JSON array of objects with keys: "name", "description". No markdown wrappers, pure JSON.`;
      
      const generated = await generateWithAI(token || '', fullPrompt);
      setDraft(Array.isArray(generated) ? generated : []);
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
            <Layers className="w-5 h-5" /> Generate {term}
          </DialogTitle>
          <DialogDescription>
            Ask the AI to brainstorm and generate a list of {term.toLowerCase()} for {capabilityName}.
          </DialogDescription>
        </DialogHeader>

        {!draft ? (
          <div className="space-y-4 py-4">
            <Textarea 
              placeholder={`e.g. Generate 3 ${term.toLowerCase()} related to user onboarding...`} 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {(SUGGESTED_PROMPTS.L2List[domain as keyof typeof SUGGESTED_PROMPTS.L2List] || []).map((suggestion, i) => (
                <Badge 
                  key={i} 
                  variant="secondary" 
                  className="cursor-pointer hover:bg-secondary/80 font-normal text-xs transition-colors"
                  onClick={() => setPrompt(suggestion)}
                >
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
            <Button onClick={handleGenerate} disabled={isGenerating || !prompt.trim()} className="bg-violet-600 hover:bg-violet-700 text-white gap-2">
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

// ─── 3. L2 Details Generator ────────────────────────────────────────────────

export function L2DetailsGeneratorDialog({ 
  open, onOpenChange, onApply, domain, functionName 
}: { 
  open: boolean; onOpenChange: (open: boolean) => void; onApply: (draft: any) => void; 
  domain: string; functionName: string; 
}) {
  const { token } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<any | null>(null);

  const termSingular = L2_TERM[domain] ? L2_TERM[domain].slice(0, -1) : 'Function';

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const fullPrompt = `Generate specific details for a ${termSingular} named "${functionName}" (Domain: ${domain}) based on this input: "${prompt}". 
Return ONLY a JSON object with keys: "description", "complexity" (Low, Medium, High), "effort" (number as string).
No markdown wrappers, pure JSON.`;
      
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
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-violet-500">
            <Network className="w-5 h-5" /> Generate {termSingular} Details
          </DialogTitle>
          <DialogDescription>
            Provide instructions to refine the description, complexity, and effort for this specific {termSingular.toLowerCase()}.
          </DialogDescription>
        </DialogHeader>

        {!draft ? (
          <div className="space-y-4 py-4">
            <Textarea 
              placeholder={`e.g. This ${termSingular.toLowerCase()} should handle high throughput...`} 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {(SUGGESTED_PROMPTS.L2Details[domain as keyof typeof SUGGESTED_PROMPTS.L2Details] || []).map((suggestion, i) => (
                <Badge 
                  key={i} 
                  variant="secondary" 
                  className="cursor-pointer hover:bg-secondary/80 font-normal text-xs transition-colors"
                  onClick={() => setPrompt(suggestion)}
                >
                  {suggestion}
                </Badge>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-muted-foreground">Description</label>
              <Textarea value={draft.description || ''} onChange={e => setDraft({ ...draft, description: e.target.value })} className="min-h-[80px] text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-muted-foreground">Complexity</label>
                <select value={draft.complexity || 'Medium'} onChange={e => setDraft({ ...draft, complexity: e.target.value })} className="w-full h-9 rounded-md border bg-transparent px-3 text-sm">
                  <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-muted-foreground">Effort (pts)</label>
                <Input value={draft.effort || ''} onChange={e => setDraft({ ...draft, effort: e.target.value })} className="text-sm font-mono" />
              </div>
            </div>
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
              <CheckCircle2 className="w-4 h-4" /> Apply Changes
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


// ─── 4. L3 List Generator ──────────────────────────────────────────────────

export function L3ListGeneratorDialog({ 
  open, onOpenChange, onApply, domain, functionName, itemLabel 
}: { 
  open: boolean; onOpenChange: (open: boolean) => void; onApply: (drafts: any[]) => void; 
  domain: string; functionName: string; itemLabel: string;
}) {
  const { token } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<any[] | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const fullPrompt = `Generate a list of ${itemLabel} for a ${domain} function named "${functionName}" based on this input: "${prompt}". 
Return ONLY a JSON array of objects with keys: "name", "description". No markdown wrappers, pure JSON.`;
      
      const generated = await generateWithAI(token || '', fullPrompt);
      setDraft(Array.isArray(generated) ? generated : []);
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
            <FileText className="w-5 h-5" /> Generate {itemLabel}
          </DialogTitle>
          <DialogDescription>
            Ask the AI to brainstorm and generate a list of {itemLabel.toLowerCase()} for {functionName}.
          </DialogDescription>
        </DialogHeader>

        {!draft ? (
          <div className="space-y-4 py-4">
            <Textarea 
              placeholder={`e.g. Generate 3 ${itemLabel.toLowerCase()} related to error handling...`} 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {(SUGGESTED_PROMPTS.L3List[domain as keyof typeof SUGGESTED_PROMPTS.L3List] || []).map((suggestion, i) => (
                <Badge 
                  key={i} 
                  variant="secondary" 
                  className="cursor-pointer hover:bg-secondary/80 font-normal text-xs transition-colors"
                  onClick={() => setPrompt(suggestion)}
                >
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
            <Button onClick={handleGenerate} disabled={isGenerating || !prompt.trim()} className="bg-violet-600 hover:bg-violet-700 text-white gap-2">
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

// ─── 5. Test Cases Generator ──────────────────────────────────────────────

export function TestCasesGeneratorDialog({ 
  open, onOpenChange, onApply, functionName 
}: { 
  open: boolean; onOpenChange: (open: boolean) => void; onApply: (drafts: any[]) => void; 
  functionName: string;
}) {
  const { token } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<any[] | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const fullPrompt = `Generate a list of Test Cases for a function named "${functionName}" based on this input: "${prompt}". 
Return ONLY a JSON array of objects with keys: "test_case", "expected_result". No markdown wrappers, pure JSON.`;
      
      const generated = await generateWithAI(token || '', fullPrompt);
      setDraft(Array.isArray(generated) ? generated : []);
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
            <Activity className="w-5 h-5" /> Generate Test Cases
          </DialogTitle>
          <DialogDescription>
            Ask the AI to generate positive and negative test cases for {functionName}.
          </DialogDescription>
        </DialogHeader>

        {!draft ? (
          <div className="space-y-4 py-4">
            <Textarea 
              placeholder="e.g. Generate 3 positive and 2 negative edge cases..." 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {SUGGESTED_PROMPTS.TestCases.map((suggestion, i) => (
                <Badge 
                  key={i} 
                  variant="secondary" 
                  className="cursor-pointer hover:bg-secondary/80 font-normal text-xs transition-colors"
                  onClick={() => setPrompt(suggestion)}
                >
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
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Test Case</label>
                      <Input value={item.test_case || ''} onChange={e => { const d = [...draft]; d[i].test_case = e.target.value; setDraft(d); }} className="h-8 text-sm font-semibold" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Expected Result</label>
                      <Textarea value={item.expected_result || ''} onChange={e => { const d = [...draft]; d[i].expected_result = e.target.value; setDraft(d); }} className="min-h-[60px] text-sm" />
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="text-destructive shrink-0 mt-4" onClick={() => { const d = [...draft]; d.splice(i, 1); setDraft(d); }}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
            <Button variant="outline" size="sm" className="w-full border-dashed" onClick={() => setDraft([...draft, { test_case: '', expected_result: '' }])}>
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
              <CheckCircle2 className="w-4 h-4" /> Apply {draft.length} Test Cases
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


// ─── 6. Acceptance Criteria Generator ──────────────────────────────────────────────

export function AcceptanceCriteriaGeneratorDialog({ 
  open, onOpenChange, onApply, itemName, itemDescription 
}: { 
  open: boolean; onOpenChange: (open: boolean) => void; onApply: (drafts: any[]) => void; 
  itemName: string; itemDescription: string;
}) {
  const { token } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<any[] | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const fullPrompt = `Generate a list of Acceptance Criteria (Given/When/Then format) for an item named "${itemName}" (Description: ${itemDescription || 'None'}) based on this input: "${prompt}". 
Return ONLY a JSON array of objects with keys: "given", "when", "then". No markdown wrappers, pure JSON.`;
      
      const generated = await generateWithAI(token || '', fullPrompt);
      setDraft(Array.isArray(generated) ? generated : []);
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
            <Sparkles className="w-5 h-5" /> Generate Acceptance Criteria
          </DialogTitle>
          <DialogDescription>
            Ask the AI to generate Given/When/Then criteria for {itemName}.
          </DialogDescription>
        </DialogHeader>

        {!draft ? (
          <div className="space-y-4 py-4">
            <Textarea 
              placeholder="e.g. Generate edge cases and error handling..." 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {SUGGESTED_PROMPTS.AcceptanceCriteria.map((suggestion, i) => (
                <Badge 
                  key={i} 
                  variant="secondary" 
                  className="cursor-pointer hover:bg-secondary/80 font-normal text-xs transition-colors"
                  onClick={() => setPrompt(suggestion)}
                >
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
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Given</label>
                      <Input value={item.given || ''} onChange={e => { const d = [...draft]; d[i].given = e.target.value; setDraft(d); }} className="h-8 text-sm" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">When</label>
                      <Input value={item.when || ''} onChange={e => { const d = [...draft]; d[i].when = e.target.value; setDraft(d); }} className="h-8 text-sm" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Then</label>
                      <Input value={item.then || ''} onChange={e => { const d = [...draft]; d[i].then = e.target.value; setDraft(d); }} className="h-8 text-sm" />
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="text-destructive shrink-0 mt-4" onClick={() => { const d = [...draft]; d.splice(i, 1); setDraft(d); }}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
            <Button variant="outline" size="sm" className="w-full border-dashed" onClick={() => setDraft([...draft, { given: '', when: '', then: '' }])}>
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
              <CheckCircle2 className="w-4 h-4" /> Apply {draft.length} Criteria
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
