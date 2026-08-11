import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button, Badge, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@appsimple/ui';
import { Trash2, Bot, Plus, ChevronRight } from 'lucide-react';
import { StringListEditor } from './string-list-editor';
import { generateId } from '../../utils/id-generator';
import { ID_PREFIXES } from '../../types/blueprint-v3';
import type { ComplexityLevel, AgentSkill } from '../../types/blueprint-v3';
import type { TreeNodeAddress } from '../blueprint-tree';

export function AgentCapabilityEditor({ id, node, onNavigate }: { id: string, node?: TreeNodeAddress, onNavigate: (node: TreeNodeAddress) => void }) {
  const store = useBlueprintStore();
  const agt = store.blueprint?.requirements.agents.find(a => a.capability_id === id);
  if (!agt) return <p className="p-8 text-center text-red-500">Agent Capability not found.</p>;

  const update = (field: string, value: any) => store.updateAgentCapability(id, { [field]: value });

  const addSkill = () => {
    const skillId = generateId(ID_PREFIXES.FUNCTION);
    const newSkill: AgentSkill = { function_id: skillId, phase_ref_id: [], type: 'Skill', name: 'New Skill', description: '', owner: '', complexity: 'Medium', effort: '', tools: [] };
    store.addNestedChild('agents', id, { funcKey: 'skills' }, newSkill);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div className="flex justify-between items-start">
        <div>
          <Badge className="bg-fuchsia-500 mb-2">AI Agent (CAP)</Badge>
          <Input 
            value={agt.name} 
            onChange={e => update('name', e.target.value)} 
            className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-fuchsia-500/50 focus-visible:ring-0 focus-visible:border-fuchsia-500 px-0 shadow-none rounded-none w-full min-w-[300px]" 
          />
          <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{agt.capability_id}</p>
        </div>
        <ConfirmDeleteDialog onConfirm={() => store.deleteAgentCapability(id)}><Button variant="destructive" size="icon"  className="shrink-0 h-9 w-9"><Trash2 className="w-4 h-4" /></Button></ConfirmDeleteDialog>
      </div>
      <Separator />
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Bot className="w-5 h-5 text-fuchsia-500" /> Agent Definition</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Description</Label><Textarea value={agt.description} onChange={e => update('description', e.target.value)} className="min-h-[80px] resize-none" placeholder="What the agent automates or assists..." /></div>
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Complexity</Label>
              <Select value={agt.complexity} onValueChange={(val: ComplexityLevel) => update('complexity', val)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>{(['High','Medium','Low'] as ComplexityLevel[]).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2 max-w-[120px]"><Label>Effort</Label><Input value={agt.effort} onChange={e => update('effort', e.target.value)} className="h-10 font-mono" placeholder="e.g. 13" /></div>
          </div>
        </CardContent>
      </Card>
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Escalation Rules</CardTitle></CardHeader>
        <CardContent><StringListEditor items={agt.escalation_rules} onChange={v => update('escalation_rules', v)} placeholder="Rule..." addLabel="Add Rule" /></CardContent>
      </Card>
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">Skills (FUNC)</CardTitle>
          <Button variant="outline" size="sm" onClick={addSkill} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Skill</Button>
        </CardHeader>
        <CardContent>
          {agt.skills.length === 0 ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No skills defined.</p></div>
          ) : (
            <div className="space-y-2">
              {agt.skills.map((skill: any) => (
                <div 
                  key={skill.function_id} 
                  className="flex items-center justify-between p-3 rounded-lg border bg-muted/5 hover:bg-muted/10 transition-colors cursor-pointer group" 
                  onClick={() => onNavigate({ 
                    type: 'agent_skill', id: skill.function_id,
                    breadcrumb: node?.breadcrumb ? [...node.breadcrumb, { label: agt.name, type: 'agent_capability', id: agt.capability_id }] : undefined
                  })}
                >
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-[10px] font-mono shrink-0 bg-background">{skill.function_id}</Badge>
                    <span className="font-medium text-sm">{skill.name}</span>
                    <span className="text-xs text-muted-foreground">{skill.tools?.length || 0} tools</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Cross-References</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Allowed Business Object Refs</Label><StringListEditor items={agt.flow_item_refs} onChange={v => update('flow_item_refs', v)} placeholder="BO-###" addLabel="Add BO Ref" /></div>
          <div className="space-y-2"><Label>Allowed Flow Item Refs</Label><StringListEditor items={agt.allowed_flow_item_refs} onChange={v => update('allowed_flow_item_refs', v)} placeholder="FI-###" addLabel="Add FI Ref" /></div>
        </CardContent>
      </Card>
    </div>
  );
}
