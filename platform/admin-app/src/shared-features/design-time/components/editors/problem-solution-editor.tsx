import { useBlueprintStore } from '../../store/blueprint-store';
import { Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Tabs, TabsList, TabsTrigger, TabsContent, Button, Input } from '@appsimple/ui';
import { Badge } from '@appsimple/ui';
import { Target, Plus, Trash2, TrendingUp } from 'lucide-react';

export function ProblemSolutionEditor() {
  const store = useBlueprintStore();
  const psa = store.project?.strategy;
  if (!psa) return null;

  const handleUpdate = (field: string, value: string) => {
    store.updateStrategyContext({ [field]: value });
  };

  const successMeasures = psa.success_measures || [];

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div>
        <Badge className="bg-amber-500 mb-2">Problem & Solution Analysis</Badge>
        <h1 className="text-3xl font-bold font-mono tracking-tight">Define the Why</h1>
        <p className="text-muted-foreground text-sm mt-1">Articulate the business context, problem, solution statement, and success metrics for this blueprint.</p>
      </div>
      <Separator />
      
      <Tabs defaultValue="context" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="context" className="flex items-center gap-2"><Target className="w-4 h-4" /> Business Context</TabsTrigger>
          <TabsTrigger value="metrics" className="flex items-center gap-2"><TrendingUp className="w-4 h-4" /> Success Metrics</TabsTrigger>
        </TabsList>
        
        <TabsContent value="context" className="space-y-6">
          <Card className="shadow-none border-muted/50 border bg-background">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2"><Target className="w-5 h-5 text-amber-500" /> Business Context</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Introduction</Label>
                <Textarea value={psa.introduction || ''} onChange={e => handleUpdate('introduction', e.target.value)} className="min-h-[100px] resize-none" placeholder="2-4 sentences: business context, drivers, opportunity..." />
              </div>
              <div className="space-y-2">
                <Label>Problem Statement</Label>
                <Textarea value={psa.problem_statement || ''} onChange={e => handleUpdate('problem_statement', e.target.value)} className="min-h-[100px] resize-none" placeholder="What pain, inefficiency, or risk exists today; quantify if possible..." />
              </div>
              <div className="space-y-2">
                <Label>Solution Statement</Label>
                <Textarea value={psa.solution_statement || ''} onChange={e => handleUpdate('solution_statement', e.target.value)} className="min-h-[100px] resize-none" placeholder="How this solution addresses the problem at a high level; benefits/KPIs..." />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="metrics" className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Key Performance Indicators</h3>
            <Button onClick={() => store.addSuccessMeasure()} size="sm" className="gap-2 bg-amber-500 hover:bg-amber-600 text-white">
              <Plus className="w-4 h-4" /> Add Metric
            </Button>
          </div>
          
          {successMeasures.length === 0 ? (
            <div className="text-center p-8 border rounded-lg border-dashed bg-muted/20 text-muted-foreground">
              No success metrics defined yet. Add metrics to measure the outcome of this solution.
            </div>
          ) : (
            <div className="space-y-4">
              {successMeasures.map((measure) => (
                <Card key={measure.measure_id} className="shadow-none border-muted/50 bg-card">
                  <CardContent className="p-4 flex gap-4 items-start">
                    <div className="flex-1 space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-xs">Metric Name</Label>
                          <Input 
                            value={measure.name} 
                            onChange={(e) => store.updateSuccessMeasure(measure.measure_id, { name: e.target.value })} 
                            placeholder="e.g. Conversion Rate" 
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">Measurement Method</Label>
                          <Input 
                            value={measure.measurement || ''} 
                            onChange={(e) => store.updateSuccessMeasure(measure.measure_id, { measurement: e.target.value })} 
                            placeholder="e.g. Analytics Dashboard" 
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">Baseline</Label>
                          <Input 
                            value={measure.baseline || ''} 
                            onChange={(e) => store.updateSuccessMeasure(measure.measure_id, { baseline: e.target.value })} 
                            placeholder="e.g. 2.5%" 
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">Target</Label>
                          <Input 
                            value={measure.target || ''} 
                            onChange={(e) => store.updateSuccessMeasure(measure.measure_id, { target: e.target.value })} 
                            placeholder="e.g. 5.0%" 
                          />
                        </div>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-destructive shrink-0 mt-6 hover:bg-destructive/10"
                      onClick={() => store.deleteSuccessMeasure(measure.measure_id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
