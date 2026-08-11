import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button, Badge, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@appsimple/ui';
import { FileText, Plus, ChevronRight, Trash2 } from 'lucide-react';
import { generateId } from '../../utils/id-generator';
import { ID_PREFIXES } from '../../types/blueprint-v3';
import type { ComplexityLevel, UserStory, Page, TestCase } from '../../types/blueprint-v3';
import type { TreeNodeAddress } from '../blueprint-tree';
import { MultiReferencePicker } from './multi-reference-picker';

export function UseCaseEditor({ id, node, onNavigate }: { id: string, node?: TreeNodeAddress, onNavigate: (node: TreeNodeAddress) => void }) {
  const store = useBlueprintStore();
  // Find the use case across all experiences
  let parentExp: any = null;
  let useCase: any = null;
  for (const exp of store.blueprint?.requirements.experiences || []) {
    const uc = exp.use_cases.find((u: any) => u.function_id === id);
    if (uc) { parentExp = exp; useCase = uc; break; }
  }
  if (!parentExp || !useCase) return <p className="p-8 text-center text-red-500">Use Case not found.</p>;

  const updateField = (field: string, value: any) => {
    store.updateL2UseCase(id, { [field]: value });
  };

  const addUserStory = () => {
    const storyId = generateId(ID_PREFIXES.DETAIL);
    const newStory: UserStory = { detail_id: storyId, phase_ref_id: '', type: 'User Story', user_group: '', name: 'New User Story', description: 'As a <user>, I want <goal> so that <value>.', complexity: 'Medium', effort: '', priority: 'Should', status: 'Planned', flow_item_refs: [], acceptance_criteria: [] };
    store.addNestedChild('experiences', parentExp.capability_id, { funcKey: 'use_cases', funcId: id, detKey: 'user_stories' }, newStory);
  };

  const addPage = () => {
    const pageId = generateId(ID_PREFIXES.PAGE);
    const newPage: any = { page_id: pageId, name: 'New Page', purpose: '', linked_user_stories: [], flow_item_refs: [], design_link: '', dev_link: '', qa_link: '', prod_link: '' };
    store.addNestedChild('experiences', parentExp.capability_id, { funcKey: 'use_cases', funcId: id, detKey: 'pages' }, newPage);
  };

  const addTestCase = () => {
    const tcId = generateId(ID_PREFIXES.TEST_CASE);
    const newTc: TestCase = { test_case_id: tcId, test_case: '', expected_result: '', actual_result: '', status: 'Not Tested' as any };
    store.addNestedChild('experiences', parentExp.capability_id, { funcKey: 'use_cases', funcId: id, detKey: 'test_cases' }, newTc);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div className="flex justify-between items-start">
        <div>
          <Badge className="bg-teal-500 mb-2">Use Case (FUNC)</Badge>
          <Input 
            value={useCase.name} 
            onChange={e => updateField('name', e.target.value)} 
            className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-teal-500/50 focus-visible:ring-0 focus-visible:border-teal-500 px-0 shadow-none rounded-none w-full min-w-[300px]" 
          />
          <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{useCase.function_id} — under {parentExp.name}</p>
        </div>
      </div>
      <Separator />

      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><FileText className="w-5 h-5 text-teal-500" /> Use Case Definition</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2"><Label>Description</Label><Textarea value={useCase.description} onChange={e => updateField('description', e.target.value)} className="min-h-[80px] resize-none" placeholder="Functional goal and business value..." /></div>
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Complexity</Label>
              <Select value={useCase.complexity} onValueChange={(val: ComplexityLevel) => updateField('complexity', val)}>
                <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                <SelectContent>{(['High','Medium','Low'] as ComplexityLevel[]).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2 max-w-[120px]"><Label>Effort</Label><Input value={useCase.effort} onChange={e => updateField('effort', e.target.value)} className="h-10 font-mono" placeholder="Fibonacci" /></div>
          </div>
          <div className="space-y-2 pt-2 border-t border-muted/30">
            <Label>Phase Reference</Label>
            <MultiReferencePicker entityType="phases" values={Array.isArray(useCase.phase_ref_id) ? useCase.phase_ref_id : [useCase.phase_ref_id].filter(Boolean)} onChange={v => updateField('phase_ref_id', v)} addLabel="Add Phase Ref" className="max-w-md" />
          </div>
        </CardContent>
      </Card>

      {/* Pages */}
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">📄 Pages</CardTitle>
          <Button variant="outline" size="sm" onClick={addPage} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Page</Button>
        </CardHeader>
        <CardContent>
          {(useCase.pages?.length || 0) === 0 ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No pages defined.</p></div>
          ) : (
            <div className="space-y-3">
              {useCase.pages?.map((pg: Page) => (
                <div key={pg.page_id} className="p-3 rounded-lg border bg-muted/5 space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="text-[10px] font-mono bg-background">{pg.page_id}</Badge>
                    <ConfirmDeleteDialog onConfirm={() => store.deleteNestedChild('experiences', parentExp.capability_id, { funcKey: 'use_cases', funcId: id, detKey: 'pages' }, pg.page_id)}><Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-red-500 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></Button></ConfirmDeleteDialog>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input value={pg.name} onChange={e => store.updateNestedChild('experiences', parentExp.capability_id, { funcKey: 'use_cases', funcId: id, detKey: 'pages' }, pg.page_id, { name: e.target.value })} placeholder="Page name" className="h-8 text-sm font-semibold" />
                    <Input value={pg.purpose} onChange={e => store.updateNestedChild('experiences', parentExp.capability_id, { funcKey: 'use_cases', funcId: id, detKey: 'pages' }, pg.page_id, { purpose: e.target.value })} placeholder="Purpose" className="h-8 text-sm" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* User Stories */}
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">📝 User Stories (DET)</CardTitle>
          <Button variant="outline" size="sm" onClick={addUserStory} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Story</Button>
        </CardHeader>
        <CardContent>
          {(useCase.user_stories?.length || 0) === 0 ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No user stories defined.</p></div>
          ) : (
            <div className="space-y-2">
              {useCase.user_stories?.map((us: UserStory) => (
                <div 
                  key={us.detail_id} 
                  className="flex items-center justify-between p-3 rounded-lg border bg-muted/5 hover:bg-muted/10 transition-colors cursor-pointer group" 
                  onClick={() => onNavigate({ 
                    type: 'user_story', id: us.detail_id,
                    breadcrumb: node?.breadcrumb ? [...node.breadcrumb, { label: useCase.name, type: 'use_case', id: useCase.function_id }] : undefined
                  })}
                >
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-[10px] font-mono shrink-0 bg-background">{us.detail_id}</Badge>
                    <span className="font-medium text-sm">{us.name}</span>
                    <Badge variant={us.status === 'Done' ? 'default' : 'outline'} className={`text-[10px] ${us.status === 'Done' ? 'bg-emerald-500 hover:bg-emerald-600' : ''}`}>{us.status}</Badge>
                    <span className="text-xs text-muted-foreground">{us.acceptance_criteria?.length || 0} ACs</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Test Cases */}
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">🧪 Test Cases</CardTitle>
          <Button variant="outline" size="sm" onClick={addTestCase} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Test Case</Button>
        </CardHeader>
        <CardContent>
          {(useCase.test_cases?.length || 0) === 0 ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No test cases defined.</p></div>
          ) : (
            <div className="space-y-3">
              {useCase.test_cases?.map((tc: TestCase) => (
                <div key={tc.test_case_id} className="p-3 rounded-lg border bg-muted/5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-[10px] font-mono bg-background">{tc.test_case_id}</Badge>
                      <Select value={tc.status} onValueChange={(val: any) => store.updateNestedChild('experiences', parentExp.capability_id, { funcKey: 'use_cases', funcId: id, detKey: 'test_cases' }, tc.test_case_id, { status: val })}>
                        <SelectTrigger className={`h-6 text-xs w-[110px] ${tc.status === 'Pass' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30' : tc.status === 'Fail' ? 'bg-red-500/10 text-red-600 border-red-500/30' : ''}`}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Not Tested">Not Tested</SelectItem>
                          <SelectItem value="Pass">Pass</SelectItem>
                          <SelectItem value="Fail">Fail</SelectItem>
                          <SelectItem value="Blocked">Blocked</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <ConfirmDeleteDialog onConfirm={() => store.deleteNestedChild('experiences', parentExp.capability_id, { funcKey: 'use_cases', funcId: id, detKey: 'test_cases' }, tc.test_case_id)}><Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-red-500 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></Button></ConfirmDeleteDialog>
                  </div>
                  <Input value={tc.test_case} onChange={e => store.updateNestedChild('experiences', parentExp.capability_id, { funcKey: 'use_cases', funcId: id, detKey: 'test_cases' }, tc.test_case_id, { test_case: e.target.value })} placeholder="Test intent..." className="h-8 text-sm font-semibold" />
                  <Input value={tc.expected_result} onChange={e => store.updateNestedChild('experiences', parentExp.capability_id, { funcKey: 'use_cases', funcId: id, detKey: 'test_cases' }, tc.test_case_id, { expected_result: e.target.value })} placeholder="Expected result..." className="h-8 text-sm" />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
