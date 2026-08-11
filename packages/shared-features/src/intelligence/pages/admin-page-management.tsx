import { useState, useEffect, useMemo } from "react";
import {
  Card, CardHeader, CardTitle, CardContent,
  Badge, Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Switch, ScrollArea
} from "@appsimple/ui";
import { Bot, Info, Settings2, Database, ChevronRight, ChevronDown, CheckCircle2, Route } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from '../../core/providers/auth-provider';
import { useModelData } from '../../page-builder/api/data';
import { ADMIN_PAGE_TREE, flattenAdminPages } from "../config/admin-page-registry";
import type { AdminPageNode } from "../config/admin-page-registry";

// ─── Types ────────────────────────────────────────────────────────────────────

interface PageAgentRoute {
  id: string;
  routePattern: string;
  agentId: string;
  priority: number;
  isActive: boolean;
  metadata?: { fallbackAgentId?: string; systemInstructions?: string } | null;
  agent: { id: string; name: string; provider: string; model: string };
  createdAt: string;
}

// ─── API Helpers ──────────────────────────────────────────────────────────────

async function fetchRoutes(token: string): Promise<PageAgentRoute[]> {
  const res = await fetch("/api/chat/page-agent-routes", {
    headers: { Authorization: `Bearer ${token}`, "x-app-source": "simple-app" }
  });
  if (!res.ok) throw new Error("Failed to fetch chat routes");
  return res.json();
}

async function createRoute(token: string, data: { routePattern: string; agentId: string; priority: number; isActive: boolean; metadata?: any }) {
  const res = await fetch("/api/chat/page-agent-routes", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, "x-app-source": "simple-app" },
    body: JSON.stringify(data)
  });
  if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed to create route"); }
  return res.json();
}

