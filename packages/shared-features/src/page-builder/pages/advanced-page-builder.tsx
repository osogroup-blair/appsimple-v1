import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useModelQuery as nativeUseModelQuery } from "../config/library-registry";
import { 
  Button, 
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Badge,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  ScrollArea,
  Switch
} from "@appsimple/ui";
import { ArrowLeft, Play, Code2, Database, Settings2, Monitor, Tablet, Smartphone, Save, Plus, Trash2, Search, Braces, Paintbrush, Copy, Check, ChevronRight, ChevronLeft, ChevronDown, Zap, Package, Beaker, Terminal, Activity, X, ListTodo } from "lucide-react";
import { toast } from "sonner";
import Editor from "@monaco-editor/react";
import { LiveProvider, LiveError, LivePreview } from "react-live";
import { useAdvancedBuilderStore, createDefaultAgentPage, getCompiledSource } from "../stores/advanced-builder-store";
import { useShallow } from "zustand/react/shallow";
import { useModelData, useUpdateRecord } from "../api/data";
import { useRegisterChatContext } from '../../core/chat/chat-context';
import { useRealtime } from "../../core/realtime/use-realtime";
import { BUILDER_RUNTIME_ACTIONS } from "../config/builder-actions";
import { useBlueprintStore } from "../../design-time/store/blueprint-store";
import { ErrorBoundary } from "../../core/states/error-boundary";
import { buildScopeFromDependencies, getToggleableLibraries } from "../config/library-registry";
import { buildRuntimeActionScope } from "../config/runtime-action-factory";
function SandboxDebuggerDrawer({ showConsole, setShowConsole, consoleTab, setConsoleTab }: any) {
  const sandboxLogs = useAdvancedBuilderStore(s => s.sandboxLogs);
  const networkTraces = useAdvancedBuilderStore(s => s.networkTraces);
  const clearSandbox = useAdvancedBuilderStore(s => s.clearSandbox);

  if (!showConsole) return null;

  return (
    <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-[#1e1e1e] border-t border-[#333] shadow-[0_-10px_30px_rgba(0,0,0,0.5)] z-50 flex flex-col font-mono text-[11px] animate-in slide-in-from-bottom-5">
      <div className="flex border-b border-[#333] bg-[#252526] items-center px-3 h-8 shrink-0 justify-between">
        <div className="flex gap-4 h-full">
          <button className={`h-full px-2 flex items-center gap-2 ${consoleTab === 'logs' ? 'text-white border-b border-blue-500' : 'text-zinc-400 hover:text-zinc-200'}`} onClick={() => setConsoleTab('logs')}>
            <Terminal className="w-3 h-3" /> Sandbox Console ({sandboxLogs.length})
          </button>
          <button className={`h-full px-2 flex items-center gap-2 ${consoleTab === 'network' ? 'text-white border-b border-amber-500' : 'text-zinc-400 hover:text-zinc-200'}`} onClick={() => setConsoleTab('network')}>
            <Activity className="w-3 h-3" /> Network Trace ({networkTraces.length})
          </button>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="w-5 h-5 text-zinc-400 hover:text-white" onClick={() => clearSandbox()} title="Clear">
            <Trash2 className="w-3 h-3" />
          </Button>
          <Button variant="ghost" size="icon" className="w-5 h-5 text-zinc-400 hover:text-white" onClick={() => setShowConsole(false)}>
            <X className="w-3 h-3" />
          </Button>
        </div>
      </div>
      <ScrollArea className="flex-1 text-[#cccccc] bg-[#1e1e1e]">
         {consoleTab === 'logs' ? (
           <div className="p-2 space-y-1">
             {sandboxLogs.length === 0 ? (
               <p className="text-zinc-600 italic px-2 pt-1 mt-1">No console output.</p>
             ) : sandboxLogs.map(log => (
               <div key={log.id} className={`px-2 py-1 flex border-b border-[#333]/40 ${log.type === 'error' ? 'text-red-400 bg-red-950/30' : log.type === 'warn' ? 'text-amber-400 bg-amber-950/30' : 'hover:bg-white/5'}`}>
                  <span className="w-16 shrink-0 opacity-50 tabular-nums">
                     {log.timestamp.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit' })}
                  </span>
                  <span className="flex-1 break-all flex flex-wrap gap-1">
                    {log.message.map((m: any, i: number) => (
                      <span key={i}>{typeof m === 'object' ? JSON.stringify(m) : String(m)}</span>
                    ))}
                  </span>
               </div>
             ))}
           </div>
         ) : (
           <div className="p-2 space-y-2">
             {networkTraces.length === 0 ? (
               <p className="text-zinc-600 italic px-2 pt-1 mt-1">No network requests intercepted.</p>
             ) : networkTraces.map(trace => (
               <div key={trace.id} className="p-2 border border-[#333] rounded bg-white/5 flex flex-col gap-1">
                  <div className="flex gap-2 items-center">
                    <Badge variant="outline" className={`text-[9px] uppercase font-mono px-1 py-0 h-4 ${trace.mocked ? 'text-amber-500 border-amber-500/50' : 'text-blue-500 border-blue-500/50'}`}>{trace.operation}</Badge>
                    <span className="text-white font-bold">{trace.url}</span>
                    <span className="text-zinc-500 ml-auto">{trace.timestamp.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit' })}</span>
                  </div>
                  <div className="text-zinc-400 pl-0 mt-1">
                    Payload: <span className="text-indigo-300">{JSON.stringify(trace.payload || {})}</span>
                  </div>
               </div>
             ))}
           </div>
         )}
      </ScrollArea>
    </div>
  );
}

function SandboxDebuggerToggle({ showConsole, setShowConsole }: any) {
  const logCount = useAdvancedBuilderStore(s => s.sandboxLogs.length);
  const traceCount = useAdvancedBuilderStore(s => s.networkTraces.length);

  return (
    <Button 
      variant="secondary" 
      size="sm" 
      className={`absolute top-4 right-4 z-40 rounded-full shadow-lg border border-border bg-card/90 backdrop-blur-md transition-all ${showConsole ? 'opacity-0 scale-90 pointer-events-none' : 'opacity-100 scale-100'}`}
      onClick={() => setShowConsole(true)}
    >
       <Terminal className="w-4 h-4 mr-2 text-indigo-500" />
       Debug IDE
       {(logCount > 0 || traceCount > 0) && (
         <Badge className="ml-2 bg-red-500 px-1 py-0 h-4 text-[9px]">{logCount + traceCount}</Badge>
       )}
    </Button>
  );
}

function PayloadExplorerNode({ data, path = "", name = "mock_payload" }: { data: any, path?: string, name?: string }) {
  const [expanded, setExpanded] = useState(path === "");
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    const copyText = path ? `data.${path}` : 'data';
    navigator.clipboard.writeText(copyText);
    setCopied(true);
    toast.success(`Copied path: ${copyText}`);
    setTimeout(() => setCopied(false), 2000);
  };

  if (typeof data !== 'object' || data === null) {
    return (
      <div className="flex items-center gap-2 py-0.5 group">
        <span className="text-[10px] text-muted-foreground mr-1 space-x-2 w-4 inline-block"></span>
        <span className="text-[11px] font-semibold text-blue-400">{name}:</span>
        <span className="text-[11px] font-mono text-emerald-400">
          {typeof data === 'string' ? `"${data}"` : String(data)}
        </span>
        <button onClick={handleCopy} className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 hover:bg-muted rounded ml-2">
          {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3 text-muted-foreground" />}
        </button>
      </div>
    );
  }

  const isArray = Array.isArray(data);
  const keys = Object.keys(data);

  return (
    <div className="flex flex-col">
      <div 
        className="flex items-center gap-1 py-0.5 cursor-pointer hover:bg-muted/30 group"
        onClick={() => setExpanded(!expanded)}
      >
        <button className="p-0.5 text-muted-foreground hover:text-foreground">
          {expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </button>
        <span className="text-[11px] font-semibold text-indigo-400">{name}</span>
        <span className="text-[10px] text-muted-foreground">{isArray ? `[${keys.length}]` : `{${keys.length}}`}</span>
        
        {path && (
          <button onClick={handleCopy} className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 hover:bg-muted rounded ml-2">
            {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3 text-muted-foreground" />}
          </button>
        )}
      </div>
      
      {expanded && (
        <div className="pl-4 border-l border-border/40 ml-1.5 flex flex-col gap-0.5 mt-0.5">
          {keys.map(key => (
            <PayloadExplorerNode 
              key={key} 
              name={key} 
              data={(data as any)[key]} 
              path={path ? `${path}${isArray ? `[${key}]` : `.${key}`}` : key} 
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function AdvancedPageBuilder() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState("config");
  const [rightTab, setRightTab] = useState("preview");
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [mockParams, setMockParams] = useState('{"id": "user_1"}');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [configSubTab, setConfigSubTab] = useState("general");
  const [configNavCollapsed, setConfigNavCollapsed] = useState(false);
  const [showConsole, setShowConsole] = useState(false);
  const [consoleTab, setConsoleTab] = useState("logs");
  
  const { 
    page, isDirty, loadPage, loadDraft, reset, patch, updateCodeSource, updateCodeDependencies, 
    updateTransformSource, updateReturnSource, addQuery, updateQuery, removeQuery, 
    updateDataPayload, updateCustomCss, updateVisualStyles, updateAgentMeta, updateTestSpecs,
    simulatedRoute, updateSimulatedRoute
  } = useAdvancedBuilderStore(useShallow(s => ({
    page: s.page, isDirty: s.isDirty, loadPage: s.loadPage, loadDraft: s.loadDraft, reset: s.reset, patch: s.patch,
    updateCodeSource: s.updateCodeSource, updateCodeDependencies: s.updateCodeDependencies,
    updateTransformSource: s.updateTransformSource, updateReturnSource: s.updateReturnSource,
    addQuery: s.addQuery, updateQuery: s.updateQuery, removeQuery: s.removeQuery,
    updateDataPayload: s.updateDataPayload, updateCustomCss: s.updateCustomCss,
    updateVisualStyles: s.updateVisualStyles, updateAgentMeta: s.updateAgentMeta,
    updateTestSpecs: s.updateTestSpecs, simulatedRoute: s.simulatedRoute, updateSimulatedRoute: s.updateSimulatedRoute
  })));

  const { project } = useBlueprintStore();
  const [runtimeModels, setRuntimeModels] = useState<string[]>([]);
  const [dynamicPayload, setDynamicPayload] = useState<any>({});

  useEffect(() => {
    const fetchModels = async () => {
      try {
        const token = localStorage.getItem('admin-token') || localStorage.getItem('auth_token') || '';
        const res = await fetch('/api/admin/data/models', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'x-app-source': 'simple-app'
          }
        });
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data)) {
            setRuntimeModels(json.data.map((m: any) => m.name));
          }
        }
      } catch (err) {
        console.error('Failed to fetch runtime models:', err);
      }
    };
    fetchModels();
  }, []);

  useEffect(() => {
    const fetchQueryData = async () => {
      if (!page?.page_data?.queries?.length) {
        setDynamicPayload({});
        return;
      }
      
      const payload: any = {};
      const token = localStorage.getItem('admin-token') || localStorage.getItem('auth_token') || '';
      
      for (const q of page.page_data.queries) {
        if (!q.model) continue;
        try {
          const res = await fetch(`/api/admin/data/${q.model}/query`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
              'x-app-source': 'simple-app'
            },
            body: JSON.stringify({
              operation: q.operation || 'findMany',
              where: q.parameters || {}
            })
          });
          if (res.ok) {
            const json = await res.json();
            payload[q.bindTo] = json.data;
          }
        } catch (err) {
          console.error('Failed to execute query in IDE:', q.name, err);
        }
      }
      setDynamicPayload(payload);
    };
    
    fetchQueryData();
  }, [JSON.stringify(page?.page_data?.queries)]);

  const modelOptions = useMemo(() => {
    const defaultModels = ["User", "Company", "Contact", "Deal", "Ticket", "Activity", "Project", "Page"];
    const models = new Set<string>([...defaultModels, ...runtimeModels]);
    
    if (project?.architecture?.business_objects) {
      project.architecture.business_objects.forEach((bo: any) => {
        models.add(bo.name);
      });
    }
    return Array.from(models).sort();
  }, [project, runtimeModels]);

  useRealtime({
    AI_DRAFT_READY: (data) => {
      if (data.pageId === id) {
        toast.info(`AI generated a draft: ${data.rationale || "Updates applied."}`);
        // data.content should be an AgentFirstPageData structure for advanced builder
        if (data.content?.page_code) {
           loadDraft(data.content);
        }
      }
    }
  });

  const updatePage = useUpdateRecord("page");
  
  const { data: pages, isLoading: pagesLoading } = useModelData("page");
  const { data: experiments } = useModelData("experiment");
  const { data: revisions } = useModelData("pageRevision");
  const { data: agents } = useModelData("aiAgent");
  
  const dbPage = pages?.find((p: any) => p.id === id);
  const pageExperiments = experiments?.filter((e: any) => e.pageId === id) || [];
  const pageRevisions = (revisions || [])
     .filter((r: any) => r.pageId === id)
     .sort((a: any, b: any) => b.version - a.version);

  const [seoForm, setSeoForm] = useState({ metaTitle: "", metaDesc: "", metaImage: "", canonicalUrl: "" });

  useEffect(() => {
    if (pagesLoading) return;

    if (dbPage) {
      if (!page && id) {
        if (dbPage.content && dbPage.content.page_code) {
          // Hydrate from existing agent payload
          loadPage({ id, slug: dbPage.slug || id, version: dbPage.content.version || "1.0.0", ...dbPage.content });
        } else {
          loadPage(createDefaultAgentPage(id, dbPage.slug || id));
        }
      }
      
      setSeoForm({
        metaTitle: dbPage.metaTitle || "",
        metaDesc: dbPage.metaDesc || "",
        metaImage: dbPage.metaImage || "",
        canonicalUrl: dbPage.canonicalUrl || ""
      });
    }
  }, [id, loadPage, dbPage, pagesLoading]);

  // Handle exiting component to avoid dirty state leaks
  useEffect(() => {
    return () => reset();
  }, [reset]);

  const handleSave = async () => {
    if (!page) return;
    try {
      await updatePage.mutateAsync({
        id: page.id,
        data: {
          content: {
            page_code: page.page_code,
            page_data: page.page_data,
            page_config: page.page_config,
            page_agent_meta: page.page_agent_meta
          }
        }
      });
      loadPage(page); // clear isDirty state
      toast.success("Advanced page schema saved to database successfully.");
    } catch(err) {
      toast.error("Failed to save advanced page payload.");
    }
  };

  const handleSimulateAgent = () => {
    toast.info("Agent simulates patching SEO Title:");
    patch("page_config.seo.metaTitle", "Agent Optimized Title " + Math.floor(Math.random() * 100));
  };

  const handleRestoreRevision = (rev: any) => {
    try {
      let content = rev.content;
      if (typeof content === 'string') {
        content = JSON.parse(content);
      }
      if (content && content.page_code) {
        loadPage(content);
        toast.success(`Restored Advanced Agent Payload Snapshot ${rev.version}.`);
      } else {
        toast.error("Format mismatch: Not an AgentFirst Payload.");
      }
    } catch (e) {
      toast.error("Corrupted Revision Bypass.");
    }
  };

  const handleEvaluateQueries = async () => {
    let params = {};
    if (mockParams.trim()) {
      try { params = JSON.parse(mockParams); } catch (e) { return toast.error("Invalid Test Parameters JSON"); }
    }
    
    setIsEvaluating(true);
    try {
      const token = localStorage.getItem("admin-token") || localStorage.getItem("auth_token") || "";
      let payload: Record<string, any> = {};

      for (const query of page?.page_data?.queries || []) {
        const resolvedParams: Record<string, any> = {};
        for (const [key, value] of Object.entries(query.parameters)) {
           let boundValue = value;
           if (typeof boundValue === 'string' && boundValue.includes('{{url.')) {
              for (const [paramKey, paramVal] of Object.entries(params)) {
                  boundValue = boundValue.replace(`{{url.${paramKey}}}`, paramVal as string);
              }
           }
           resolvedParams[key] = boundValue;
        }

        const endpoint = `/api/admin/data/${query.model}/query`;
        try {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
            body: JSON.stringify({ operation: query.operation, where: resolvedParams })
          });
          
          if (res.ok) {
             const data = await res.json();
             payload[query.bindTo] = data.data || data;
          } else {
             payload[query.bindTo] = { simulated_data: "Proxy Fallback", model: query.model, parameters: resolvedParams };
          }
        } catch (e) {
          payload[query.bindTo] = { simulated_data: "Network Fallback", model: query.model, parameters: resolvedParams };
        }
      }

      updateDataPayload(payload);
      toast.success("Gateway queries evaluated successfully!");
    } catch (e) {
      toast.error("Failed to evaluate Gateway Queries.");
    } finally {
      setIsEvaluating(false);
    }
  };

  // ─── Register context for the global chat overlay ──────────────────────
  // IMPORTANT: Must be called before any conditional returns to obey React hook rules
  const agentMeta = page?.page_agent_meta;

  // Build runtime action functions for LiveProvider scope injection
  const enabledRuntimeActions = useMemo(() => {
    const runtimeConfigs = agentMeta?.runtimeActions || {};
    const enabledIds = Object.entries(runtimeConfigs).filter(([, c]) => c.enabled).map(([id]) => id);
    return enabledIds;
  }, [agentMeta?.runtimeActions]);

  const runtimeActionScope = useMemo(() => {
    const configs = agentMeta?.runtimeActions || {};
    return buildRuntimeActionScope(enabledRuntimeActions, configs, navigate);
  }, [enabledRuntimeActions, agentMeta?.runtimeActions, navigate]);

  const ideSimulationContext = useMemo(() => {
    return {
      console: {
        log: (...args: any[]) => { console.log('Sandbox:', ...args); useAdvancedBuilderStore.getState().addSandboxLog({ type: 'log', message: args }); },
        info: (...args: any[]) => { console.info('Sandbox:', ...args); useAdvancedBuilderStore.getState().addSandboxLog({ type: 'info', message: args }); },
        warn: (...args: any[]) => { console.warn('Sandbox:', ...args); useAdvancedBuilderStore.getState().addSandboxLog({ type: 'warn', message: args }); },
        error: (...args: any[]) => { console.error('Sandbox:', ...args); useAdvancedBuilderStore.getState().addSandboxLog({ type: 'error', message: args }); }
      },
      useParams: () => simulatedRoute.params,
      useLocation: () => ({ pathname: simulatedRoute.path, search: new URLSearchParams(simulatedRoute.searchParams).toString(), hash: '', state: null, key: 'default' }),
      useNavigate: () => (path: string) => { 
        toast.info(`Simulated Route Navigation intercepted to: ${path}`);
        useAdvancedBuilderStore.getState().addSandboxLog({ type: 'info', message: [`[Router] Simulated navigation to: ${path}`] });
      },
      useModelQuery: (model: string, config: any = {}) => {
        const result = nativeUseModelQuery(model, config);
        useEffect(() => {
          useAdvancedBuilderStore.getState().addNetworkTrace({ model, operation: 'find', url: `/api/admin/data/${model}`, payload: config, mocked: false });
        }, [model, JSON.stringify(config)]);
        return result;
      },
      useModelMutation: (model: string) => ({
        create: async (data: any) => {
          useAdvancedBuilderStore.getState().addNetworkTrace({ model, operation: 'create', url: `/api/admin/data/${model}`, payload: data, mocked: true });
          toast.info(`Intercepted write simulation for ${model}`);
          return { success: true };
        },
        update: async (id: string, data: any) => {
          useAdvancedBuilderStore.getState().addNetworkTrace({ model, operation: 'update', url: `/api/admin/data/${model}/${id}`, payload: data, mocked: true });
          toast.info(`Intercepted write simulation for ${model}`);
          return { success: true };
        },
        remove: async (id: string) => {
          useAdvancedBuilderStore.getState().addNetworkTrace({ model, operation: 'delete', url: `/api/admin/data/${model}/${id}`, payload: null, mocked: true });
          toast.info(`Intercepted write simulation for ${model}`);
          return { success: true };
        },
        saving: false
      })
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simulatedRoute.path, JSON.stringify(simulatedRoute.params)]);

  const liveScope = useMemo(() => ({ 
    ...buildScopeFromDependencies(page?.page_code?.dependencies, ideSimulationContext), 
    ...runtimeActionScope, 
    mock_payload: { ...(page?.page_data?.mock_payload || {}), ...dynamicPayload }, 
    page_config: page?.page_config || {} 
  }), [page?.page_code?.dependencies, ideSimulationContext, runtimeActionScope, page?.page_data?.mock_payload, page?.page_config, dynamicPayload]);

  useRegisterChatContext(page ? {
    pageId: page.id,
    platformObjects: [
      {
        id: page.id,
        type: 'AdvancedPage',
        slug: page.slug,
        version: page.version,
        sourceLength: page.page_code?.source?.length || 0,
        engine: page.page_code?.engine,
        queryCount: page?.page_data?.queries?.length || 0,
      },
      // Full mock payload data so AI can see actual values
      ...(page?.page_data?.mock_payload && Object.keys(page.page_data.mock_payload).length > 0 ? [{
        id: `${page.id}_mockPayload`,
        type: 'PageViewData',
        ...page.page_data.mock_payload,
      }] : []),
      // Full query definitions
      ...(page?.page_data?.queries && page.page_data.queries.length > 0 ? [{
        id: `${page.id}_queries`,
        type: 'QueryDefinitions',
        queries: page.page_data.queries,
      }] : []),
    ],
    uiState: {
      activeTab,
      rightTab,
      viewport,
      isDirty,
      sourcePreview: page?.page_code?.source?.slice(0, 300),
      queryCount: page?.page_data?.queries?.length || 0,
      hasCustomCss: !!(page?.page_config?.customCss && page?.page_config?.customCss.length > 0),
      hasMockPayload: !!(page?.page_data?.mock_payload && Object.keys(page.page_data.mock_payload).length > 0),
    },
    actions: [
      { id: 'builder_write_code', label: 'Write Code', description: 'Modify the page source code (JSX)' },
      { id: 'builder_add_query', label: 'Add Query', description: 'Add a new backend data query to the page execution' },
      { id: 'builder_update_styles', label: 'Update Styles', description: 'Update the global CSS and visual styles' },
      ...(agentMeta?.runtimeActions ? Object.entries(agentMeta.runtimeActions)
          .filter(([, config]) => config.enabled)
          .map(([id]) => {
             const def = BUILDER_RUNTIME_ACTIONS.find(a => a.id === id);
             return { id, label: def?.label || id, description: def?.description || 'Page action' };
          }) : [])
    ],
    agentMeta: agentMeta ? {
      systemInstructions: agentMeta.systemInstructions,
      contextHints: agentMeta.contextHints,
      allowedActions: agentMeta.allowedActions,
      agentOverrideId: agentMeta.agentOverrideId,
      actionBindings: agentMeta.actionBindings,
      runtimeActions: agentMeta.runtimeActions,
    } : undefined,
    onAction: (actionId, payload) => {
      if (actionId === 'builder_write_code') {
        if (payload?.transformSource !== undefined || payload?.returnSource !== undefined) {
          if (payload.transformSource !== undefined) updateTransformSource(payload.transformSource);
          if (payload.returnSource !== undefined) updateReturnSource(payload.returnSource);
          toast.success('AI updated page code via overlay');
        } else if (payload?.jsxString) {
          // Legacy: auto-split a monolithic jsxString
          updateCodeSource(payload.jsxString);
          toast.success('AI updated page code via overlay');
        }
      }
      if (actionId === 'builder_add_query' && payload) {
        addQuery({ id: crypto.randomUUID(), name: 'AI Query', parameters: {}, ...payload });
        toast.success('AI added a data query via overlay');
      }
      if (actionId === 'builder_update_styles') {
        if (payload?.cssString) { updateCustomCss(payload.cssString); toast.success('AI updated CSS via overlay'); }
        if (payload?.visualStyles) { updateVisualStyles(payload.visualStyles); toast.success('AI updated visual styles via overlay'); }
      }
    }
  } : {});

  if (!page) {
    return <div className="p-8 text-center text-muted-foreground animate-pulse">Loading Agent Workspace...</div>;
  }

  return (
    <div className="h-full flex flex-col bg-background overflow-hidden relative">
      {/* HEADER */}
      <header className="h-14 border-b flex items-center justify-between px-4 bg-card shrink-0">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/admin/site-structure/pages")}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-semibold text-sm">Advanced IDE</h1>
              <Badge variant="secondary" className="text-[10px] h-4 py-0 bg-emerald-500/10 text-emerald-600 border-emerald-500/20">Agent-First Builder</Badge>
            </div>
            <Badge variant="outline" className="text-[10px] font-mono mt-0.5">Page ID: {id}</Badge>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleSimulateAgent} className="gap-2 border-indigo-200 text-indigo-700 hover:bg-indigo-50">
            <Play className="w-4 h-4" />
            Simulate AI Agent
          </Button>
          <Button size="sm" onClick={handleSave} className="gap-2" data-testid="builder-save-btn" data-state={isDirty ? 'dirty' : 'saved'}>
            <Save className="w-4 h-4" />
            {isDirty ? "Save Changes*" : "Saved"}
          </Button>
        </div>
      </header>

      {/* WORKSPACE */}
      <div className="flex-1 flex overflow-hidden w-full relative">
          
          {/* LEFT PANEL: The Agent Workspace (Code, Data, Config) */}
          <div className={`${leftCollapsed ? 'w-12 bg-muted/30 items-center pt-2' : rightCollapsed ? 'flex-1' : 'w-1/2'} border-r bg-card flex flex-col overflow-hidden transition-all duration-300 relative z-20`}>
            {leftCollapsed ? (
              <Button variant="ghost" size="icon" onClick={() => setLeftCollapsed(false)} title="Expand Left Panel">
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
              </Button>
            ) : (
              <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col w-full h-full overflow-hidden">
                <div className="p-[5px] border-b bg-muted/40 shrink-0 flex items-center justify-between">
                  <TabsList className="flex-1 grid grid-cols-5 h-9 bg-background/50 border shadow-sm mr-2">
                    <TabsTrigger value="config" className="text-[10px] md:text-[11px] px-0" title="Config"><Settings2 className="w-3 h-3 md:mr-1" /><span className="hidden md:inline">Config</span></TabsTrigger>
                    <TabsTrigger value="imports" className="text-[10px] md:text-[11px] px-0" title="Imports"><Package className="w-3 h-3 md:mr-1" /><span className="hidden md:inline">Imports</span></TabsTrigger>
                    <TabsTrigger value="query" className="text-[10px] md:text-[11px] px-0" title="Query"><Search className="w-3 h-3 md:mr-1" /><span className="hidden md:inline">Query</span></TabsTrigger>
                    <TabsTrigger value="data" className="text-[10px] md:text-[11px] px-0" title="Data"><Database className="w-3 h-3 md:mr-1" /><span className="hidden md:inline">Data</span></TabsTrigger>
                    <TabsTrigger value="styles" className="text-[10px] md:text-[11px] px-0" title="Styles"><Paintbrush className="w-3 h-3 md:mr-1" /><span className="hidden md:inline">Styles</span></TabsTrigger>
                  </TabsList>
                  <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => setLeftCollapsed(true)} title="Collapse Left Panel">
                    <ChevronLeft className="w-4 h-4 text-muted-foreground" />
                  </Button>
                </div>

              {/* Imports Tab */}
              <TabsContent value="imports" className="flex-1 flex-col data-[state=active]:flex m-0 h-full border-none outline-none overflow-hidden bg-muted/5">
                <div className="p-3 border-b text-xs font-semibold uppercase text-muted-foreground flex items-center justify-between shrink-0 bg-muted/20">
                  <span className="flex items-center gap-2"><Package className="w-4 h-4 text-indigo-500" /> Library Dependencies</span>
                </div>
                
                <ScrollArea className="flex-1 p-4 bg-muted/5">
                  <div className="space-y-6 max-w-2xl">
                    <div className="bg-card p-4 rounded-md border shadow-sm">
                      <h3 className="text-xs font-bold uppercase tracking-wider mb-3">Baseline Injected Scope</h3>
                      <p className="text-[11px] text-muted-foreground mb-3">These libraries are universally available in the builder and viewer execution block contexts automatically.</p>
                      <div className="flex flex-wrap items-center gap-2">
                        {(['React', 'UI', 'Lucide', 'Link', 'Helmet'] as const).map(name => (
                          <Badge key={name} variant="secondary" className="text-xs py-1 px-3 bg-emerald-500/10 text-emerald-600 border-emerald-500/20">{name}</Badge>
                        ))}
                      </div>
                    </div>

                    <div className="bg-card p-4 rounded-md border shadow-sm">
                      <h3 className="text-xs font-bold uppercase tracking-wider mb-3">Toggleable Libraries</h3>
                      <p className="text-[11px] text-muted-foreground mb-4">Toggle additional libraries needed for this specific page. Enabling them injects them into the LiveProvider scope.</p>
                      <div className="space-y-3">
                        {getToggleableLibraries().map(lib => {
                          const isEnabled = !!page.page_code.dependencies?.[lib.packageName];
                          return (
                            <div key={lib.packageName} className={`p-3 border rounded-md transition-all flex items-start gap-3 ${isEnabled ? 'bg-indigo-500/5 border-indigo-500/30' : 'bg-muted/30 border-border/50'}`}>
                              <Switch 
                                checked={isEnabled} 
                                onCheckedChange={(checked) => {
                                  const newDeps = { ...(page.page_code.dependencies || {}) };
                                  if (!checked) delete newDeps[lib.packageName];
                                  else newDeps[lib.packageName] = '^1.0.0';
                                  updateCodeDependencies(newDeps);
                                }}
                                className="mt-0.5"
                              />
                              <div>
                                <h4 className={`text-xs font-bold ${isEnabled ? 'text-indigo-700' : 'text-foreground'}`}>{lib.label}</h4>
                                <p className="text-[11px] text-muted-foreground mt-1">{lib.usageHint}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </ScrollArea>
              </TabsContent>

              {/* Query Definition GUI Tab */}
              <TabsContent value="query" className="flex-1 flex-col data-[state=active]:flex m-0 h-full border-none outline-none overflow-hidden">
                <div className="p-3 border-b text-xs font-semibold uppercase text-muted-foreground flex items-center justify-between shrink-0 bg-muted/20">
                  <span className="flex items-center gap-2"><Search className="w-4 h-4 text-indigo-500" /> Gateway Queries</span>
                  <Button size="sm" variant="outline" className="h-6 text-[10px] px-2 gap-1" onClick={() => addQuery({ id: crypto.randomUUID(), name: 'New Query', model: 'user', operation: 'findOne', parameters: {}, bindTo: 'user_data' })}>
                    <Plus className="w-3 h-3" /> Add Query
                  </Button>
                </div>
                
                <ScrollArea className="flex-1 p-4 bg-muted/5">
                  <div className="space-y-4 mb-8">
                    {page?.page_data?.queries?.map(query => (
                      <div key={query.id} className="bg-card p-3 rounded-md border shadow-sm relative group">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="absolute top-1 right-1 h-6 w-6 text-muted-foreground opacity-50 group-hover:opacity-100 hover:text-red-500"
                          onClick={() => removeQuery(query.id)}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                        <div className="space-y-3 mt-1">
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <Label className="text-[10px] uppercase">Query Name</Label>
                              <Input className="h-7 text-xs" value={query.name} onChange={e => updateQuery(query.id, { name: e.target.value })} />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-[10px] uppercase">Bind To Variable</Label>
                              <Input className="h-7 text-xs font-mono" value={query.bindTo} onChange={e => updateQuery(query.id, { bindTo: e.target.value })} />
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <Label className="text-[10px] uppercase">Model / Resource</Label>
                              <Select value={query.model} onValueChange={val => updateQuery(query.id, { model: val })}>
                                <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  {modelOptions.map(m => (
                                    <SelectItem key={m} value={m}>{m}</SelectItem>
                                  ))}
                                  <SelectItem value="custom">Custom Endpoint</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-1">
                              <Label className="text-[10px] uppercase">Operation</Label>
                              <Select value={query.operation} onValueChange={(val: any) => updateQuery(query.id, { operation: val })}>
                                <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="findOne">Fetch Single Object (findOne)</SelectItem>
                                  <SelectItem value="findMany">Fetch List (findMany)</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>

                          <div className="space-y-1 pt-1 border-t">
                            <Label className="text-[10px] uppercase flex justify-between">
                              <span>Dynamic Parameters (JSON)</span>
                            </Label>
                            <Input 
                              className="h-7 text-xs font-mono bg-muted/30" 
                              value={JSON.stringify(query.parameters)} 
                              onChange={e => {
                                try {
                                  updateQuery(query.id, { parameters: JSON.parse(e.target.value) });
                                } catch (err) {}
                              }} 
                              placeholder='{"id": "{{url.id}}"}'
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                    {(!page?.page_data?.queries || page.page_data.queries.length === 0) && (
                      <div className="text-center p-6 border border-dashed rounded text-xs text-muted-foreground">
                        No queries defined. Click "Add Query" to bind Gateway data to this page.
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>

              {/* Data Execution GUI Tab */}
              <TabsContent value="data" className="flex-1 flex-col data-[state=active]:flex m-0 h-full border-none outline-none overflow-hidden">
                <div className="p-3 border-b text-xs font-semibold uppercase text-muted-foreground flex items-center justify-between shrink-0 bg-card h-[40px]">
                  <span className="flex items-center gap-2"><Database className="w-4 h-4 text-emerald-500" /> Test Data Context</span>
                  <Button size="sm" onClick={handleEvaluateQueries} disabled={isEvaluating} className="h-6 text-[10px] px-2 py-0 border-emerald-500 text-emerald-600 hover:bg-emerald-50" variant="outline" data-testid="builder-run-queries" data-state={isEvaluating ? 'evaluating' : 'idle'}>
                    {isEvaluating ? "Executing..." : (<span><Play className="w-3 h-3 inline mr-1 text-emerald-500" /> Run Queries</span>)}
                  </Button>
                </div>
                <div className="flex-1 overflow-y-auto w-full custom-scrollbar p-0 bg-muted/5 flex flex-col">
                  <div className="p-4 border-b bg-card shadow-sm space-y-2">
                    <Label className="text-[10px] uppercase text-muted-foreground tracking-wider font-semibold">Test URL Parameters (JSON)</Label>
                    <Input 
                      value={mockParams} 
                      onChange={e => setMockParams(e.target.value)} 
                      placeholder='{"id": "123", "slug": "home"}'
                      className="font-mono text-xs h-8" 
                    />
                    <p className="text-[10px] text-muted-foreground">These simulate URL variables to bind into <code>{"{{url.param}}"}</code> query tokens.</p>
                  </div>
                  <div className="p-4 flex-1">
                    <h4 className="font-bold text-[10px] uppercase text-muted-foreground mb-2 flex items-center gap-2">
                       <Braces className="w-3 h-3 text-emerald-500" /> Live Render Payload
                    </h4>
                    <p className="text-[10px] text-muted-foreground mb-2">Click any node path to copy its target reference into your clipboard for the JSX template.</p>
                    <div className="bg-card/50 p-3 rounded border shadow-inner overflow-x-auto min-h-[100px] font-mono">
                      <PayloadExplorerNode data={page.page_data.mock_payload} />
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Configuration GUI Tab */}
              <TabsContent value="config" className="flex-1 flex-col data-[state=active]:flex m-0 h-full border-none outline-none overflow-hidden bg-muted/10">
                <div className="flex w-full h-full overflow-hidden">
                  {/* Left Sidebar Sub-Nav */}
                  <div className={`${configNavCollapsed ? "w-[50px]" : "w-48"} border-r bg-card flex flex-col transition-all duration-300 shrink-0`}>
                    <div className="p-2 border-b flex items-center justify-between">
                      {!configNavCollapsed && <span className="text-xs font-semibold px-2 uppercase text-muted-foreground">Settings</span>}
                      <Button variant="ghost" size="icon" className="h-7 w-7 ml-auto" onClick={() => setConfigNavCollapsed(!configNavCollapsed)} title={configNavCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}>
                        {configNavCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                      </Button>
                    </div>
                    <div className="flex-1 p-2 space-y-1">
                      <Button variant={configSubTab === 'general' ? 'secondary' : 'ghost'} className={`w-full ${configNavCollapsed ? 'justify-center px-0' : 'justify-start'} text-xs h-8 gap-2`} onClick={() => setConfigSubTab('general')} title="General Config">
                        <Settings2 className="w-4 h-4" />
                        {!configNavCollapsed && "General Config"}
                      </Button>
                      <Button variant={configSubTab === 'seo' ? 'secondary' : 'ghost'} className={`w-full ${configNavCollapsed ? 'justify-center px-0' : 'justify-start'} text-xs h-8 gap-2`} onClick={() => setConfigSubTab('seo')} title="SEO Engine">
                        <Search className="w-4 h-4" />
                        {!configNavCollapsed && "SEO Engine"}
                      </Button>
                      <Button variant={configSubTab === 'ai' ? 'secondary' : 'ghost'} className={`w-full ${configNavCollapsed ? 'justify-center px-0' : 'justify-start'} text-xs h-8 gap-2`} onClick={() => setConfigSubTab('ai')} title="AI Agent">
                        <Monitor className="w-4 h-4 text-indigo-500" />
                        {!configNavCollapsed && "AI Agent"}
                      </Button>
                      <Button variant={configSubTab === 'experiments' ? 'secondary' : 'ghost'} className={`w-full ${configNavCollapsed ? 'justify-center px-0' : 'justify-start'} text-xs h-8 gap-2`} onClick={() => setConfigSubTab('experiments')} title="Experiments">
                        <Beaker className="w-4 h-4 text-blue-500" />
                        {!configNavCollapsed && "Experiments"}
                      </Button>
                      <Button variant={configSubTab === 'audit' ? 'secondary' : 'ghost'} className={`w-full ${configNavCollapsed ? 'justify-center px-0' : 'justify-start'} text-xs h-8 gap-2`} onClick={() => setConfigSubTab('audit')} title="Audit Ledger">
                        <Database className="w-4 h-4 text-emerald-500" />
                        {!configNavCollapsed && "Audit Ledger"}
                      </Button>
                      <Button variant={configSubTab === 'tests' ? 'secondary' : 'ghost'} className={`w-full ${configNavCollapsed ? 'justify-center px-0' : 'justify-start'} text-xs h-8 gap-2`} onClick={() => setConfigSubTab('tests')} title="Test Specs">
                        <ListTodo className="w-4 h-4 text-orange-500" />
                        {!configNavCollapsed && "Test Specs"}
                      </Button>
                    </div>
                  </div>
                  
                  {/* Right Content Area */}
                  <div className="flex-1 overflow-y-auto p-6">
                    {configSubTab === 'general' && (
                      <div className="space-y-5 max-w-2xl">
                        <h3 className="text-sm font-semibold tracking-tight border-b pb-2">Page Configuration</h3>
                        <div>
                          <Label className="text-xs uppercase text-muted-foreground tracking-wider font-semibold flex mb-1.5">Page Title</Label>
                          <Input 
                            defaultValue={dbPage?.title || ""} 
                            onBlur={e => updatePage.mutate({ id: dbPage.id, data: { title: e.target.value } })}
                            className="h-8 text-xs bg-card" 
                          />
                          <p className="text-[10px] text-muted-foreground mt-1">Global SEO title wrapper representing this page blueprint.</p>
                        </div>
                        <div>
                          <Label className="text-xs uppercase text-muted-foreground tracking-wider font-semibold flex mb-1.5">URL Pathname</Label>
                          <Input 
                            defaultValue={dbPage?.slug || ""} 
                            onBlur={e => updatePage.mutate({ id: dbPage.id, data: { slug: e.target.value } })}
                            className="h-8 font-mono text-xs bg-card" 
                          />
                          <p className="text-[10px] text-muted-foreground mt-1">The routing slug mapping internally generated by the frontend orchestrator.</p>
                        </div>
                        <div>
                          <Label className="text-xs uppercase text-muted-foreground tracking-wider font-semibold flex mb-1.5">Visibility Status</Label>
                          <Select 
                            value={dbPage?.published ? "published" : "draft"}
                            onValueChange={(val) => {
                              updatePage.mutate({ id: dbPage.id, data: { published: val === 'published' } });
                              toast.success("Visibility updated");
                            }}
                          >
                            <SelectTrigger className="h-8 text-xs bg-card"><SelectValue /></SelectTrigger>
                            <SelectContent><SelectItem value="draft">Draft Mode</SelectItem><SelectItem value="published">Published Live</SelectItem></SelectContent>
                          </Select>
                        </div>
                        
                        <div className="pt-4 mt-6 border-t pb-2">
                           <h3 className="text-sm font-semibold tracking-tight pb-2">Simulator Routing Parameters</h3>
                           <div className="space-y-4 pt-2">
                             <div>
                               <Label className="text-[10px] uppercase text-muted-foreground font-semibold flex mb-1">Simulated URL & hook params (JSON)</Label>
                               <div className="flex gap-2">
                                 <Input 
                                   className="h-8 font-mono text-xs bg-card flex-1" 
                                   defaultValue={simulatedRoute.path}
                                   onBlur={(e) => updateSimulatedRoute({ path: e.target.value })}
                                 />
                                 <Input 
                                   className="h-8 font-mono text-xs bg-card w-1/3" 
                                   placeholder='{"id":"123"}'
                                   defaultValue={JSON.stringify(simulatedRoute.params)}
                                   onBlur={(e) => {
                                      try {
                                        updateSimulatedRoute({ params: JSON.parse(e.target.value) });
                                      } catch(err) { toast.error("Invalid JSON for simulated hook params"); }
                                   }}
                                 />
                               </div>
                               <p className="text-[10px] text-muted-foreground mt-1">Triggers re-render for simulated `useLocation` and `useParams` within the sandbox.</p>
                             </div>
                           </div>
                        </div>

                        <div className="pt-8 mt-8 border-t">
                          <Button disabled variant="outline" className="text-xs text-red-600 border-red-200 bg-red-50 hover:bg-red-100">
                            <Trash2 className="w-3 h-3 mr-2" /> Delete Page
                          </Button>
                        </div>
                      </div>
                    )}
                    
                    {configSubTab === 'seo' && (
                      <div className="space-y-5 max-w-2xl">
                        <h3 className="text-sm font-semibold tracking-tight border-b pb-2">SEO Metadata Engine</h3>
                        <div>
                          <Label className="text-xs uppercase text-muted-foreground tracking-wider font-semibold flex mb-1.5">Meta Title</Label>
                          <Input value={seoForm.metaTitle} onChange={e => setSeoForm({...seoForm, metaTitle: e.target.value})} placeholder="e.g. Acme Corp | Home" className="h-8 text-xs bg-card" />
                        </div>
                        <div>
                          <Label className="text-xs uppercase text-muted-foreground tracking-wider font-semibold flex mb-1.5">Meta Description</Label>
                          <textarea value={seoForm.metaDesc} onChange={e => setSeoForm({...seoForm, metaDesc: e.target.value})} placeholder="Standard Google SERP description..." className="flex min-h-[60px] w-full rounded-md border border-input bg-card px-3 py-2 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" />
                        </div>
                        <div>
                          <Label className="text-xs uppercase text-muted-foreground tracking-wider font-semibold flex mb-1.5">OpenGraph Image URL</Label>
                          <Input value={seoForm.metaImage} onChange={e => setSeoForm({...seoForm, metaImage: e.target.value})} placeholder="https://cdn.acme.com/og-banner.png" className="h-8 text-xs bg-card" />
                        </div>
                        <div>
                          <Label className="text-xs uppercase text-muted-foreground tracking-wider font-semibold flex mb-1.5">Canonical URL</Label>
                          <Input value={seoForm.canonicalUrl} onChange={e => setSeoForm({...seoForm, canonicalUrl: e.target.value})} placeholder="https://www.acme.com/home" className="h-8 text-xs bg-card" />
                        </div>
                      </div>
                    )}
                    
                    {configSubTab === 'ai' && (
                      <div className="space-y-5 max-w-2xl">
                        <h3 className="text-sm font-semibold tracking-tight border-b pb-2 flex items-center gap-2">
                          <Monitor className="w-4 h-4 text-indigo-500" /> AI Agent Orchestration
                        </h3>
                        <div className="space-y-3 pt-1">
                          <div>
                            <Label className="text-xs uppercase text-muted-foreground tracking-wider font-semibold flex mb-1.5">Assigned Agent Override</Label>
                            <Select 
                              value={page.page_agent_meta?.agentOverrideId || "default"} 
                              onValueChange={val => updateAgentMeta({ agentOverrideId: val === "default" ? null : val })}
                            >
                              <SelectTrigger className="h-8 text-xs bg-card">
                                <SelectValue placeholder="Platform Default Router" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="default">System Default Router</SelectItem>
                                {agents?.map((agent: any) => (
                                  <SelectItem key={agent.id} value={agent.id}>{agent.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <p className="text-[10px] text-muted-foreground mt-1">Force this page to be handled by a specific registered AI Agent.</p>
                          </div>
                          
                          {/* ─── Allowed Delegation Agents ─── */}
                          <div>
                            <Label className="text-xs uppercase text-muted-foreground tracking-wider font-semibold flex mb-1.5">
                              Allowed Delegation Agents
                            </Label>
                            <div className="space-y-1.5 border rounded-md p-3 bg-card max-h-[200px] overflow-y-auto">
                              {agents?.map((agent: any) => {
                                const currentList = page.page_agent_meta?.allowedDelegationAgents || [];
                                const isAllMode = currentList.length === 0; // empty = all
                                const isChecked = isAllMode || currentList.includes(agent.id);
                                return (
                                  <label key={agent.id} className="flex items-center gap-2 text-xs cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={(e) => {
                                        if (isAllMode) {
                                          const allIds = agents.map((a: any) => a.id).filter((id: string) => id !== agent.id);
                                          updateAgentMeta({ allowedDelegationAgents: allIds });
                                        } else {
                                          const updated = e.target.checked
                                            ? [...currentList, agent.id]
                                            : currentList.filter((id: string) => id !== agent.id);
                                          updateAgentMeta({
                                            allowedDelegationAgents: updated.length === agents.length ? [] : updated
                                          });
                                        }
                                      }}
                                      className="rounded"
                                    />
                                    <span className={isChecked ? 'text-foreground' : 'text-muted-foreground'}>{agent.name}</span>
                                  </label>
                                );
                              })}
                            </div>
                            <p className="text-[10px] text-muted-foreground mt-1">
                              Which agents the orchestrator can delegate to from this page. Empty = all agents (default).
                            </p>
                          </div>

                          <div>
                            <Label className="text-xs uppercase text-muted-foreground tracking-wider font-semibold flex mb-1.5">Custom System Instructions</Label>
                            <textarea 
                              value={page.page_agent_meta?.systemInstructions || ""} 
                              onChange={e => updateAgentMeta({ systemInstructions: e.target.value })} 
                              placeholder="Inject custom system instructions to override or append to the base agent prompt..." 
                              className="flex min-h-[80px] w-full rounded-md border border-input bg-card px-3 py-2 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-mono" 
                            />
                          </div>

                          {/* ─── Page Runtime Actions Section ─── */}
                          <div className="pt-4 mt-2 border-t border-border/50">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                              <Zap className="w-3.5 h-3.5 text-emerald-500" />
                              Page Runtime Actions
                              <Badge variant="secondary" className="text-[10px] ml-auto">
                                {Object.values(page.page_agent_meta?.runtimeActions || {}).filter(c => c.enabled).length} Active
                              </Badge>
                            </h3>
                            <p className="text-[11px] text-muted-foreground mb-4">
                              Enable CRUD functions that page code can call at runtime. These are injected as callable functions into the page scope.
                            </p>
                            
                            {BUILDER_RUNTIME_ACTIONS.map(action => {
                              const runtimeConfig = page.page_agent_meta?.runtimeActions?.[action.id];
                              const isEnabled = !!runtimeConfig?.enabled;
                              
                              const handleRuntimeToggle = (enabled: boolean) => {
                                const currentActions = page.page_agent_meta?.runtimeActions || {};
                                updateAgentMeta({
                                  runtimeActions: {
                                    ...currentActions,
                                    [action.id]: { ...currentActions[action.id], enabled }
                                  }
                                });
                              };
                              
                              const handleRuntimeConfig = (field: 'defaultModel' | 'prefillData', value: any) => {
                                const currentActions = page.page_agent_meta?.runtimeActions || {};
                                updateAgentMeta({
                                  runtimeActions: {
                                    ...currentActions,
                                    [action.id]: { ...currentActions[action.id], enabled: true, [field]: value }
                                  }
                                });
                              };
                              
                              // Determine which function name this injects
                              const fnNames: Record<string, string> = {
                                trigger_workflow: 'triggerWorkflow(workflowId, payload)',
                                create_record: 'createRecord(model, data)',
                                update_record: 'updateRecord(model, id, data)',
                                delete_record: 'deleteRecord(model, id)',
                                fetch_data: 'fetchData(model, query)',
                                show_toast: 'showToast(message, type)',
                                navigate: 'navigateTo(path)',
                              };
                              
                              const needsModel = ['create_record', 'update_record', 'delete_record', 'fetch_data'].includes(action.id);
                              
                              return (
                                <div key={action.id} className={`border rounded-md overflow-hidden transition-all mb-3 ${isEnabled ? 'bg-card shadow-sm border-emerald-500/30' : 'bg-muted/10 border-border/50'}`}>
                                  <div className="p-3 flex items-start gap-3">
                                    <Switch 
                                      checked={isEnabled} 
                                      onCheckedChange={handleRuntimeToggle}
                                      className="mt-0.5"
                                    />
                                    <div className="flex-1 space-y-1">
                                      <div className="flex items-center gap-2">
                                        <h4 className={`text-xs font-bold ${isEnabled ? 'text-foreground' : 'text-muted-foreground'}`}>{action.label}</h4>
                                        <Badge variant="secondary" className="text-[9px] py-0 h-4 bg-emerald-500/10 text-emerald-600 border-emerald-200">Runtime</Badge>
                                      </div>
                                      <p className="text-[11px] text-muted-foreground leading-snug">{action.description}</p>
                                      {isEnabled && (
                                        <code className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded">{fnNames[action.id] || action.id}</code>
                                      )}
                                    </div>
                                  </div>
                                  
                                  {isEnabled && needsModel && (
                                    <div className="border-t bg-muted/20 p-3 space-y-3">
                                      <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-1.5">
                                          <Label className="text-[10px] text-muted-foreground">Default Model</Label>
                                          <Select value={runtimeConfig?.defaultModel || ''} onValueChange={val => handleRuntimeConfig('defaultModel', val)}>
                                            <SelectTrigger className="h-7 text-xs"><SelectValue placeholder="Select model..." /></SelectTrigger>
                                            <SelectContent>
                                              <SelectItem value="user">User</SelectItem>
                                              <SelectItem value="company">Company</SelectItem>
                                              <SelectItem value="contact">Contact</SelectItem>
                                              <SelectItem value="deal">Deal</SelectItem>
                                              <SelectItem value="ticket">Ticket</SelectItem>
                                              <SelectItem value="activity">Activity</SelectItem>
                                              <SelectItem value="project">Project</SelectItem>
                                            </SelectContent>
                                          </Select>
                                        </div>
                                        <div className="space-y-1.5">
                                          <Label className="text-[10px] text-muted-foreground">Pre-fill Data (JSON)</Label>
                                          <Input 
                                            className="h-7 text-xs font-mono bg-card" 
                                            placeholder='{"status": "new"}'
                                            value={runtimeConfig?.prefillData ? JSON.stringify(runtimeConfig.prefillData) : ''}
                                            onChange={e => {
                                              try {
                                                handleRuntimeConfig('prefillData', JSON.parse(e.target.value));
                                              } catch {}
                                            }}
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {configSubTab === 'experiments' && (
                      <div className="space-y-5 max-w-2xl">
                        <h3 className="text-sm font-semibold tracking-tight border-b pb-2 flex justify-between items-center">
                          <span>Optimization Experiments</span>
                          <Badge variant="secondary" className="text-[10px]">A/B Target</Badge>
                        </h3>
                        <div className="space-y-3 pt-1">
                          {pageExperiments.map((exp: any) => (
                            <div key={exp.id} className="p-3 border rounded-md bg-card shadow-sm border-blue-500/20 relative overflow-hidden">
                              <div className="absolute top-0 left-0 w-1 h-full bg-blue-500/50"></div>
                              <div className="flex justify-between items-center mb-1">
                                <h4 className="text-xs font-bold pl-2">{exp.name}</h4>
                                <Badge variant={exp.status === 'ACTIVE' ? 'default' : 'secondary'} className="text-[9px] h-4 py-0">{exp.status}</Badge>
                              </div>
                              <p className="text-[10px] text-muted-foreground pl-2">Edge Traffic Split: {exp.trafficAllocation}%</p>
                            </div>
                          ))}
                          {pageExperiments.length === 0 && (
                            <p className="text-[11px] text-muted-foreground italic bg-muted/30 p-3 rounded text-center border border-dashed">No active edge experiments.</p>
                          )}
                          <Button variant="outline" className="w-full text-xs h-8 gap-2 border-dashed hover:border-solid hover:bg-muted/50">
                            <Plus className="w-3 h-3" /> Create Math Split
                          </Button>
                        </div>
                      </div>
                    )}
                    
                    {configSubTab === 'audit' && (
                      <div className="space-y-5 max-w-2xl">
                        <h3 className="text-sm font-semibold tracking-tight border-b pb-2 flex items-center gap-2">
                          <Database className="w-4 h-4 text-muted-foreground" /> Audit Ledger & Recovery
                        </h3>
                        <div className="space-y-3 pt-1">
                          {pageRevisions.length > 0 ? pageRevisions.map((rev: any) => {
                             const stamp = rev.version > 1000000 
                                ? new Date(rev.version * 1000).toLocaleString() 
                                : `V-${rev.version}`;
                             return (
                               <div key={rev.id} className="p-3 border rounded-md bg-card shadow-sm flex flex-col gap-2">
                                  <div className="flex flex-col gap-1 justify-between items-start mb-1">
                                    <div>
                                       <span className="text-[10px] uppercase font-bold text-muted-foreground mr-1">Version</span>
                                       <Badge variant="outline" className="text-[10px] font-mono px-1 py-0">{stamp}</Badge>
                                    </div>
                                    <span className="text-[10px] text-muted-foreground">Author: {rev.authorId}</span>
                                  </div>
                                  <Button variant="secondary" size="sm" onClick={() => handleRestoreRevision(rev)} className="w-full text-[10px] h-7 gap-2">
                                    <ArrowLeft className="w-3 h-3" /> Retrieve Active Snapshot
                                  </Button>
                               </div>
                             );
                          }) : (
                            <p className="text-[11px] text-muted-foreground italic bg-muted/30 p-3 rounded text-center border border-dashed">No historical revisions active.</p>
                          )}
                        </div>
                      </div>
                    )}
                    
                    {configSubTab === 'tests' && (
                      <div className="space-y-5 max-w-2xl">
                        <h3 className="text-sm font-semibold tracking-tight border-b pb-2 flex items-center gap-2">
                          <ListTodo className="w-4 h-4 text-muted-foreground" /> Test Specifications
                        </h3>
                        <div>
                           <p className="text-[10px] text-muted-foreground mb-4">Define acceptance criteria for this component. AI Agents will automatically run validation against these assertions during code generation.</p>
                           <div className="flex flex-col gap-2">
                             {page.page_config?.testSpecs?.criteria?.map((crit, idx) => (
                               <div key={idx} className="flex items-center gap-2">
                                 <Input 
                                   className="h-8 text-xs flex-1" 
                                   value={crit} 
                                   onChange={e => {
                                      const newSpecs = [...(page.page_config?.testSpecs?.criteria || [])];
                                      newSpecs[idx] = e.target.value;
                                      updateTestSpecs({ criteria: newSpecs });
                                   }}
                                 />
                                 <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-500 hover:bg-red-500/10" onClick={() => {
                                      const newSpecs = [...(page.page_config?.testSpecs?.criteria || [])];
                                      newSpecs.splice(idx, 1);
                                      updateTestSpecs({ criteria: newSpecs });
                                 }}>
                                   <Trash2 className="w-4 h-4" />
                                 </Button>
                               </div>
                             ))}
                             <Button 
                               variant="outline" size="sm" className="w-full text-xs h-8 border-dashed mt-2"
                               onClick={() => updateTestSpecs({ criteria: [...(page.page_config?.testSpecs?.criteria || []), ""] })}
                             >
                               <Plus className="w-3 h-3 mr-1" /> Add Acceptance Criteria
                             </Button>
                           </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>

              {/* Styles Tab */}
              <TabsContent value="styles" className="flex-1 flex-col data-[state=active]:flex m-0 h-full border-none outline-none overflow-hidden bg-muted/5">
                 <div className="p-3 border-b text-xs font-semibold uppercase text-muted-foreground flex items-center gap-2 shrink-0 bg-card">
                   <Paintbrush className="w-4 h-4 text-pink-500" /> Page Styling
                 </div>
                 
                 <ScrollArea className="flex-1 p-4">
                   <div className="space-y-6">
                     <div>
                       <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 border-b pb-1">Visual Settings</h3>
                       <div className="space-y-3">
                         <div className="grid grid-cols-2 gap-3">
                           <div className="space-y-1">
                             <Label className="text-[10px] uppercase">Background Color</Label>
                             <div className="flex gap-2">
                               <Input type="color" className="w-8 h-8 p-0 border-0" value={page.page_config?.visualStyles?.backgroundColor || '#ffffff'} onChange={e => updateVisualStyles({ backgroundColor: e.target.value })} />
                               <Input className="flex-1 h-8 text-xs font-mono" value={page.page_config?.visualStyles?.backgroundColor || '#ffffff'} onChange={e => updateVisualStyles({ backgroundColor: e.target.value })} />
                             </div>
                           </div>
                           <div className="space-y-1">
                             <Label className="text-[10px] uppercase">Border Radius</Label>
                             <Input className="h-8 text-xs" type="text" value={page.page_config?.visualStyles?.borderRadius || '0px'} onChange={e => updateVisualStyles({ borderRadius: e.target.value })} />
                           </div>
                         </div>
                         <div className="space-y-1">
                            <Label className="text-[10px] uppercase">Container Padding</Label>
                            <Input className="h-8 text-xs" value={page.page_config?.visualStyles?.padding || '0px'} onChange={e => updateVisualStyles({ padding: e.target.value })} />
                         </div>
                       </div>
                     </div>

                     <div className="h-[300px] flex flex-col border rounded-md overflow-hidden shadow-sm">
                       <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground p-2 bg-muted/40 border-b">Custom Global CSS</h3>
                       <div className="flex-1 relative bg-[#1e1e1e]">
                          <Editor
                            height="100%"
                            defaultLanguage="css"
                            theme="vs-dark"
                            value={page.page_config?.customCss || ''}
                            onChange={(val) => updateCustomCss(val || "")}
                            options={{ minimap: { enabled: false }, fontSize: 12, padding: { top: 10 } }}
                          />
                       </div>
                     </div>
                   </div>
                 </ScrollArea>
              </TabsContent>
            </Tabs>
            )}
          </div>

          {/* RIGHT PANEL: Live Render Preview & Code Editor Tabs */}
          <div className={`${rightCollapsed ? 'w-12 bg-[#1e1e1e] items-center pt-2' : leftCollapsed ? 'flex-1' : 'w-1/2'} flex flex-col bg-[#1e1e1e] overflow-hidden relative shadow-2xl z-30 transition-all duration-300 border-l border-[#333]`}>
            {rightCollapsed ? (
              <Button variant="ghost" size="icon" onClick={() => setRightCollapsed(false)} className="text-zinc-400 hover:text-white hover:bg-zinc-800" title="Expand Right Panel">
                <ChevronLeft className="w-5 h-5" />
              </Button>
            ) : (
            <Tabs value={rightTab} onValueChange={setRightTab} className="flex-1 flex flex-col h-full w-full relative">
              
              {/* Toolbar layered on top */}
              <div className="absolute top-4 left-4 z-40 bg-zinc-900/80 backdrop-blur-md rounded shadow-xl border border-white/10 p-1 flex items-center pr-2">
                <TabsList className="h-8 bg-transparent border-none p-0">
                  <TabsTrigger value="preview" className="text-[10px] px-3 font-semibold uppercase tracking-wider data-[state=active]:bg-white/10 data-[state=active]:text-white text-zinc-400"><Monitor className="w-3 h-3 mr-2 text-indigo-400" />Live Engine</TabsTrigger>
                  <TabsTrigger value="transform" className="text-[10px] px-3 font-semibold uppercase tracking-wider data-[state=active]:bg-white/10 data-[state=active]:text-white text-zinc-400"><Database className="w-3 h-3 mr-2 text-amber-500" />Data Transform</TabsTrigger>
                  <TabsTrigger value="return" className="text-[10px] px-3 font-semibold uppercase tracking-wider data-[state=active]:bg-white/10 data-[state=active]:text-white text-zinc-400"><Code2 className="w-3 h-3 mr-2 text-cyan-400" />Return JSX</TabsTrigger>
                </TabsList>
                <div className="h-4 w-px bg-white/10 mx-2" />
                <Button variant="ghost" size="icon" className="h-6 w-6 text-zinc-400 hover:text-white" onClick={() => setRightCollapsed(true)} title="Collapse Right Panel">
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>

              {/* Viewport Toolbar - ONLY SHOW ON PREVIEW TAB */}
              {rightTab === "preview" && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 flex items-center bg-background/80 backdrop-blur-md rounded-full shadow-sm border p-1 border-border/50 transition-all">
                  <Button variant={viewport === "desktop" ? "secondary" : "ghost"} size="icon" className="w-8 h-8 rounded-full" onClick={() => setViewport("desktop")}>
                    <Monitor className="w-4 h-4" />
                  </Button>
                  <Button variant={viewport === "tablet" ? "secondary" : "ghost"} size="icon" className="w-8 h-8 rounded-full" onClick={() => setViewport("tablet")}>
                    <Tablet className="w-4 h-4" />
                  </Button>
                  <Button variant={viewport === "mobile" ? "secondary" : "ghost"} size="icon" className="w-8 h-8 rounded-full" onClick={() => setViewport("mobile")}>
                    <Smartphone className="w-4 h-4" />
                  </Button>
                </div>
              )}

              {/* PREVIEW CONTENT */}
              <TabsContent value="preview" className="flex-1 m-0 h-full border-none data-[state=active]:flex flex-col relative pt-16 p-4 md:p-8 overflow-auto">
                <div 
                  className={`mx-auto min-h-[600px] border shadow-md rounded-xl overflow-hidden bg-background transition-all duration-300 ease-in-out flex flex-col ${viewport === "mobile" ? "max-w-[375px]" : viewport === "tablet" ? "max-w-[768px]" : "w-full h-full"}`}
                >
                  {/* Live Render Execution Sandbox */}
                  <div className="flex-1 w-full h-full relative">
                    <ErrorBoundary fallback={<div className="p-8 text-red-500 font-mono text-sm bg-red-950/20 h-full border border-red-500/50 flex flex-col justify-center items-center rounded-xl"><Activity className="w-8 h-8 mb-4 opacity-50" /><div>Fatal Render Error in Sandbox.</div><div className="opacity-70 mt-2 text-xs">Please check the code for undefined references or infinite loops.</div></div>}>
                      <LiveProvider 
                        code={getCompiledSource(page) + `\nrender(<div style={page_config?.visualStyles || {}}><style>{page_config?.customCss || ""}</style><AdvancedPage data={mock_payload} /></div>)`} 
                        scope={liveScope}
                        noInline={true}
                      >
                        <div className="w-full h-full bg-white relative z-0">
                          <LivePreview className="w-full h-full p-4!" />
                        </div>
                        <div className="absolute bottom-4 left-4 right-4 z-10 pointer-events-none">
                          <LiveError className="bg-red-900/90 text-red-200 p-4 rounded-md text-xs font-mono shadow-xl pointer-events-auto max-h-[200px] overflow-auto border border-red-500/30" />
                        </div>
                      </LiveProvider>
                    </ErrorBoundary>
                    
                    <SandboxDebuggerToggle showConsole={showConsole} setShowConsole={setShowConsole} />

                    {/* Console Drawer */}
                    <SandboxDebuggerDrawer showConsole={showConsole} setShowConsole={setShowConsole} consoleTab={consoleTab} setConsoleTab={setConsoleTab} />
                  </div>
                </div>
              </TabsContent>

              {/* TRANSFORM TAB */}
              <TabsContent value="transform" className="flex-1 m-0 h-full border-none data-[state=active]:flex flex-col relative pt-14 bg-[#1e1e1e]">
                <div className="flex-1 flex flex-col overflow-hidden">
                  <div className="flex-1 relative flex flex-col">
                    <div className="bg-[#1e1e1e] text-[#cccccc] text-[10px] px-4 py-1.5 flex items-center justify-between border-b border-[#333] shrink-0 font-mono">
                      <span className="flex items-center gap-2 text-amber-500"><Code2 className="w-3 h-3" /> DATA TRANSFORMATION</span>
                      <span className="text-zinc-500">Variables, logic, hooks</span>
                    </div>
                    <div className="flex-1 overflow-hidden relative">
                      <Editor
                        height="100%"
                        defaultLanguage="javascript"
                        theme="vs-dark"
                        value={page.page_code.transformSource}
                        onChange={(val) => updateTransformSource(val || "")}
                        options={{
                          minimap: { enabled: false },
                          fontSize: 13,
                          wordWrap: "on",
                          scrollBeyondLastLine: false,
                          padding: { top: 16 },
                          lineNumbers: "on"
                        }}
                      />
                    </div>
                  </div>
                </div>
              </TabsContent>
              
              {/* RETURN JSX TAB */}
              <TabsContent value="return" className="flex-1 m-0 h-full border-none data-[state=active]:flex flex-col relative pt-14 bg-[#1e1e1e]">
                <div className="flex-1 flex flex-col overflow-hidden">
                  <div className="flex-1 relative flex flex-col">
                    <div className="bg-[#1e1e1e] text-[#cccccc] text-[10px] px-4 py-1.5 flex items-center justify-between border-b border-[#333] shrink-0 font-mono">
                      <span className="flex items-center gap-2 text-cyan-400"><Code2 className="w-3 h-3" /> RETURN JSX</span>
                      <span className="text-zinc-500">Component markup</span>
                    </div>
                    <div className="flex-1 overflow-hidden relative">
                      <Editor
                        height="100%"
                        defaultLanguage="javascript"
                        theme="vs-dark"
                        value={page.page_code.returnSource}
                        onChange={(val) => updateReturnSource(val || "")}
                        options={{
                          minimap: { enabled: false },
                          fontSize: 14,
                          wordWrap: "on",
                          scrollBeyondLastLine: false,
                          padding: { top: 16 },
                          lineNumbers: "on"
                        }}
                      />
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
            )}
          </div>
      </div>
    </div>
  );
}
