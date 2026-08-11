import { useState, useMemo } from "react";
import {
  Card, CardHeader, CardTitle, CardContent, CardDescription,
  Badge, Input, ScrollArea
} from "@appsimple/ui";
import { Zap, Search, Wrench, ShieldCheck, CheckCircle2, Lock } from "lucide-react";
import { TOOL_ACTION_SCHEMA } from "../config/action-catalog";
import { useModelData } from '../../page-builder/api/data';

// ─── Component ────────────────────────────────────────────────────────────────

export function PageActionsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  
  // Fetch agents and tool grants to show which agents have access to which tools
  const { data: agents = [] } = useModelData("aiAgent");
  const { data: dbTools = [] } = useModelData("aiTool");
  const { data: grants = [] } = useModelData("aiToolGrant");

  // Map of tool_name -> array of assigned agent names
  const toolAssignments = useMemo(() => {
    const map: Record<string, string[]> = {};
    
    // Initialize map
    Object.keys(TOOL_ACTION_SCHEMA).forEach(key => map[key] = []);

    // For each configured schema tool
    for (const [toolKey, config] of Object.entries(TOOL_ACTION_SCHEMA)) {
      if (config.isSystemDefault) {
        // System defaults are available to ALL active agents
        map[toolKey] = agents.filter((a: any) => a.isActive).map((a: any) => a.name);
      } else {
        // Find the database record for this tool
        const toolRec = dbTools.find((t: any) => t.name === toolKey);
        if (toolRec) {
          // Find grants for this tool
          const toolGrants = grants.filter((g: any) => g.toolId === toolRec.id);
          const assignedAgentIds = toolGrants.map((g: any) => g.agentId);
          // Map IDs to Names
          map[toolKey] = agents
            .filter((a: any) => assignedAgentIds.includes(a.id))
            .map((a: any) => a.name);
        }
      }
    }
    return map;
  }, [agents, dbTools, grants]);

  // Filter tools based on search
  const filteredTools = Object.entries(TOOL_ACTION_SCHEMA).filter(([key, config]) => {
    const searchLower = searchQuery.toLowerCase();
    const matchTool = key.toLowerCase().includes(searchLower) || config.label.toLowerCase().includes(searchLower);
    const matchAction = config.actions.some(action => action.toLowerCase().includes(searchLower));
    return matchTool || matchAction;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6" data-testid="page-composite-actions">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Zap className="w-8 h-8 text-primary" />
            Composite Tool & Action Viewer
          </h1>
          <p className="text-muted-foreground mt-1 max-w-3xl">
            Agent capabilities are now governed by Composite Tools. Each tool exposes specific actions the agent can dispatch.
            Assign tools to agents in the <span className="font-semibold">Agent Management</span> tab.
          </p>
        </div>
      </div>

      {/* Info Alert */}
      <div className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 dark:text-indigo-400 p-4 rounded-lg flex items-start gap-4">
        <ShieldCheck className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="font-semibold text-sm mb-1">Architecture Read-Only View</h4>
          <p className="text-xs leading-relaxed opacity-90">
            This module replaces the legacy Action Catalog. Instead of flat actions, the platform now uses <b>Composite Tools</b> 
            (like <code>dom_interact</code> or <code>page_builder</code>) that accept an <code>action</code> enum parameter. 
            This screen provides visibility into what actions exist inside each tool and which agents are currently granted permission to use them.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 max-w-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            data-testid="input-search-actions"
            placeholder="Search tools or actions..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Tool Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6" data-testid="grid-actions-catalog">
        {filteredTools.map(([toolKey, config]) => {
          const assignments = toolAssignments[toolKey] || [];
          const isSystemDefault = !!config.isSystemDefault;

          return (
            <Card key={toolKey} data-testid={`card-tool-${toolKey}`} className={`flex flex-col overflow-hidden transition-all duration-300 ${isSystemDefault ? 'border-primary/30 ring-1 ring-primary/20' : 'border-border/50'}`}>
              <CardHeader className={`pb-4 ${isSystemDefault ? 'bg-primary/5' : 'bg-muted/10'}`}>
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Wrench className={`w-5 h-5 ${isSystemDefault ? 'text-primary' : 'text-muted-foreground'}`} />
                      {config.label}
                    </CardTitle>
                    <code className="text-xs text-muted-foreground font-mono">Tool: {toolKey}</code>
                  </div>
                  {isSystemDefault ? (
                    <Badge variant="default" className="bg-primary/10 text-primary hover:bg-primary/20 border-0 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> System Default
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="flex items-center gap-1 bg-background text-muted-foreground">
                      <Lock className="w-3 h-3" /> Grantable
                    </Badge>
                  )}
                </div>
                <CardDescription className="pt-2 text-xs leading-relaxed min-h-[40px]">
                  {config.description}
                </CardDescription>
              </CardHeader>
              
              <CardContent className="pt-5 flex-1 flex flex-col gap-5">
                {/* Actions Payload */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <Zap className="w-3.5 h-3.5" /> Enumerable Actions
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {config.actions.map(action => {
                      const isHighlighted = searchQuery && action.toLowerCase().includes(searchQuery.toLowerCase());
                      return (
                        <Badge 
                          key={action} 
                          variant="secondary" 
                          className={`font-mono text-[10.5px] py-1 border transition-colors ${isHighlighted ? 'border-primary text-primary bg-primary/10' : 'border-border bg-muted/30'}`}
                        >
                          {action}
                        </Badge>
                      );
                    })}
                  </div>
                </div>

                {/* Assigned Agents */}
                <div className="space-y-3 mt-auto pt-4 border-t border-border/40">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5" /> Empowered Agents
                  </h4>
                  {isSystemDefault ? (
                    <p className="text-xs text-muted-foreground italic flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      Universally granted to all {assignments.length} active agents.
                    </p>
                  ) : (
                    <ScrollArea className="max-h-[80px]">
                      {assignments.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {assignments.map(agentName => (
                            <Badge key={agentName} variant="outline" className="text-[10px] bg-background">
                              {agentName}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-amber-600/80 italic">Not currently granted to any agent.</p>
                      )}
                    </ScrollArea>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
        
        {filteredTools.length === 0 && (
          <div className="col-span-full py-16 text-center border border-dashed rounded-lg bg-muted/5">
            <Wrench className="w-10 h-10 mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground font-medium">No tools or actions match your search.</p>
          </div>
        )}
      </div>
    </div>
  );
}
