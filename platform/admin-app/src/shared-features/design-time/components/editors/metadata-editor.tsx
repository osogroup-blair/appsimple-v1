import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Card, CardHeader, CardTitle, CardContent, Separator, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@appsimple/ui';
import { Badge } from '@appsimple/ui';
import { Settings } from 'lucide-react';
import type { BlueprintStatus } from '../../types/blueprint-v3';

export function MetadataEditor() {
  const store = useBlueprintStore();
  const meta = store.blueprint?.metadata;
  if (!meta) return null;

  const update = (field: string, value: any) => store.updateMetadata({ [field]: value });

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div>
        <Badge className="bg-zinc-500 mb-2">Metadata</Badge>
        <h1 className="text-3xl font-bold font-mono tracking-tight">Blueprint Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">Manage blueprint versioning, ownership, and status.</p>
      </div>
      <Separator />
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Settings className="w-5 h-5 text-zinc-500" /> Core Properties</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-6">
          <div className="space-y-2"><Label>Solution Name</Label><Input value={store.blueprint?.solution_name || ''} onChange={e => store.updateSolutionName(e.target.value)} className="font-medium h-10" /></div>
          <div className="space-y-2"><Label>Version</Label><Input value={meta.version} onChange={e => update('version', e.target.value)} className="font-mono h-10" /></div>
          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={meta.status} onValueChange={(val: BlueprintStatus) => update('status', val)}>
              <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Draft">Draft</SelectItem>
                <SelectItem value="Review">Review</SelectItem>
                <SelectItem value="Approved">Approved</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2"><Label>Blueprint Owner</Label><Input value={meta.blueprint_owner} onChange={e => update('blueprint_owner', e.target.value)} className="h-10" /></div>
          <div className="space-y-2"><Label>Created By</Label><Input value={meta.created_by} onChange={e => update('created_by', e.target.value)} className="h-10" /></div>
          <div className="space-y-2"><Label>Created Date</Label><Input type="date" value={meta.created_date} onChange={e => update('created_date', e.target.value)} className="h-10" /></div>
        </CardContent>
      </Card>
    </div>
  );
}
