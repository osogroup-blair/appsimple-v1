import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@appsimple/ui";
import { Button } from "@appsimple/ui";
import { Badge } from "@appsimple/ui";
import { Table2 } from "lucide-react";
import { Link } from "react-router-dom";

interface DataObjectCardProps {
  name: string;
  fieldCount: number;
  apps?: string[];
  tags?: string[];
  status?: "ACTIVE" | "DRAFT" | "SYNC DELAYED";
  isFoundation?: boolean;
  description?: string;
}

export function DataObjectCard({
  name,
  fieldCount,
  apps = [],
  tags = [],
  status = "ACTIVE",
  isFoundation,
  description
}: DataObjectCardProps) {
  
  const statusColor = {
    "ACTIVE": "bg-emerald-100 text-emerald-700 hover:bg-emerald-100/80 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
    "DRAFT": "bg-zinc-100 text-zinc-700 hover:bg-zinc-100/80 border-zinc-200 dark:bg-zinc-900/30 dark:text-zinc-400 dark:border-zinc-800",
    "SYNC DELAYED": "bg-rose-100 text-rose-700 hover:bg-rose-100/80 border-rose-200 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800"
  }[status];

  return (
    <Card className="flex flex-col h-full bg-card hover:border-[var(--primary)]/30 transition-colors duration-200 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <Table2 className="w-5 h-5" />
          </div>
          <Badge variant="outline" className={`text-[10px] font-bold tracking-wider px-2 py-0 border ${statusColor}`}>
            {status}
          </Badge>
        </div>
        <div className="mt-4">
          <CardTitle className="text-xl tracking-tight mb-1 flex items-center gap-2">
            {name}
            {isFoundation && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 whitespace-nowrap">FOUNDATION</span>}
          </CardTitle>
          <CardDescription className="line-clamp-2 text-xs text-muted-foreground/80 leading-relaxed min-h-[32px]">
            {description || 'No architectural description provided for this specific schema object.'}
          </CardDescription>
        </div>
      </CardHeader>
      
      <CardContent className="pb-4 flex-1">
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div className="bg-muted/30 rounded-lg p-3 border border-border/40">
            <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Defined Fields</div>
            <div className="text-lg font-bold text-foreground">{fieldCount} Properties</div>
          </div>
          <div className="bg-muted/30 rounded-lg p-3 border border-border/40">
            <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">API Scope</div>
            <div className="text-lg font-bold text-foreground">{apps.includes('ALL') ? 'Universal Access' : apps.length > 0 ? `${apps.length} Applications` : 'Internal Only'}</div>
          </div>
        </div>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 h-[22px] overflow-hidden">
             {tags.map(tag => (
               <Badge key={tag} variant="secondary" className="text-[9px] font-mono tracking-wider px-1.5 py-0 bg-indigo-500/10 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 uppercase rounded-sm">
                 {tag}
               </Badge>
             ))}
          </div>
        )}
      </CardContent>
      
      <CardFooter className="flex flex-col gap-2 pt-0 items-center justify-between">
        <div className="grid grid-cols-3 w-full gap-2">
           <Button variant="outline" className="w-full text-[10px] px-1 bg-muted/20 hover:bg-muted" asChild>
             <Link to={`/admin/data/${name}/metadata`}>Metadata</Link>
           </Button>
           <Button className="w-full text-[10px] px-1 bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm hover:opacity-90 transition-opacity" asChild>
             <Link to={`/admin/data/${name}/entries`}>Entries</Link>
           </Button>
           <Button variant="outline" className="w-full text-[10px] px-1 bg-muted/20 hover:bg-muted" asChild>
             <Link to={`/admin/data/${name}/schema`}>Schema</Link>
           </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
