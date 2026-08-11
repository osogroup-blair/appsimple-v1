import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button, Badge, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@appsimple/ui';
import { Wrench, Plus, ChevronRight, Trash2 } from 'lucide-react';
import { generateId } from '../../utils/id-generator';
import { ID_PREFIXES } from '../../types/blueprint-v3';
import type { ComplexityLevel, AgentTool } from '../../types/blueprint-v3';
import type { TreeNodeAddress } from '../blueprint-tree';
import { MultiReferencePicker } from './multi-reference-picker';

export function AgentSkillEditor({ id, node, onNavigate }: { id: string, node?: TreeNodeAddress, onNavigate: (node: TreeNodeAddress) => void }) {
  const store = useBlueprintStore();
  
  // Find the skill across agents
  let parentAgt: any = null;
  let skill: any = null;
  for (const agt of store.blueprint?.requirements.agents || []) {
    const s = agt.skills?.find((req: any) => req.function_id === id);
    if (s) { parentAgt = agt; skill = s; break; }
  }
  if (!parentAgt || !skill) return <p className="p-8 text-center text-red-500">Agent Skill not found.</p>;

  const updateField = (field: string, value: any) => {
    store.updateNestedChild('agents', parentAgt.capability_id, { funcKey: 'skills' }, id, { [field]: value });
  };

  const addTool = () => {
    const toolId = generateId(ID_PREFIXES.DETAIL);
    const newTool: AgentTool = { detail_id: toolId, phase_ref_id: '', type: 'Tool', name: 'New Tool', description: 'Tool for <action>', complexity: 'Medium', effort: '', owner: '', acceptance_criteria: [] };
    store.addNestedChild('agents', parentAgt.capability_id, { funcKey: 'skills', funcId: id, detKey: 'tools' }, newTool);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div className="flex justify-between items-start">
        <div>
          <Badge className="bg-sky-500 mb-2">Agent Skill (FUNC)</Badge>
          <Input 
            value={skill.name} 
            onChange={e => updateField('name', e.target.value)} 
            className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-sky-500/50 focus-visible:ring-0 focus-visible:border-sky-500 px-0 shadow-none rounded-none w-full min-w-[300px]" 
          />
          <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{skill.function_id} — required by {parentAgt.name}</p>
        </div>
        <ConfirmDeleteDialog onConfirm={() => store.deleteNestedChild('agents', parentAgt.capability_id, { funcKey: 'skills' }, id)}><Button variant="destructive" size="icon"  className="shrink-0 h-9 w-9"><Trash2 className="w-4 h-4" /></Button></ConfirmDeleteDialog>
      </div>
      <Separator />

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Wrench className="w-5 h-5 text-sky-500" /> Skill Definition</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Description</Label><Textarea value={skill.description} onChange={e => updateField('description', e.target.value)} className="min-h-[80px] resize-none" placeholder="What capability does this skill grant the agent..." /></div>
          <div className="grid grid-cols-3 gap-6">
            <div className="space-y-2">
              <Label>Owner</Label>
              <Input value={skill.owner} onChange={e => updateField('owner', e.target.value)} className="h-10" placeholder="e.g. Platform Team" />
            </div>
            <div className="space-y-2">
              <Label>Complexity</Label>
              <Select value={skill.complexity} onValueChange={(val: ComplexityLevel) => updateField('complexity', val)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>{(['High','Medium','Low'] as ComplexityLevel[]).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Effort</Label><Input value={skill.effort} onChange={e => updateField('effort', e.target.value)} className="h-10 font-mono" placeholder="Fibonacci" /></div>
          </div>
          <div className="space-y-2 pt-2 border-t border-muted/30">
            <Label>Phase Reference</Label>
            <MultiReferencePicker entityType="phases" values={Array.isArray(skill.phase_ref_id) ? skill.phase_ref_id : [skill.phase_ref_id].filter(Boolean)} onChange={v => updateField('phase_ref_id', v)} addLabel="Add Phase Ref" className="max-w-md" />
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">🛠️ Agent Tools (DET)</CardTitle>
          <Button variant="outline" size="sm" onClick={addTool} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Tool</Button>
        </CardHeader>
        <CardContent>
          {(skill.tools?.length || 0) === 0 ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No tools defined for this skill.</p></div>
          ) : (
            <div className="space-y-2">
              {skill.tools?.map((tool: AgentTool) => (
                <div 
                  key={tool.detail_id} 
                  className="flex items-center justify-between p-3 rounded-lg border bg-muted/5 hover:bg-muted/10 transition-colors cursor-pointer group" 
                  onClick={() => onNavigate({ 
                    type: 'agent_tool', id: tool.detail_id,
                    breadcrumb: node?.breadcrumb ? [...node.breadcrumb, { label: skill.name, type: 'agent_skill', id: skill.function_id }] : undefined
                  })}
                >
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-[10px] font-mono shrink-0 bg-background">{tool.detail_id}</Badge>
                    <span className="font-medium text-sm">{tool.name}</span>
                    <span className="text-xs text-muted-foreground">{tool.owner || 'No Owner'}</span>
                    <span className="text-xs text-muted-foreground ml-2">{tool.acceptance_criteria?.length || 0} ACs</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
