import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, Button, Card, CardContent, Badge } from '@appsimple/ui';
import { Sparkles, Loader2 } from 'lucide-react';
import { useAuth } from '../../core/providers/auth-provider';
import { useBlueprintStore } from '../store/blueprint-store';
import type { ExecutionUnit } from '../types/design-time-project';

export function SolutionIntentAIGeneratorDialog({
  open,
  onOpenChange,
  units,
  onComplete
}: {
  open: boolean;
  onOpenChange: (val: boolean) => void;
  units: ExecutionUnit[];
  onComplete: () => void;
}) {
  const { token } = useAuth();
  const updateExecutionUnit = useBlueprintStore(s => s.updateExecutionUnit);
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setProgress(0);
    
    try {
      for (let i = 0; i < units.length; i++) {
        const unit = units[i];
        
        // Handle max revisions
        const currentRevisions = unit.agent_output?.revision_number || 0;
        if (currentRevisions >= 3) {
          updateExecutionUnit(unit.unit_id, { status: 'Human Override' });
          setProgress(Math.round(((i + 1) / units.length) * 100));
          continue;
        }

        updateExecutionUnit(unit.unit_id, { status: 'Delegated' });
        
        const prompt = `Generate the implementation output for the following architectural unit. 
        Context: ${JSON.stringify(unit.agent_context)}
        Please return the payload conforming to the provided output_schema in the context. Return ONLY a JSON object. No markdown wrappers.`;

        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ 
            agentId: 'blueprint-architect', 
            message: prompt 
          })
        });

        if (!res.ok) throw new Error('API request failed');
        const data = await res.json();
        let content;
        try {
          content = JSON.parse(data.text.trim().replace(/^```json/, '').replace(/```$/, ''));
        } catch (e) {
          // If JSON parse fails, store the raw text
          content = { raw_output: data.text };
        }

        updateExecutionUnit(unit.unit_id, {
          status: 'In Review',
          agent_output: {
            produced_at: new Date().toISOString(),
            revision_number: currentRevisions + 1,
            confidence: 'High',
            diff_summary: 'AI generated implementation',
            content
          }
        });

        setProgress(Math.round(((i + 1) / units.length) * 100));
      }
    } catch (e) {
      console.error(e);
      alert('Generation failed on some units. Please check the logs.');
    } finally {
      setIsGenerating(false);
      onComplete();
    }
  };

  return (
    <Dialog open={open} onOpenChange={isGenerating ? undefined : onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-emerald-500">
            <Sparkles className="w-5 h-5" /> Delegate Units to AI
          </DialogTitle>
          <DialogDescription>
            You are about to delegate {units.length} execution unit{units.length !== 1 ? 's' : ''} to the AI Agent. 
            The AI will use the context assembled from the architectural blueprint.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <Card className="bg-slate-50 border-dashed">
            <CardContent className="p-4">
              <ul className="space-y-2 max-h-40 overflow-y-auto">
                {units.map(u => (
                  <li key={u.unit_id} className="flex items-center justify-between text-sm">
                    <span className="font-mono text-xs text-muted-foreground">{u.unit_id}</span>
                    <span className="font-medium text-xs">{u.agent_context?.blueprint_snapshot.detail.name}</span>
                    <Badge variant="outline" className="text-[10px]">{u.domain}</Badge>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
          
          {isGenerating && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Generating...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div className="bg-emerald-500 h-2 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isGenerating}>Cancel</Button>
          <Button onClick={handleGenerate} disabled={isGenerating || units.length === 0} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} Start Delegation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