async function updateRoute(token: string, id: string, data: Partial<{ routePattern: string; agentId: string; priority: number; isActive: boolean; metadata: any }>) {
  const res = await fetch(`/api/chat/page-agent-routes/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, "x-app-source": "simple-app" },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error("Failed to update route");
  return res.json();
}

async function deleteRoute(token: string, id: string) {
  const res = await fetch(`/api/chat/page-agent-routes/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}`, "x-app-source": "simple-app" }
  });
  if (!res.ok) throw new Error("Failed to delete route");
  return res.json();
}

// ─── Component ────────────────────────────────────────────────────────────────

export function AdminPageManagementPage() {
  const { token } = useAuth();
  const { data: agents } = useModelData("aiAgent");
  
  const [routes, setRoutes] = useState<PageAgentRoute[]>([]);
  
  // UI State
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>(() => {
    // Expand all top-level nodes by default
    const initial: Record<string, boolean> = {};
    ADMIN_PAGE_TREE.forEach(node => { initial[node.id] = true; });
    return initial;
  });

  const activeAgents = useMemo(() => (agents || []).filter((a: any) => a.isActive), [agents]);
  const flatNodes = useMemo(() => flattenAdminPages(ADMIN_PAGE_TREE), []);
  const selectedNode = flatNodes.find(n => n.id === selectedNodeId);

  const loadRoutes = async () => {
    if (!token) return;
    try { setRoutes(await fetchRoutes(token)); }
    catch (err: any) { toast.error(err.message); }
  };

  useEffect(() => { loadRoutes(); }, [token]);

  // ─── Inheritance Resolution ─────────────────────────────────────────────────
  
  // A node has explicit config if there's a DB record matching its exact pattern
  const routeRecordMap = useMemo(() => {
    const map: Record<string, PageAgentRoute> = {};
    routes.forEach(r => { map[r.routePattern] = r; });
    return map;
  }, [routes]);

  // Recursively walks up the tree to find the nearest ancestor with a DB record
  const resolveInherited = (nodeId: string): { resolvedRoute: PageAgentRoute | null, isInherited: boolean, ancestorNode?: AdminPageNode } => {
    const node = flatNodes.find(n => n.id === nodeId);
    if (!node) return { resolvedRoute: null, isInherited: false };

    // 1. Check strict match
    if (routeRecordMap[node.routePattern]) {
      return { resolvedRoute: routeRecordMap[node.routePattern], isInherited: false };
    }

    // 2. Check inherited (glob fallback). To do this recursively in the UI, we look at the parent.
    // We can infer parent from the ID structure (e.g. site-structure.pages -> parent is site-structure)
    const parts = node.id.split('.');
    if (parts.length > 1) {
      const parentId = parts.slice(0, -1).join('.');
      const parentResolution = resolveInherited(parentId);
      if (parentResolution.resolvedRoute) {
        return { 
          resolvedRoute: parentResolution.resolvedRoute, 
          isInherited: true,
          ancestorNode: parentResolution.ancestorNode || flatNodes.find(n => n.id === parentId)
        };
      }
    }

    return { resolvedRoute: null, isInherited: false };
  };

  // State for the currently selected node
  const resolution = selectedNode ? resolveInherited(selectedNode.id) : null;
  const isInheriting = resolution?.isInherited || false;
  const activeRecord = resolution?.resolvedRoute;

  // Local form state for the edit panel
  const [formAgentId, setFormAgentId] = useState("");
  const [formFallbackAgentId, setFormFallbackAgentId] = useState("");
  const [formInstructions, setFormInstructions] = useState("");

  // Populate local form state when selecting a node (or when data loads)
  useEffect(() => {
    if (activeRecord) {
      setFormAgentId(activeRecord.agentId);
      setFormFallbackAgentId(activeRecord.metadata?.fallbackAgentId || "");
      setFormInstructions(activeRecord.metadata?.systemInstructions || "");
    } else {
      setFormAgentId(""); setFormFallbackAgentId(""); setFormInstructions("");
    }
  }, [activeRecord?.id, selectedNodeId]); // Re-run when record ID changes or active node changes

  // ─── Actions ────────────────────────────────────────────────────────────────

  const toggleNodeExpansion = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedNodes(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSaveConfig = async () => {
    if (!token || !selectedNode) return;
    if (!formAgentId) return toast.error("Primary Agent is required to un-inherit.");

    // If we're inheriting right now, we need to create a new overriding record
    const metadata = { 
      fallbackAgentId: formFallbackAgentId || undefined,
      systemInstructions: formInstructions || undefined 
    };

    try {
      if (activeRecord && !isInheriting) {
        // Update existing strict record
        await updateRoute(token, activeRecord.id, { agentId: formAgentId, metadata });
        toast.success("Page configuration updated");
      } else {
        // Create new record (un-inheriting)
        // Highest level (length 1) gets lowest priority by standard convention, deeper gets higher
        // (Just an approximation. Backend glob matching handles it natively in resolution anyway, 
        //, but higher priority guarantees it wins strictly over wildcards).
        const depth = selectedNode.id.split('.').length;
        await createRoute(token, { 
          routePattern: selectedNode.routePattern, 
          agentId: formAgentId, 
          priority: depth * 10, 
          isActive: true, 
          metadata 
        });
        toast.success("Page configuration overridden");
      }
      loadRoutes();
    } catch (err: any) { toast.error(err.message); }
  };

  const handleToggleInherit = async (checked: boolean) => {
    if (!token || !selectedNode || !activeRecord) return;
    
    if (checked) {
      // Turn ON inheritance = delete the specific route record
      if (!isInheriting) {
        try {
          await deleteRoute(token, activeRecord.id);
          toast.success("Reverted to inherited settings");
          loadRoutes();
        } catch (err: any) { toast.error(err.message); }
      }
    } else {
      // Turn OFF inheritance = save the current inherited values as a strict override
      handleSaveConfig();
    }
  };

  // ─── Rendering Helpers ──────────────────────────────────────────────────────

  const renderTree = (nodes: AdminPageNode[], depth = 0) => {
    return nodes.map((node) => {
      const isExpanded = expandedNodes[node.id];
      const hasChildren = node.children && node.children.length > 0;
      const res = resolveInherited(node.id);
      
      const Icon = node.icon;
      let statusBadge = null;
      if (!res.resolvedRoute) {
        statusBadge = <Badge variant="secondary" className="text-[9px] h-4 py-0 bg-muted">Unconfigured</Badge>;
      } else if (res.isInherited) {
        statusBadge = <Badge variant="outline" className="text-[9px] h-4 py-0 border-dashed">Inherited</Badge>;
      } else {
        const agentTarget = activeAgents.find((a: any) => a.id === res.resolvedRoute?.agentId);
        statusBadge = (
          <Badge variant="default" className="text-[9px] h-4 py-0 bg-primary/10 text-primary hover:bg-primary/20">
            {agentTarget?.name || 'Unknown'}
          </Badge>
        );
      }

      return (
        <div key={node.id}>
          <button
            data-testid={`tree-node-${node.id}`}
            onClick={() => setSelectedNodeId(node.id)}
            className={`w-full flex items-center justify-between py-2 px-3 hover:bg-muted/50 transition-colors border-l-2 ${
              selectedNodeId === node.id 
                ? 'bg-primary/5 border-primary shadow-sm' 
                : 'border-transparent'
            }`}
            style={{ paddingLeft: `${depth * 1.5 + 0.75}rem` }}
          >
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 flex items-center justify-center shrink-0">
                {hasChildren && (
                  <div onClick={(e) => toggleNodeExpansion(node.id, e)} className="cursor-pointer hover:bg-muted rounded p-0.5">
                    {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />}
                  </div>
                )}
              </div>
              {Icon && <Icon className="w-4 h-4 text-muted-foreground shrink-0" />}
              <div className="flex flex-col items-start min-w-0">
                <span className="text-sm font-medium truncate">{node.label}</span>
                <span className="text-[10px] text-muted-foreground font-mono truncate hidden sm:block">{node.routePattern}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 ml-4">
              {statusBadge}
            </div>
          </button>
          
          {hasChildren && isExpanded && (
            <div className="border-l border-border/50 ml-3.5 mt-0.5">
               {renderTree(node.children!, depth + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6" data-testid="page-admin-page-management">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <Settings2 className="w-8 h-8 text-primary" />
          AI Page Management
        </h1>
        <p className="text-muted-foreground mt-1">
          Configure agent routing and allowed actions for all admin platform pages.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Tree View */}
        <Card className="col-span-1 border-primary/10 shadow-sm flex flex-col h-[calc(100vh-200px)] min-h-[600px]">
          <CardHeader className="py-4 border-b bg-muted/20">
            <CardTitle className="text-sm flex items-center gap-2">
              <Route className="w-4 h-4 text-muted-foreground" /> Admin Platform Pages
            </CardTitle>
          </CardHeader>
          <ScrollArea className="flex-1">
            <div className="py-2">
              {renderTree(ADMIN_PAGE_TREE)}
            </div>
          </ScrollArea>
        </Card>

        {/* Right: Config Panel */}
        <div className="col-span-2">
          {!selectedNode ? (
            <Card className="h-full flex items-center justify-center min-h-[600px] border-dashed">
              <div className="text-center max-w-sm">
                <Route className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                <h3 className="text-lg font-medium mb-1">Select a Page</h3>
                <p className="text-sm text-muted-foreground">Select a page or group from the tree to configure its AI overlay behavior and routing.</p>
              </div>
            </Card>
          ) : (
            <div className="space-y-4">
              <Card className="border-t-4 border-t-primary">
                <CardContent className="p-5 flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-bold flex items-center gap-2">
                      {selectedNode.icon && <selectedNode.icon className="w-5 h-5 text-muted-foreground" />}
                      {selectedNode.label}
                    </h2>
                    <code className="text-xs text-muted-foreground font-mono mt-1 block">Pattern: {selectedNode.routePattern}</code>
                  </div>
                  {/* Inheritance Toggle */}
                  <div className="flex items-center gap-3 bg-muted/50 px-4 py-2 rounded-lg border">
                    <div className="space-y-0.5">
                      <div className="text-sm font-medium">Inherit from Parent</div>
                      {isInheriting && resolution?.ancestorNode && (
                        <div className="text-[10px] text-muted-foreground">From: {resolution.ancestorNode.label}</div>
                      )}
                    </div>
                    <Switch 
                      data-testid="switch-inherit-config"
                      checked={isInheriting} 
                      onCheckedChange={handleToggleInherit} 
                      disabled={selectedNode.id.split('.').length === 1} // Root nodes cannot inherit
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Readonly overlay if inheriting */}
              <div className="relative">
                {isInheriting && (
                  <div className="absolute inset-0 z-10 bg-background/40 backdrop-blur-[1px] rounded-xl flex items-center justify-center pointer-events-none">
                    <Badge variant="secondary" className="px-4 py-2 shadow-sm border font-medium text-xs bg-background backdrop-blur-md">
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1.5 text-primary" /> Inheriting Settings 
                    </Badge>
                  </div>
                )}
                
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <Card>
                      <CardHeader className="pb-3 bg-muted/10">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Bot className="w-4 h-4 text-purple-500" /> Primary Agent
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <Select value={formAgentId} onValueChange={setFormAgentId} disabled={isInheriting}>
                          <SelectTrigger className={!formAgentId ? "border-amber-500/50 bg-amber-500/5" : ""} data-testid="select-primary-agent">
                            <SelectValue placeholder="Select primary agent..." />
                          </SelectTrigger>
                          <SelectContent>
                            {activeAgents.map((a: any) => (
                              <SelectItem key={a.id} value={a.id}>{a.name} <span className="text-muted-foreground ml-1">({a.provider})</span></SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {!formAgentId && !isInheriting && (
                          <p className="text-[10px] text-amber-600 mt-2 flex items-center gap-1"><Info className="w-3 h-3" /> Agent required to save config</p>
                        )}
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3 bg-muted/10">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Bot className="w-4 h-4 text-emerald-500" /> Fallback Agent (Optional)
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <Select value={formFallbackAgentId} onValueChange={setFormFallbackAgentId} disabled={isInheriting}>
                          <SelectTrigger data-testid="select-fallback-agent"><SelectValue placeholder="Select fallback agent..." /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">None</SelectItem>
                            {activeAgents.map((a: any) => (
                              <SelectItem key={a.id} value={a.id}>{a.name} <span className="text-muted-foreground ml-1">({a.provider})</span></SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </CardContent>
                    </Card>
                  </div>

                  <Card>
                    <CardHeader className="pb-3 bg-muted/10">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Database className="w-4 h-4 text-blue-500" /> System Instructions
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4">
                      <textarea
                        data-testid="textarea-system-instructions"
                        value={formInstructions}
                        onChange={e => setFormInstructions(e.target.value)}
                        disabled={isInheriting}
                        placeholder="Optional system instructions prepended to every AI turn on this route..."
                        className="flex min-h-[80px] w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-75 resize-y"
                      />
                    </CardContent>
                  </Card>

                  {!isInheriting && (
                    <div className="flex justify-end pt-2">
                      <Button onClick={handleSaveConfig} disabled={!formAgentId} className="w-full sm:w-auto" data-testid="btn-save-page-config">Save Page Configuration</Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
