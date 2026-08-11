import React, { useState } from 'react';
import { ChevronRight, ChevronDown, Copy } from 'lucide-react';
import { toast } from 'sonner';

interface InteractiveJsonTreeProps {
  data: any;
  onNodeSelect?: (path: string) => void;
}

const JsonTreeNode = ({ 
  nodeKey, 
  value, 
  path, 
  onNodeSelect 
}: { 
  nodeKey: string; 
  value: any; 
  path: string; 
  onNodeSelect?: (path: string) => void 
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const isObject = value !== null && typeof value === 'object';
  const isArray = Array.isArray(value);

  const handleCopy = (e: React.MouseEvent, targetPath: string) => {
    e.stopPropagation();
    if (onNodeSelect) {
      onNodeSelect(targetPath);
    } else {
      navigator.clipboard.writeText(`{{${targetPath}}}`);
      toast.success(`Copied {{${targetPath}}} to clipboard`);
    }
  };

  if (!isObject) {
    let displayValue = String(value);
    let valueColor = "text-amber-500"; // String
    if (typeof value === "number") valueColor = "text-purple-400";
    if (typeof value === "boolean") valueColor = "text-blue-400";
    if (value === null) {
      displayValue = "null";
      valueColor = "text-muted-foreground";
    }

    return (
      <div className="flex items-center group py-0.5 whitespace-nowrap text-xs font-mono ml-4 hover:bg-muted/30 -ml-2 pl-2 rounded transition-colors pr-2">
        <span className="text-emerald-400 mr-2">"{nodeKey}":</span>
        <span className={`${valueColor} truncate max-w-[200px]`} title={displayValue}>
          {typeof value === 'string' ? `"${displayValue}"` : displayValue}
        </span>
        <button 
          onClick={(e) => handleCopy(e, path)}
          className="ml-auto opacity-0 group-hover:opacity-100 p-1 hover:bg-white/20 rounded text-muted-foreground transition-all"
          title={`Bind or Copy {{${path}}}`}
        >
          <Copy className="w-3 h-3" />
        </button>
      </div>
    );
  }

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsExpanded(!isExpanded);
  };

  const bracketOpen = isArray ? '[' : '{';
  const bracketClose = isArray ? ']' : '}';
  const keys = Object.keys(value);

  if (keys.length === 0) {
    return (
      <div className="flex items-center py-0.5 text-xs font-mono ml-4">
        <span className="text-emerald-400 mr-2">"{nodeKey}":</span>
        <span className="text-muted-foreground">{bracketOpen}{bracketClose}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col text-xs font-mono ml-4">
      <div className="flex items-center cursor-pointer hover:bg-muted/30 py-0.5 -ml-4 pl-4 rounded transition-colors group" onClick={toggle}>
        <div className="w-4 h-4 flex items-center justify-center -ml-4 mr-1 text-muted-foreground">
          {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </div>
        <span className="text-emerald-400 mr-2">"{nodeKey}":</span>
        <span className="text-muted-foreground">
          {isExpanded ? bracketOpen : `${bracketOpen} ... ${bracketClose}`}
        </span>
        <span className="text-muted-foreground/50 ml-2 text-[10px] invisible group-hover:visible transition-all">
          {keys.length} items
        </span>
      </div>
      
      {isExpanded && (
        <div className="border-l border-white/10 ml-[3px]">
          {keys.map((k) => (
            <JsonTreeNode 
              key={k} 
              nodeKey={k} 
              value={value[k as keyof typeof value]} 
              path={isArray ? `${path}[${k}]` : `${path}.${k}`} 
              onNodeSelect={onNodeSelect}
            />
          ))}
        </div>
      )}
      {isExpanded && <div className="ml-1 text-muted-foreground">{bracketClose}</div>}
    </div>
  );
};

export function InteractiveJsonTree({ data, onNodeSelect }: InteractiveJsonTreeProps) {
  if (data === undefined) return null;
  
  if (data === null || typeof data !== 'object') {
    return <div className="text-xs text-muted-foreground font-mono">No parsed data graph available.</div>;
  }

  const keys = Object.keys(data);
  if (keys.length === 0) {
    return <div className="text-xs text-muted-foreground font-mono">{"{}"} (Empty Object)</div>;
  }

  return (
    <div className="w-full h-full overflow-auto bg-zinc-950 p-4 rounded-md border border-border/50 text-white/90">
      <div className="font-mono text-xs text-muted-foreground mb-2">{"{"}</div>
      <div className="border-l border-white/10 ml-[3px]">
        {keys.map((key) => (
          <JsonTreeNode 
            key={key} 
            nodeKey={key} 
            value={data[key as keyof typeof data]} 
            path={key} 
            onNodeSelect={onNodeSelect}
          />
        ))}
      </div>
      <div className="font-mono text-xs text-muted-foreground mt-1">{"}"}</div>
    </div>
  );
}
