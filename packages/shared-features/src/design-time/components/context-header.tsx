import { ChevronDown, ChevronRight } from "lucide-react";
import { Badge } from "@appsimple/ui";

interface ContextHeaderProps {
  id?: string;
  badge: string;
  name: string;
  meta?: string[];
  color?: "cyan" | "violet" | "indigo" | "emerald" | "amber" | "slate" | "blue" | "rose";
  collapsed: boolean;
  onToggle: () => void;
  childCount?: number;
  className?: string;
}

const colorMap = {
  cyan: "border-cyan-500/50 bg-cyan-500/5 text-cyan-400 font-mono",
  violet: "border-violet-500/50 bg-violet-500/5 text-violet-400 font-mono",
  indigo: "border-indigo-500/50 bg-indigo-500/5 text-indigo-400 font-mono",
  emerald: "border-emerald-500/50 bg-emerald-500/5 text-emerald-400 font-mono",
  amber: "border-amber-500/50 bg-amber-500/5 text-amber-400 font-mono",
  slate: "border-slate-500/50 bg-slate-500/5 text-slate-400 font-mono",
  blue: "border-blue-500/50 bg-blue-500/5 text-blue-400 font-mono",
  rose: "border-rose-500/50 bg-rose-500/5 text-rose-400 font-mono",
};

export function ContextHeader({
  id,
  badge,
  name,
  meta = [],
  color = "slate",
  collapsed,
  onToggle,
  childCount,
  className = "",
}: ContextHeaderProps) {
  const badgeClass = colorMap[color] || colorMap.slate;

  return (
    <div
      id={id}
      className={`group flex items-center justify-between px-3 py-2 bg-muted/20 border border-border/40 hover:bg-muted/40 cursor-pointer transition-colors ${className}`}
      onClick={onToggle}
    >
      <div className="flex items-center gap-3 overflow-hidden">
        <button className="text-muted-foreground w-4 h-4 flex items-center justify-center -ml-1 transition-transform group-hover:text-foreground">
          {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
        
        <Badge variant="outline" className={`text-[10px] px-1.5 py-0 border-l-2 ${badgeClass} shrink-0`}>
          {badge}
        </Badge>
        
        <h4 className="text-xs font-semibold text-foreground/90 truncate flex items-center gap-2">
          {name}
        </h4>

        {childCount !== undefined && childCount > 0 && (
          <span className="text-[10px] font-medium text-muted-foreground shrink-0 uppercase tracking-widest mt-0.5 ml-1">
            ({childCount})
          </span>
        )}
      </div>

      {meta.length > 0 && (
        <div className="flex items-center gap-2 shrink-0 ml-4 opacity-70 group-hover:opacity-100 transition-opacity">
          {meta.map((m, i) => (
            <Badge key={i} variant="outline" className="text-[9px] px-1.5 py-0 bg-transparent text-muted-foreground">
              {m}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
