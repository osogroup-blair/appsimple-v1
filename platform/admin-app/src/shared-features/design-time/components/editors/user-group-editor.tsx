import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Card, CardHeader, CardTitle, CardContent, Separator, Button } from '@appsimple/ui';
import { Badge } from '@appsimple/ui';
import { Trash2, Users } from 'lucide-react';
import { StringListEditor } from './string-list-editor';

export function UserGroupEditor({ id }: { id: string }) {
  const store = useBlueprintStore();
  const ug = store.blueprint?.user_groups.find(u => u.user_group_id === id);
  if (!ug) return <p className="p-8 text-center text-red-500">User Group not found.</p>;

  const update = (field: string, value: any) => store.updateUserGroup(id, { [field]: value });

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div className="flex justify-between items-start">
        <div>
          <Badge className="bg-violet-500 mb-2">User Group</Badge>
          <Input 
            value={ug.name} 
            onChange={e => update('name', e.target.value)} 
            className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-violet-500/50 focus-visible:ring-0 focus-visible:border-violet-500 px-0 shadow-none rounded-none w-full min-w-[300px]" 
          />
          <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{ug.user_group_id}</p>
        </div>
        <ConfirmDeleteDialog onConfirm={() => store.deleteUserGroup(id)}><Button variant="destructive" size="icon"  className="shrink-0 h-9 w-9"><Trash2 className="w-4 h-4" /></Button></ConfirmDeleteDialog>
      </div>
      <Separator />
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Users className="w-5 h-5 text-violet-500" /> Identity</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2 col-span-2">
              <Label>Description</Label>
              <Input value={ug.description} onChange={e => update('description', e.target.value)} className="h-10" placeholder="Who they are and how they interact..." />
            </div>
          </div>
        </CardContent>
      </Card>
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Objectives</CardTitle></CardHeader>
        <CardContent><StringListEditor items={ug.objectives} onChange={v => update('objectives', v)} placeholder="Goal..." addLabel="Add Objective" /></CardContent>
      </Card>
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Challenges</CardTitle></CardHeader>
        <CardContent><StringListEditor items={ug.challenges} onChange={v => update('challenges', v)} placeholder="Challenge..." addLabel="Add Challenge" /></CardContent>
      </Card>
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Benefits</CardTitle></CardHeader>
        <CardContent><StringListEditor items={ug.benefits} onChange={v => update('benefits', v)} placeholder="Benefit..." addLabel="Add Benefit" /></CardContent>
      </Card>
    </div>
  );
}
