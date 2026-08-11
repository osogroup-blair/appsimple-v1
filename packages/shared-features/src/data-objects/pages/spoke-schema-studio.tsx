import { useState } from 'react';
import { Badge } from "@appsimple/ui";
import { Wrench, Database, ListPlus, LayoutTemplate, Box, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@appsimple/ui";
import { useDataModels } from '../api/data';

export function SpokeSchemaStudio() {
  const { data: models, isLoading } = useDataModels();
  
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCustom, setShowCustom] = useState(true);
  const [showSystem, setShowSystem] = useState(false);

  const handleSelect = (modelName: string) => {
    setSelectedId(modelName);
  };

  const platformModels = models?.filter((m: any) => m.taxonomyCategory === 'FOUNDATION' || m.isFoundation) || [];
  const appModels = models?.filter((m: any) => m.taxonomyCategory !== 'FOUNDATION' && !m.isFoundation && !m.name.startsWith('$')) || [];

  const selectedModel = models?.find((m: any) => m.name === selectedId);

  return (
    <div className="flex h-[calc(100vh-64px)] w-full overflow-hidden bg-background">
      {/* Left Sidebar - List */}
      <div className="w-80 border-r bg-card/30 flex flex-col">
        <div className="p-4 border-b bg-card/50 backdrop-blur-sm shrink-0 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold">
              <Wrench className="w-4 h-4 text-primary" />
              <span>Data Structure</span>
            </div>
          </div>
          <div className="bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs px-2.5 py-2 rounded-md border border-blue-500/20 flex items-start gap-2">
            <Database className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <p>Data Schema is managed by the Architecture Blueprint.</p>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-3 space-y-6 custom-scrollbar">
          {isLoading && <div className="text-center text-xs text-muted-foreground py-8 animate-pulse">Loading deployed schemas...</div>}
          
          {!isLoading && appModels.length > 0 && (
            <div className="space-y-2">
              <button 
                onClick={() => setShowCustom(!showCustom)}
                className="w-full text-xs font-semibold uppercase tracking-wider text-muted-foreground px-3 flex items-center justify-between hover:text-foreground transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Box className="w-3.5 h-3.5" /> Custom Collections
                </div>
                {showCustom ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
              {showCustom && appModels.map((m: any) => (
                <button
                  key={m.name}
                  onClick={() => handleSelect(m.name)}
                  className={cn(
                    "w-full text-left px-3 py-2.5 rounded-md text-sm transition-all duration-200 border",
                    selectedId === m.name 
                      ? "bg-primary/10 border-primary/30 text-primary font-medium shadow-sm" 
                      : "bg-transparent border-transparent hover:bg-accent hover:border-border text-foreground"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 truncate">
                      <Database className="w-3.5 h-3.5 opacity-70" />
                      <span className="truncate">{m.name}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {!isLoading && platformModels.length > 0 && (
            <div className="space-y-2 pt-2 border-t">
              <button 
                onClick={() => setShowSystem(!showSystem)}
                className="w-full text-xs font-semibold uppercase tracking-wider text-indigo-500/80 px-3 flex items-center justify-between hover:text-indigo-400 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <LayoutTemplate className="w-3.5 h-3.5" /> System Collections
                </div>
                {showSystem ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
              {showSystem && platformModels.map((m: any) => (
                <button
                  key={m.name}
                  onClick={() => handleSelect(m.name)}
                  className={cn(
                    "w-full text-left px-3 py-2.5 rounded-md text-sm transition-all duration-200 border",
                    selectedId === m.name 
                      ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-600 dark:text-indigo-400 font-medium shadow-sm" 
                      : "bg-transparent border-transparent hover:bg-accent hover:border-border text-foreground opacity-80"
                  )}
                >
                  <div className="flex items-center gap-2 truncate">
                    <Database className="w-3.5 h-3.5 opacity-50" />
                    <span className="truncate">{m.name}</span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {!isLoading && appModels.length === 0 && platformModels.length === 0 && (
            <div className="text-center text-xs text-muted-foreground py-8 px-4 border border-dashed rounded-lg bg-muted/20">
              No collections found.
            </div>
          )}
        </div>
      </div>

      {/* Right Panel - Viewer */}
      <div className="flex-1 overflow-y-auto bg-muted/10 relative">
        {!selectedModel ? (
          <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
            <div className="text-center max-w-sm">
              <Database className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p>Select a collection from the sidebar to inspect its structure and fields.</p>
              <p className="text-xs mt-4 opacity-70">Note: Custom collections are defined for your specific application.</p>
            </div>
          </div>
        ) : (
          <div className="p-8 max-w-4xl mx-auto space-y-8 pb-32">
            
            {/* Header Actions */}
            <div className="flex flex-col gap-2 border-b pb-6">
              <div className="flex items-center gap-3 mb-2">
                {selectedModel.taxonomyCategory === 'FOUNDATION' ? (
                  <Badge variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200">System</Badge>
                ) : (
                  <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">Custom</Badge>
                )}
                {selectedModel.apps?.includes('ALL') && (
                  <Badge variant="outline" className="bg-slate-50 text-slate-600 border-slate-200">Global</Badge>
                )}
              </div>
              <h2 className="text-3xl font-bold tracking-tight">{selectedModel.name}</h2>
              <p className="text-sm text-muted-foreground max-w-2xl leading-relaxed">
                {selectedModel.description || "View the structure and fields of this collection."}
              </p>
            </div>

            {/* Visual Builder */}
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <ListPlus className="w-5 h-5 text-primary" />
                  Fields
                </h3>
                <p className="text-sm text-muted-foreground">The data fields defined for this collection.</p>
              </div>

              <div className="border rounded-lg bg-card overflow-hidden shadow-sm">
                <div className="grid grid-cols-[1fr_120px_100px] gap-4 p-3 bg-muted text-xs font-semibold uppercase text-muted-foreground border-b">
                  <div>Field Name</div>
                  <div>Data Type</div>
                  <div className="text-right">Required</div>
                </div>
                
                <div className="divide-y">
                  {(selectedModel.fields || []).map((field: any) => {
                    let displayType = field.type;
                    if (displayType === 'String') displayType = 'Text';
                    if (displayType === 'Int' || displayType === 'Float') displayType = 'Number';
                    if (displayType === 'DateTime') displayType = 'Date & Time';
                    if (field.isList) displayType += " (List)";
                    
                    return (
                    <div key={field.name} className="grid grid-cols-[1fr_120px_100px] gap-4 p-4 items-center hover:bg-muted/20 transition-colors">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-medium text-foreground">{field.name}</span>
                        {field.isId && <Badge variant="secondary" className="text-[9px] h-4 py-0 px-1">Primary Key</Badge>}
                        {field.isUnique && <Badge variant="secondary" className="text-[9px] h-4 py-0 px-1">Unique</Badge>}
                      </div>
                      <div className="flex items-center">
                        <span className="px-2 py-1 bg-muted rounded-md text-xs font-mono text-muted-foreground border">
                          {displayType}
                        </span>
                      </div>
                      <div className="flex justify-end pr-2">
                        {field.isRequired ? (
                          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Yes</span>
                        ) : (
                          <span className="text-xs text-muted-foreground">No</span>
                        )}
                      </div>
                    </div>
                  )})}
                </div>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
