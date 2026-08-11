import { useState, useEffect } from "react";
import { Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Popover, PopoverTrigger, PopoverContent, Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@appsimple/ui";
import { Plus, Trash2, Code, LayoutTemplate, Database, ChevronsUpDown, Check } from "lucide-react";
import { useDataModels } from "../api/data";

interface GraphBlueprintEditorProps {
  viewConfigString: string;
  onChange: (config: string) => void;
}

export function GraphBlueprintEditor({ viewConfigString, onChange }: GraphBlueprintEditorProps) {
  const [mode, setMode] = useState<"visual" | "json">("visual");
  const { data: models } = useDataModels();
  const [openCombobox, setOpenCombobox] = useState<Record<number, boolean>>({});
  const [queries, setQueries] = useState<Array<{
    alias: string;
    model: string;
    action: string;
    whereKey: string;
    whereValue: string;
    limit: string;
  }>>([]);

  // Parse initial config to visual state gracefully
  useEffect(() => {
    if (viewConfigString.trim() && mode === "visual" && queries.length === 0) {
      try {
        const parsed = JSON.parse(viewConfigString);
        const parsedQueries = Object.keys(parsed).map(key => {
          const config = parsed[key];
          let whereKey = "";
          let whereValue = "";
          if (config.where) {
            const keys = Object.keys(config.where);
            if (keys.length > 0) {
              whereKey = keys[0];
              whereValue = config.where[keys[0]];
            }
          }
          return {
            alias: key,
            model: config.model || "",
            action: config.action || "findMany",
            whereKey,
            whereValue,
            limit: config.limit ? String(config.limit) : ""
          };
        });
        setQueries(parsedQueries);
      } catch (e) {
        // Fallback or leave empty on parse failure
      }
    }
  }, [viewConfigString]);

  const commitToParent = (newQueries: typeof queries) => {
    const configObj: Record<string, any> = {};
    newQueries.forEach(q => {
      if (!q.alias || !q.model) return;
      configObj[q.alias] = {
        model: q.model,
        action: q.action,
        ...(q.action === "findUnique" && q.whereKey ? { where: { [q.whereKey]: q.whereValue } } : {}),
        ...(q.action === "findMany" && q.limit ? { limit: parseInt(q.limit) } : {})
      };
    });
    setQueries(newQueries);
    onChange(JSON.stringify(configObj, null, 2));
  };

  const updateQuery = (index: number, field: string, value: string) => {
    const updated = [...queries];
    (updated[index] as any)[field] = value;
    commitToParent(updated);
  };

  const addQuery = () => {
    const newQueries = [...queries, { alias: "", model: "", action: "findMany", whereKey: "", whereValue: "", limit: "10" }];
    setQueries(newQueries);
    onChange(viewConfigString); // Don't commit incomplete query immediately
  };

  const removeQuery = (index: number) => {
    const newQueries = queries.filter((_, i) => i !== index);
    commitToParent(newQueries);
  };

  const toggleCombobox = (idx: number, isOpen: boolean) => {
    setOpenCombobox(prev => ({ ...prev, [idx]: isOpen }));
  };

  // Enforce App Context Boundary Filter
  // (All data models are retrieved, but filter reduces them strictly to those mapped to the current app context).
  const APP_SCOPE_BOUNDARY = "admin-app"; 
  const scopedModels = models?.filter((m: any) => 
    !m.apps || m.apps.length === 0 || m.apps.includes(APP_SCOPE_BOUNDARY)
  );

  if (mode === "json") {
    return (
      <div className="space-y-3 flex flex-col h-full">
        <div className="flex justify-end mb-2">
          <Button variant="ghost" size="sm" onClick={() => setMode("visual")} className="h-7 text-xs px-2 text-muted-foreground"><LayoutTemplate className="w-3 h-3 mr-1.5" /> Switch to Visual Editor</Button>
        </div>
        <textarea 
          className="flex flex-1 w-full rounded-md border border-input bg-background font-mono text-[11px] px-3 py-2 shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          value={viewConfigString} 
          onChange={e => onChange(e.target.value)}
          spellCheck={false}
          placeholder={'{\n  "model": "User"\n}'}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 flex flex-col">
      <div className="flex justify-end border-b pb-2">
        <Button variant="ghost" size="sm" onClick={() => setMode("json")} className="h-7 text-xs px-2 text-muted-foreground"><Code className="w-3 h-3 mr-1.5" /> Switch to JSON Editor</Button>
      </div>
      
      {queries.length === 0 ? (
         <div className="p-6 text-center border-2 border-dashed rounded-lg bg-muted/10 text-muted-foreground">
           <Database className="w-8 h-8 opacity-20 mx-auto mb-2" />
           <p className="text-xs mb-3">No queries defined for this blueprint.</p>
           <Button size="sm" variant="outline" onClick={addQuery}><Plus className="w-4 h-4 mr-1.5" /> Add Data Source</Button>
         </div>
      ) : (
        <div className="space-y-4">
          {queries.map((q, idx) => (
            <div key={idx} className="p-3 border rounded-lg bg-card shadow-sm space-y-3 relative group">
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:bg-destructive/10" onClick={() => removeQuery(idx)}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
              
              <div className="grid grid-cols-2 gap-3 pr-6">
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Alias (e.g. 'users')*</Label>
                  <Input value={q.alias} onChange={(e) => updateQuery(idx, "alias", e.target.value)} className="h-8 text-xs font-mono" placeholder="myVariable" />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Model*</Label>
                  <Popover open={openCombobox[idx]} onOpenChange={(isOpen) => toggleCombobox(idx, isOpen)}>
                    <PopoverTrigger asChild>
                      <Button variant="outline" role="combobox" aria-expanded={openCombobox[idx]} className="w-full justify-between h-8 text-xs font-normal bg-card">
                        {q.model || "Search model..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[200px] p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Search models..." className="h-8 text-xs" />
                        <CommandList>
                          <CommandEmpty>No model found.</CommandEmpty>
                          <CommandGroup>
                            {scopedModels?.map((m: any) => {
                              const val = m.name || m.modelName || (typeof m === "string" ? m : "Unknown");
                              return (
                                <CommandItem
                                  key={val}
                                  value={val}
                                  onSelect={() => {
                                    updateQuery(idx, "model", val);
                                    toggleCombobox(idx, false);
                                  }}
                                >
                                  <Check className={q.model === val ? "mr-2 h-4 w-4 opacity-100" : "mr-2 h-4 w-4 opacity-0"} />
                                  {val}
                                </CommandItem>
                              );
                            })}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Action</Label>
                  <Select value={q.action || undefined} onValueChange={(val) => updateQuery(idx, "action", val)}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="findMany">Multiple Records (findMany)</SelectItem>
                      <SelectItem value="findUnique">Single Record (findUnique)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {q.action === "findUnique" ? (
                  <div className="grid grid-cols-2 gap-2">
                     <div className="space-y-1">
                       <Label className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Match Field</Label>
                       <Input value={q.whereKey} onChange={e => updateQuery(idx, "whereKey", e.target.value)} className="h-8 text-xs" placeholder="e.g. id" />
                     </div>
                     <div className="space-y-1">
                       <Label className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Value Binding</Label>
                       <Input value={q.whereValue} onChange={e => updateQuery(idx, "whereValue", e.target.value)} className="h-8 text-xs font-mono" placeholder="{{url.id}}" />
                     </div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Row Limit</Label>
                    <Input type="number" value={q.limit} onChange={e => updateQuery(idx, "limit", e.target.value)} className="h-8 text-xs" placeholder="10" />
                  </div>
                )}
              </div>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={addQuery} className="w-full border-dashed"><Plus className="w-3 h-3 mr-2" /> Add Connection</Button>
        </div>
      )}
    </div>
  );
}
