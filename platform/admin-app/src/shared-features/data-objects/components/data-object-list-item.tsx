import { Badge } from "@appsimple/ui";
import { Table2, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

interface DataObjectListItemProps {
  name: string;
  fieldCount: number;
  apps?: string[];
  tags?: string[];
  status?: "ACTIVE" | "DRAFT" | "SYNC DELAYED";
  isFoundation?: boolean;
  description?: string;
}

export function DataObjectListItem({
  name,
  fieldCount,
  apps = [],
  tags = [],
  status = "ACTIVE",
  isFoundation,
  description
}: DataObjectListItemProps) {
  const statusColor = {
    "ACTIVE": "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
    "DRAFT": "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-900/30 dark:text-zinc-400 dark:border-zinc-800",
    "SYNC DELAYED": "bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800"
  }[status];

  return (
    <Link to={`/admin/data/${name}/entries`} className="group flex items-center justify-between p-4 bg-card hover:bg-[var(--primary)]/5 border border-transparent hover:border-[var(--primary)]/30 transition-colors duration-200 rounded-xl mb-2 shadow-sm">
      <div className="flex items-center gap-4 flex-1 min-w-0">
        <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 shrink-0 flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:bg-indigo-100 transition-colors">
          <Table2 className="w-5 h-5" />
        </div>
        
        <div className="flex flex-col min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-bold text-base truncate">{name}</span>
            {isFoundation && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 whitespace-nowrap hidden sm:inline-block">FOUNDATION</span>}
            <Badge variant="outline" className={`text-[9px] font-bold tracking-wider px-1.5 py-0 border ${statusColor} hidden md:inline-block`}>
              {status}
            </Badge>
          </div>
          <span className="text-xs text-muted-foreground truncate max-w-[200px] md:max-w-md xl:max-w-xl">{description || 'No architectural description provided for this specific schema object.'}</span>
        </div>
      </div>
      
      <div className="hidden lg:flex items-center gap-6 text-sm shrink-0 mr-6">
        <div className="flex flex-col items-end">
          <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Fields</span>
          <span className="font-semibold">{fieldCount}</span>
        </div>
        <div className="w-px h-8 bg-border"></div>
        <div className="flex flex-col items-start w-32">
          <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Scope</span>
          <span className="font-semibold truncate w-full">{apps.includes('ALL') ? 'Universal Access' : apps.length > 0 ? `${apps.length} Apps` : 'Internal'}</span>
        </div>
      </div>
      
      <div className="hidden xl:flex items-center gap-1.5 w-64 flex-wrap shrink-0 mr-4 max-h-[24px] overflow-hidden">
        {tags.slice(0, 3).map(tag => (
          <Badge key={tag} variant="secondary" className="text-[9px] font-mono tracking-wider px-1.5 py-0 bg-indigo-500/10 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 uppercase rounded-sm truncate max-w-[80px]">
            {tag}
          </Badge>
        ))}
        {tags.length > 3 && <span className="text-xs text-muted-foreground font-bold">+{tags.length - 3}</span>}
      </div>

      <div className="flex items-center gap-2 shrink-0">
         <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-background border shadow-sm group-hover:bg-[var(--primary)] group-hover:text-[var(--primary-foreground)] group-hover:border-[var(--primary)] transition-colors">
            <ArrowRight className="w-4 h-4" />
         </div>
      </div>
    </Link>
  );
}
