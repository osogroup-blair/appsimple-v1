import { Badge, Card, CardContent } from '@appsimple/ui';

/** Fallback editor for deeper node types that don't yet have dedicated editors */
export function GenericCapabilityEditor({ type, id }: { type: string; id: string }) {
  const typeLabel = type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12 pt-8">
      <div>
        <Badge className="bg-zinc-500 mb-2">{typeLabel}</Badge>
        <h2 className="text-2xl font-bold font-mono tracking-tight">{id}</h2>
        <p className="text-sm text-muted-foreground mt-1">Node type: <code className="font-mono text-indigo-500">{type}</code></p>
      </div>
      <Card className="shadow-none border-dashed border-2 border-muted-foreground/30 bg-card">
        <CardContent className="flex flex-col items-center justify-center py-12 gap-4">
          <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Editor Module Pending</span>
          <p className="text-sm text-center text-muted-foreground max-w-sm">
            A dedicated inline editor for <strong>{typeLabel}</strong> nodes will be wired in a follow-up iteration. For now, this node is fully representable in the tree and in exported JSON.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
