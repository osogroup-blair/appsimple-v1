import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@appsimple/ui';
import { Badge } from '@appsimple/ui';
import { Trash2, Globe, Plus, ChevronRight } from 'lucide-react';
import { MultiReferencePicker } from './multi-reference-picker';
import { generateId } from '../../utils/id-generator';
import { ID_PREFIXES } from '../../types/blueprint-v3';
import type { ComplexityLevel, UseCase } from '../../types/blueprint-v3';
import type { TreeNodeAddress } from '../blueprint-tree';

export function ExperienceEditor({ id, node, onNavigate }: { id: string, node?: TreeNodeAddress, onNavigate: (node: TreeNodeAddress) => void }) {
  const store = useBlueprintStore();
  const exp = store.blueprint?.requirements.experiences.find(e => e.capability_id === id);
  if (!exp) return <p className="p-8 text-center text-red-500">Experience not found.</p>;

  const update = (field: string, value: any) => store.updateExperience(id, { [field]: value });

  const complexityLevels: ComplexityLevel[] = ['High', 'Medium', 'Low'];

  const addUseCase = () => {
    const ucId = generateId(ID_PREFIXES.FUNCTION);
    const newUc: UseCase = { function_id: ucId, phase_ref_id: [], type: 'Use Case', name: 'New Use Case', description: '', complexity: 'Medium', effort: '', flow_item_refs: [], pages: [], test_cases: [], user_stories: [] };
    store.addNestedChild('experiences', id, { funcKey: 'use_cases' }, newUc);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div className="flex justify-between items-start">
        <div>
          <Badge className="bg-indigo-500 mb-2">Experience (CAP)</Badge>
          <Input 
            value={exp.name} 
            onChange={e => update('name', e.target.value)} 
            className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-indigo-500/50 focus-visible:ring-0 focus-visible:border-indigo-500 px-0 shadow-none rounded-none w-full min-w-[300px]" 
          />
          <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{exp.capability_id}</p>
        </div>
        <ConfirmDeleteDialog onConfirm={() => store.deleteExperience(id)}><Button variant="destructive" size="icon"  className="shrink-0 h-9 w-9"><Trash2 className="w-4 h-4" /></Button></ConfirmDeleteDialog>
      </div>
      <Separator />

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Globe className="w-5 h-5 text-indigo-500" /> Capability Definition</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Description</Label><Textarea value={exp.description} onChange={e => update('description', e.target.value)} className="min-h-[80px] resize-none" placeholder="Business outcome of this experience..." /></div>
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Complexity</Label>
              <Select value={exp.complexity} onValueChange={(val: ComplexityLevel) => update('complexity', val)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>{complexityLevels.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2 max-w-[120px]"><Label>Effort</Label><Input value={exp.effort} onChange={e => update('effort', e.target.value)} className="h-10 font-mono" placeholder="e.g. 13" /></div>
          </div>
        </CardContent>
      </Card>

      {/* Use Cases - Drill-down list */}
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">Use Cases (FUNC)</CardTitle>
          <Button variant="outline" size="sm" onClick={addUseCase} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Use Case</Button>
        </CardHeader>
        <CardContent>
          {exp.use_cases.length === 0 ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No use cases defined. Add one to define functional scope.</p></div>
          ) : (
            <div className="space-y-2">
              {exp.use_cases.map(uc => (
                <div 
                  key={uc.function_id} 
                  className="flex items-center justify-between p-3 rounded-lg border bg-muted/5 hover:bg-muted/10 transition-colors cursor-pointer group" 
                  onClick={() => onNavigate({ 
                    type: 'use_case', id: uc.function_id,
                    breadcrumb: node?.breadcrumb ? [...node.breadcrumb, { label: exp.name, type: 'experience', id: exp.capability_id }] : undefined
                  })}
                >
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-[10px] font-mono shrink-0 bg-background">{uc.function_id}</Badge>
                    <span className="font-medium text-sm">{uc.name}</span>
                    <span className="text-xs text-muted-foreground">{uc.user_stories?.length || 0} stories · {uc.pages?.length || 0} pages</span>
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
          <div className="space-y-2"><Label>Value Stream Refs</Label><MultiReferencePicker entityType="value_streams" values={exp.value_stream_ref_ids} onChange={v => update('value_stream_ref_ids', v)} addLabel="Add VS Ref" /></div>
          <div className="space-y-2"><Label>Business Object Refs</Label><MultiReferencePicker entityType="business_objects" values={exp.business_object_refs || []} onChange={v => update('business_object_refs', v)} addLabel="Add BO Ref" /></div>
          <div className="space-y-2"><Label>Flow Item Refs</Label><MultiReferencePicker entityType="flow_items" values={exp.flow_item_refs} onChange={v => update('flow_item_refs', v)} addLabel="Add FI Ref" /></div>
        </CardContent>
      </Card>
    </div>
  );
}
