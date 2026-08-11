import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, Button, Input, Textarea, Card, CardContent } from '@appsimple/ui';
import { Sparkles, CheckCircle2, Loader2, Trash2, Plus } from 'lucide-react';
import { useAuth } from '../../core/providers/auth-provider';

// ─── Business Context Generator ─────────────────────────────────────────────

export function ContextGeneratorDialog({ open, onOpenChange, onApply }: { open: boolean, onOpenChange: (open: boolean) => void, onApply: (draft: any) => void }) {
  const { token } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<{ introduction: string; problem_statement: string; solution_statement: string } | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const fullPrompt = `Generate business context based on this input: "${prompt}". Return ONLY a JSON object with keys: "introduction", "problem_statement", "solution_statement". No markdown wrappers, pure JSON.`;
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ agentId: 'blueprint-architect', message: fullPrompt })
      });
      const data = await res.json();
      const generated = JSON.parse(data.text.trim().replace(/^```json/, '').replace(/```$/, ''));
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
            <Sparkles className="w-5 h-5" /> Generate Business Context
          </DialogTitle>
          <DialogDescription>
            Provide a high-level goal or description of your application, and the AI will draft the problem and solution statements.
          </DialogDescription>
        </DialogHeader>

        {!draft ? (
          <div className="space-y-4 py-4">
            <Textarea 
              placeholder="e.g. An application for local dog walkers to connect with pet owners, track walks, and manage payments..." 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
          </div>
        ) : (
          <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-2">
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase text-muted-foreground">Introduction</label>
              <Textarea 
                value={draft.introduction} 
                onChange={e => setDraft({ ...draft, introduction: e.target.value })}
                className="min-h-[80px] text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase text-muted-foreground">Problem Statement</label>
              <Textarea 
                value={draft.problem_statement} 
                onChange={e => setDraft({ ...draft, problem_statement: e.target.value })}
                className="min-h-[80px] text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase text-muted-foreground">Solution Statement</label>
              <Textarea 
                value={draft.solution_statement} 
                onChange={e => setDraft({ ...draft, solution_statement: e.target.value })}
                className="min-h-[80px] text-sm"
              />
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          {!draft ? (
            <Button onClick={handleGenerate} disabled={isGenerating || !prompt.trim()} className="bg-violet-600 hover:bg-violet-700 text-white gap-2">
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Draft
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

// ─── Success Metrics Generator ─────────────────────────────────────────────

export function MetricsGeneratorDialog({ open, onOpenChange, onApply }: { open: boolean, onOpenChange: (open: boolean) => void, onApply: (draft: any[]) => void }) {
  const { token } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<any[] | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const fullPrompt = `Generate success metrics based on this input: "${prompt}". Return ONLY a JSON array of objects with keys: "name", "measurement", "baseline", "target". No markdown wrappers, pure JSON.`;
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ agentId: 'blueprint-architect', message: fullPrompt })
      });
      const data = await res.json();
      const generated = JSON.parse(data.text.trim().replace(/^```json/, '').replace(/```$/, ''));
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

  const updateDraftItem = (index: number, field: string, value: string) => {
    if (!draft) return;
    const newDraft = [...draft];
    newDraft[index] = { ...newDraft[index], [field]: value };
    setDraft(newDraft);
  };

  const removeDraftItem = (index: number) => {
    if (!draft) return;
    const newDraft = [...draft];
    newDraft.splice(index, 1);
    setDraft(newDraft);
  };

  return (
    <Dialog open={open} onOpenChange={(val) => { onOpenChange(val); if (!val) { setDraft(null); setPrompt(''); } }}>
      <DialogContent className="sm:max-w-[800px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-violet-500">
            <Sparkles className="w-5 h-5" /> Generate Success Metrics
          </DialogTitle>
          <DialogDescription>
            Describe your business objectives and the AI will draft standard KPIs and measurements for you.
          </DialogDescription>
        </DialogHeader>

        {!draft ? (
          <div className="space-y-4 py-4">
            <Textarea 
              placeholder="e.g. We want to increase user retention, reduce customer support tickets, and speed up onboarding..." 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
          </div>
        ) : (
          <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-2">
            {draft.length === 0 && <p className="text-sm text-muted-foreground italic">No metrics generated.</p>}
            {draft.map((item, i) => (
              <Card key={i} className="shadow-sm">
                <CardContent className="p-4 flex gap-4">
                  <div className="flex-1 grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Metric Name</label>
                      <Input value={item.name || ''} onChange={e => updateDraftItem(i, 'name', e.target.value)} className="h-8 text-sm" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Measurement</label>
                      <Input value={item.measurement || ''} onChange={e => updateDraftItem(i, 'measurement', e.target.value)} className="h-8 text-sm" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Baseline</label>
                      <Input value={item.baseline || ''} onChange={e => updateDraftItem(i, 'baseline', e.target.value)} className="h-8 text-sm" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Target</label>
                      <Input value={item.target || ''} onChange={e => updateDraftItem(i, 'target', e.target.value)} className="h-8 text-sm" />
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="text-destructive shrink-0 mt-4" onClick={() => removeDraftItem(i)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
            <Button variant="outline" size="sm" className="w-full border-dashed" onClick={() => setDraft([...draft, { name: '', measurement: '', baseline: '', target: '' }])}>
              <Plus className="w-4 h-4 mr-2" /> Add Row
            </Button>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          {!draft ? (
            <Button onClick={handleGenerate} disabled={isGenerating || !prompt.trim()} className="bg-violet-600 hover:bg-violet-700 text-white gap-2">
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Draft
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

// ─── User Groups Generator ─────────────────────────────────────────────

export function UserGroupsGeneratorDialog({ open, onOpenChange, onApply }: { open: boolean, onOpenChange: (open: boolean) => void, onApply: (draft: any[]) => void }) {
  const { token } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<any[] | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const fullPrompt = `Generate user groups based on this input: "${prompt}". Return ONLY a JSON array of objects with keys: "name", "description". No markdown wrappers, pure JSON.`;
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ agentId: 'blueprint-architect', message: fullPrompt })
      });
      const data = await res.json();
      const generated = JSON.parse(data.text.trim().replace(/^```json/, '').replace(/```$/, ''));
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

  const updateDraftItem = (index: number, field: string, value: string) => {
    if (!draft) return;
    const newDraft = [...draft];
    newDraft[index] = { ...newDraft[index], [field]: value };
    setDraft(newDraft);
  };

  const removeDraftItem = (index: number) => {
    if (!draft) return;
    const newDraft = [...draft];
    newDraft.splice(index, 1);
    setDraft(newDraft);
  };

  return (
    <Dialog open={open} onOpenChange={(val) => { onOpenChange(val); if (!val) { setDraft(null); setPrompt(''); } }}>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-violet-500">
            <Sparkles className="w-5 h-5" /> Generate User Groups
          </DialogTitle>
          <DialogDescription>
            Describe who uses this system, and the AI will draft the user group personas for you.
          </DialogDescription>
        </DialogHeader>

        {!draft ? (
          <div className="space-y-4 py-4">
            <Textarea 
              placeholder="e.g. It will be used by internal support agents, system admins, and external customers..." 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
          </div>
        ) : (
          <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-2">
            {draft.length === 0 && <p className="text-sm text-muted-foreground italic">No user groups generated.</p>}
            {draft.map((item, i) => (
              <Card key={i} className="shadow-sm">
                <CardContent className="p-4 flex gap-4">
                  <div className="flex-1 space-y-3">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Name</label>
                      <Input value={item.name || ''} onChange={e => updateDraftItem(i, 'name', e.target.value)} className="h-8 text-sm font-semibold" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-muted-foreground">Description</label>
                      <Textarea value={item.description || ''} onChange={e => updateDraftItem(i, 'description', e.target.value)} className="min-h-[60px] text-sm" />
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="text-destructive shrink-0 mt-4" onClick={() => removeDraftItem(i)}>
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
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Draft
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
