const fs = require('fs');
const p = 'packages/shared-features/src/design-time/components/capability-ai-generators.tsx';
let txt = fs.readFileSync(p, 'utf8');

if (!txt.includes('AcceptanceCriteria: [')) {
  txt = txt.replace(/TestCases: \[/, `AcceptanceCriteria: [
    "Focus on standard happy-path scenarios",
    "Generate edge cases and error handling",
    "Include performance and security criteria",
    "Focus on boundary testing and invalid inputs"
  ],
  TestCases: [`);
}

if (!txt.includes('AcceptanceCriteriaGeneratorDialog')) {
  txt += `\n\n// ─── 6. Acceptance Criteria Generator ──────────────────────────────────────────────\n\n`;
  txt += `export function AcceptanceCriteriaGeneratorDialog({ 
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
      const fullPrompt = \`Generate a list of Acceptance Criteria (Given/When/Then format) for an item named "\${itemName}" (Description: \${itemDescription || 'None'}) based on this input: "\${prompt}". 
Return ONLY a JSON array of objects with keys: "given", "when", "then". No markdown wrappers, pure JSON.\`;
      
      const generated = await generateWithAI(token, fullPrompt);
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
`;
}

fs.writeFileSync(p, txt);
console.log('Done');
