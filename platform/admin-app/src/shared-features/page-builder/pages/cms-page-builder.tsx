import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  Button, 
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  ScrollArea,
  Badge,
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle
} from "@appsimple/ui";
import { Save, Eye, ArrowLeft, Trash2, Settings2, Plus, LayoutTemplate, Database, Layers, Code, Settings, Braces, Monitor, Smartphone, Tablet, GripVertical } from "lucide-react";
import { toast } from "sonner";
import { DndContext, closestCenter, TouchSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useModelData, useUpdateRecord, useCreateRecord } from "../api/data";
import { useAuth } from '../../core/providers/auth-provider';
import { CmsBlockRegistry } from "../registry/block-registry";
import type { CmsBlockDefinition } from "../registry/block-registry";
import { interpolateProps } from '../utils/prop-interpolator';
import { InteractiveJsonTree } from "../components/interactive-json-tree";
import { GraphBlueprintEditor } from "../components/graph-blueprint-editor";
import { useRegisterChatContext } from '../../core/chat/chat-context';
import { useRealtime } from "../../core/realtime/use-realtime";

type ASTBlock = {
  id: string;
  type: string;
  props: Record<string, any>;
  children?: ASTBlock[];
  visibilityRoles?: string[];
};

const addNodeRecursively = (nodes: ASTBlock[], targetId: string, newBlock: ASTBlock): ASTBlock[] | null => {
  let found = false;
  
  const targetIndex = nodes.findIndex(n => n.id === targetId);
  if (targetIndex !== -1) {
    const targetNode = nodes[targetIndex];
    const isContainer = CmsBlockRegistry[targetNode.type]?.category === 'Layout' 
                     || ['FormContainer', 'DataRepeater', 'GridHeader', 'GridBody', 'SectionBlock'].includes(targetNode.type);
    
    if (isContainer) {
       const newNodes = [...nodes];
       newNodes[targetIndex] = { 
         ...targetNode, 
         children: [...(targetNode.children || []), newBlock] 
       };
       return newNodes;
    } else {
       const newNodes = [...nodes];
       newNodes.splice(targetIndex + 1, 0, newBlock);
       return newNodes;
    }
  }

  const newNodes = nodes.map(node => {
     if (found) return node;
     if (node.children) {
        const updatedChildren = addNodeRecursively(node.children, targetId, newBlock);
        if (updatedChildren) {
           found = true;
           return { ...node, children: updatedChildren };
        }
     }
     return node;
  });
  
  return found ? newNodes : null;
};

const removeNodeRecursively = (nodes: ASTBlock[], blockId: string): ASTBlock[] => {
  return nodes.filter(n => n.id !== blockId).map(n => {
    if (n.children) return { ...n, children: removeNodeRecursively(n.children, blockId) };
    return n;
  });
};

const updatePropRecursively = (nodes: ASTBlock[], blockId: string, propName: string, value: any): ASTBlock[] => {
  return nodes.map(n => {
    if (n.id === blockId) return { ...n, props: { ...n.props, [propName]: value } };
    if (n.children) return { ...n, children: updatePropRecursively(n.children, blockId, propName, value) };
    return n;
  });
};

const reorderNodeRecursively = (nodes: ASTBlock[], activeId: string, overId: string): { moved: boolean, result: ASTBlock[] } => {
  const oldIndex = nodes.findIndex(n => n.id === activeId);
  const newIndex = nodes.findIndex(n => n.id === overId);
  
  if (oldIndex !== -1 && newIndex !== -1) {
     return { moved: true, result: arrayMove(nodes, oldIndex, newIndex) };
  }

  let moved = false;
  const newNodes = nodes.map(n => {
    if (moved || !n.children) return n;
    const res = reorderNodeRecursively(n.children, activeId, overId);
    if (res.moved) {
       moved = true;
       return { ...n, children: res.result };
    }
    return n;
  });

  return { moved, result: newNodes };
};

// Phase 10.6: Nested Draggable Block Node HOC
function DraggableBlockNode({ block, depth, isSelected, onSelect, onRemove, previewDataContext, renderChildren }: any) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ 
    id: block.id
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    ...(isDragging ? { position: 'relative' as any, zIndex: 9999 } : {})
  };

  const Def = CmsBlockRegistry[block.type];
  if (!Def) return null;

  const BlockComponent = Def.component;
  const interpolatedProps = previewDataContext ? interpolateProps(block.props, previewDataContext) : block.props;

  return (
    <div 
      ref={setNodeRef}
      style={style}
      className={`relative group border-2 pointer-events-auto h-full w-full ${isSelected ? "border-primary shadow-sm" : "border-transparent hover:border-muted-foreground/30"} rounded-lg transition-all ${isDragging ? "opacity-50 z-50 shadow-xl" : ""}`}
      onClick={(e) => { e.stopPropagation(); onSelect(block.id); }}
    >
      {isSelected && (
        <div className="absolute top-0 right-0 -translate-y-full flex items-center gap-1 bg-primary text-primary-foreground rounded-t shadow-md p-1 z-30 opacity-100">
          <Badge variant="secondary" className="mr-2 text-[9px] h-4 py-0 pointer-events-none">{Def.name}</Badge>
          
          {depth === 0 && (
            <div {...attributes} {...listeners} className="p-1 hover:bg-white/20 rounded cursor-grab active:cursor-grabbing text-white">
              <GripVertical className="w-3 h-3" />
            </div>
          )}
          
          <div className="w-[1px] h-3 bg-white/20 mx-1"></div>
          <button onClick={(e) => { e.stopPropagation(); onRemove(block.id); }} className="p-1 text-red-200 hover:bg-red-500 rounded"><Trash2 className="w-3 h-3" /></button>
        </div>
      )}
      
      <div className={`p-4 ${isSelected ? "opacity-100" : "opacity-90 hover:opacity-100 transition-opacity"} ${depth > 0 ? "scale-[0.98]" : ""}`}>
         <div className={`pointer-events-none relative ${block.children ? "pointer-events-auto" : ""}`}>
            {block.children && block.children.length > 0 
               ? <BlockComponent {...interpolatedProps}>{renderChildren(block.children, depth + 1)}</BlockComponent>
               : <BlockComponent {...interpolatedProps} />
            }
         </div>
      </div>
    </div>
  );
}

export function CmsPageBuilder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const updatePage = useUpdateRecord("page");
  const createRevision = useCreateRecord("pageRevision");
  const { user } = useAuth();
  
  const { data: pages, isLoading } = useModelData("page");
  const { data: experiments } = useModelData("experiment");
  const { data: revisions } = useModelData("pageRevision");
  
  const page = pages?.find((p: any) => p.id === id);
  
  const pageExperiments = experiments?.filter((e: any) => e.pageId === page?.id) || [];
  const pageRevisions = (revisions || [])
     .filter((r: any) => r.pageId === page?.id)
     .sort((a: any, b: any) => b.version - a.version);

  const [blocks, setBlocks] = useState<ASTBlock[]>([]);
  const [viewConfigString, setViewConfigString] = useState<string>("");
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [mockParams, setMockParams] = useState('{"slug": "home"}');
  const [previewDataContext, setPreviewDataContext] = useState<any>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [activePropTarget, setActivePropTarget] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("components");
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [seoForm, setSeoForm] = useState({ metaTitle: "", metaDesc: "", metaImage: "", canonicalUrl: "" });
  useRealtime({
    AI_DRAFT_READY: (data) => {
      if (data.pageId === page?.id) {
        toast.info(`AI generated a draft: ${data.rationale || "Updates applied."}`);
        if (data.content?.blocks) {
          setBlocks(data.content.blocks);
          setIsDirty(true);
        }
      }
    }
  });

  useEffect(() => {
    if (!page || isDirty) return;
    if (page.content?.blocks) setBlocks(page.content.blocks);
    
    if (page.viewConfig) {
      if (typeof page.viewConfig === 'string') {
        setViewConfigString(page.viewConfig);
      } else {
        setViewConfigString(JSON.stringify(page.viewConfig, null, 2));
      }
    }
    
    setSeoForm({
      metaTitle: page.metaTitle || "",
      metaDesc: page.metaDesc || "",
      metaImage: page.metaImage || "",
      canonicalUrl: page.canonicalUrl || ""
    });
  }, [page, isDirty]);

  // ─── HANDLER_CATALOG: all actions the CMS builder supports ──────────────────
  const agentMeta = page?.content?.page_agent_meta;
  const HANDLER_CATALOG = useMemo(() => [
    { id: 'read_page_context', label: 'Read Page Context', description: 'Access all platform objects, UI state, and route data' },
    { id: 'navigate_to_page', label: 'Navigate to Page', description: 'Navigate the user to a different page or route' },
    { id: 'cms_add_block', label: 'Add Content Block', description: 'Inserts a new content block into the CMS page layout' },
    { id: 'cms_update_block', label: 'Update Block Content', description: 'Modifies the content or properties of an existing block' },
    { id: 'cms_reorder_blocks', label: 'Reorder Blocks', description: 'Changes the display order of content blocks' },
  ], []);

  const allowedActions = agentMeta?.allowedActions;
  const registeredActions = useMemo(() => {
    if (!allowedActions || allowedActions.length === 0) return HANDLER_CATALOG;
    return HANDLER_CATALOG.filter((a: { id: string }) => allowedActions.includes(a.id));
  }, [HANDLER_CATALOG, allowedActions]);

  // Register page builder context for the AI assistant
  useRegisterChatContext({
    platformObjects: page ? [
      { id: page.id, type: 'CmsPage', title: page.title, slug: page.slug, blockCount: blocks.length },
      // Full block AST so the AI understands page structure
      { id: `${page.id}_blocks`, type: 'BlockStructure', blocks: blocks },
      // Evaluated view data (when user has run query evaluation)
      ...(previewDataContext ? [{
        id: `${page.id}_viewData`,
        type: 'PageViewData',
        ...previewDataContext,
      }] : []),
    ] : [],
    uiState: {
      selectedBlockId, isDirty, activeTab, viewport, blockCount: blocks.length,
      viewConfig: (() => { try { return viewConfigString ? JSON.parse(viewConfigString) : null; } catch { return null; } })(),
      hasViewData: !!previewDataContext,
    },
    pageId: page?.id,
    actions: registeredActions,
    agentMeta: agentMeta ? {
      systemInstructions: agentMeta.systemInstructions,
      allowedActions: agentMeta.allowedActions,
      agentOverrideId: agentMeta.agentOverrideId,
    } : undefined,
    onAction: (actionId, payload) => {
      if (actionId === 'cms_add_block' && payload?.blockType) {
        const def = CmsBlockRegistry[payload.blockType];
        if (def) {
          const defaultProps: Record<string, any> = {};
          def.schema.forEach(field => {
            if (field.defaultValue !== undefined) defaultProps[field.name] = field.defaultValue;
          });
          const newBlock: ASTBlock = {
            id: crypto.randomUUID(),
            type: def.id,
            props: { ...defaultProps, ...(payload.props || {}) },
            ...(def.category === 'Layout' ? { children: [] } : {})
          };
          setBlocks(prev => [...prev, newBlock]);
          setSelectedBlockId(newBlock.id);
          setIsDirty(true);
          toast.success(`AI added block: ${def.id}`);
        }
      }
      if (actionId === 'cms_update_block' && payload?.blockId && payload?.updates) {
        setBlocks(prev => prev.map(b =>
          b.id === payload.blockId ? { ...b, props: { ...b.props, ...payload.updates } } : b
        ));
        setIsDirty(true);
        toast.success('AI updated block content');
      }
      if (actionId === 'cms_reorder_blocks' && payload?.blockIds) {
        const ordered = payload.blockIds.map((id: string) => blocks.find(b => b.id === id)).filter(Boolean) as ASTBlock[];
        if (ordered.length === blocks.length) {
          setBlocks(ordered);
          setIsDirty(true);
          toast.success('AI reordered blocks');
        }
      }
    }
  });

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground animate-pulse">Loading Builder...</div>;
  }

  if (!page) {
    return <div className="p-8 text-center text-destructive">Page not found.</div>;
  }

  const handleAddBlock = (def: CmsBlockDefinition) => {
    const defaultProps: Record<string, any> = {};
    def.schema.forEach(field => {
      if (field.defaultValue !== undefined) defaultProps[field.name] = field.defaultValue;
    });

    const newBlock: ASTBlock = {
      id: crypto.randomUUID(),
      type: def.id,
      props: defaultProps,
      ...(def.category === 'Layout' ? { children: [] } : {})
    };

    if (selectedBlockId) {
      const updated = addNodeRecursively(blocks, selectedBlockId, newBlock);
      if (updated) {
        setBlocks(updated);
        setSelectedBlockId(newBlock.id);
        setIsDirty(true);
        return;
      }
    }

    setBlocks([...blocks, newBlock]);
    setSelectedBlockId(newBlock.id);
    setIsDirty(true);
  };

  const handleInitGridLayout = () => {
    const headerId = crypto.randomUUID();
    const bodyId = crypto.randomUUID();
    setBlocks([
      { id: headerId, type: "GridHeader", props: { title: page.title || "Dashboard", subtitle: "Manage your metrics securely." }, children: [] },
      { id: bodyId, type: "GridBody", props: { columns: "2" }, children: [] }
    ]);
    setSelectedBlockId(headerId);
    setIsDirty(true);
  };

  const handleRemoveBlock = (blockId: string) => {
    setBlocks(removeNodeRecursively(blocks, blockId));
    if (selectedBlockId === blockId) setSelectedBlockId(null);
    setIsDirty(true);
  };

  const handlePropChange = (blockId: string, propName: string, value: any) => {
    setBlocks(updatePropRecursively(blocks, blockId, propName, value));
    setIsDirty(true);
  };

  const updateBlockRolesRecursively = (nodes: ASTBlock[], targetId: string, roles: string[]): ASTBlock[] => {
    return nodes.map(node => {
      if (node.id === targetId) return { ...node, visibilityRoles: roles };
      if (node.children) return { ...node, children: updateBlockRolesRecursively(node.children, targetId, roles) };
      return node;
    });
  };

  const handleRoleChange = (blockId: string, val: string) => {
    const roles = val.split(',').map(r => r.trim()).filter(Boolean);
    setBlocks(updateBlockRolesRecursively(blocks, blockId, roles));
    setIsDirty(true);
  };

  const handleRestoreRevision = (rev: any) => {
    try {
      let content = rev.content;
      if (typeof content === 'string') {
        content = JSON.parse(content);
      }
      if (content && content.blocks && Array.isArray(content.blocks)) {
        setBlocks(content.blocks);
        setIsDirty(true);
        toast.success(`Restored Historical Layout via Version Snapshot ${rev.version}. Validate changes and click Save to append.`, { duration: 6000 });
      } else {
        toast.error("Failed to parse historical matrix blob.");
      }
    } catch (e) {
      toast.error("Corrupted Revision AST bypass prevented.");
    }
  };

  const handleSave = async () => {
    let vc = null;
    if (viewConfigString.trim()) {
      try {
        vc = JSON.parse(viewConfigString);
      } catch (e) {
        return toast.error("Invalid ViewGraph JSON schema format.");
      }
    }

    try {
      const contentPayload = { layout: "default", blocks };
      
      // 1. Snapshot AST into Immutable Revision Ledger
      await createRevision.mutateAsync({
        pageId: page.id,
        authorId: user?.id || "system",
        content: contentPayload,
        version: Math.floor(Date.now() / 1000)
      });

      // 2. Patch the Live Record
      await updatePage.mutateAsync({
        id: page.id,
        data: {
          content: contentPayload,
          viewConfig: vc,
          metaTitle: seoForm.metaTitle,
          metaDesc: seoForm.metaDesc,
          metaImage: seoForm.metaImage,
          canonicalUrl: seoForm.canonicalUrl
        }
      });
      setIsDirty(false);
      toast.success("Page revision saved and layout updated successfully!");
    } catch (e: any) {
      toast.error(e.message || "Failed to save layout");
    }
  };

  const handleEvaluateView = async () => {
    let vc = null;
    let params = {};
    if (viewConfigString.trim()) {
      try { vc = JSON.parse(viewConfigString); } catch (e) { return toast.error("Invalid ViewGraph JSON schema"); }
    }
    if (mockParams.trim()) {
      try { params = JSON.parse(mockParams); } catch (e) { return toast.error("Invalid Mock Variables JSON"); }
    }

    setIsEvaluating(true);
    try {
      const token = localStorage.getItem("admin-token") || localStorage.getItem("auth_token") || "";
      const res = await fetch("/api/admin/cms/evaluate-view", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ viewConfig: vc, urlParams: params })
      });
      const json = await res.json();
      setPreviewDataContext(json);
      setActiveTab("context");
      toast.success("Query evaluated successfully. Canvas UI bounds updated.");
    } catch (err: any) {
      toast.error("Failed to execute view query against the Backend.");
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleNodeSelect = (path: string) => {
    const token = `{{${path}}}`;
    if (activePropTarget && selectedBlockId) {
      handlePropChange(selectedBlockId, activePropTarget, token);
      toast.success(`Injected ${token} into ${activePropTarget}`);
    } else {
      navigator.clipboard.writeText(token);
      toast.success(`Copied ${token} to clipboard (Click an input first to auto-bind)`);
    }
  };

  const openPreview = () => {
    window.open(`/preview/${page.id}`, "_blank");
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } })
  );

  const selectedBlock = blocks.find(b => b.id === selectedBlockId);
  const blockDef = selectedBlock ? CmsBlockRegistry[selectedBlock.type] : null;

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
       const res = reorderNodeRecursively(blocks, active.id as string, over.id as string);
       if (res.moved) {
          setBlocks(res.result);
          setIsDirty(true);
       }
    }
  };

  const renderRecursive = (nodes: ASTBlock[], depth: number, parentType?: string) => {
    const isGrid = parentType === 'GridBlock' || parentType === 'GridBody' || parentType === 'GridHeader' || parentType === 'SectionBlock';
    return (
      <SortableContext items={nodes.map(n => n.id)} strategy={verticalListSortingStrategy}>
        <div className={`w-full ${depth === 0 ? "flex flex-col h-full min-h-[600px]" : isGrid ? "contents" : "flex flex-col gap-2 relative z-10 p-2 mt-2 pointer-events-auto min-h-[50px] border border-dashed border-transparent hover:border-muted-foreground/30"}`}>
          {nodes.map(block => (
            <DraggableBlockNode 
              key={block.id}
              block={block}
              depth={depth}
              isSelected={selectedBlockId === block.id}
              onSelect={setSelectedBlockId}
              onRemove={handleRemoveBlock}
              previewDataContext={previewDataContext}
              renderChildren={(children: ASTBlock[], d: number) => renderRecursive(children, d, block.type)}
            />
          ))}
        </div>
      </SortableContext>
    );
  };

  return (
    <div className="h-full flex flex-col bg-background overflow-hidden relative">
      {/* BUILDER HEADER */}
      <header className="h-14 border-b flex items-center justify-between px-4 bg-card shrink-0">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/admin/site-structure/pages")}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="font-semibold text-sm">Editing Page: {page.title}</h1>
            <Badge variant="outline" className="text-[10px] font-mono">{page.slug}</Badge>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={openPreview} className="gap-2">
            <Eye className="w-4 h-4" />
            Preview Draft
          </Button>
          <Button size="sm" onClick={handleSave} disabled={!isDirty || updatePage.isPending} className="gap-2">
            <Save className="w-4 h-4" />
            {isDirty ? "Save Changes*" : "Saved"}
          </Button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <ResizablePanelGroup direction="horizontal" id="page-builder-layout-v3">
        {/* LEFT PANEL: Unified Tabs (Components, Data, Settings) */}
        <ResizablePanel 
          defaultSize="25" 
          minSize="20" 
          maxSize="40" 
          collapsible 
          className="border-r bg-card flex flex-col"
        >
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
            <div className="p-[5px] border-b bg-muted/40 shrink-0">
              <TabsList className="w-full grid grid-cols-4 h-9 bg-background/50 border shadow-sm">
                <TabsTrigger value="components" className="text-[10px] md:text-[11px] px-0"><Layers className="w-3 h-3 mr-1" /> Blocks</TabsTrigger>
                <TabsTrigger value="queries" className="text-[10px] md:text-[11px] px-0"><Database className="w-3 h-3 mr-1" /> Queries</TabsTrigger>
                <TabsTrigger value="context" className="text-[10px] md:text-[11px] px-0"><Braces className="w-3 h-3 mr-1" /> Context</TabsTrigger>
                <TabsTrigger value="settings" className="text-[10px] md:text-[11px] px-0"><Settings className="w-3 h-3 mr-1" /> Config</TabsTrigger>
              </TabsList>
            </div>
            
            <TabsContent value="components" className="flex-1 flex-col data-[state=active]:flex m-0 h-full border-none outline-none overflow-hidden">
              <div className="p-3 border-b text-xs font-semibold uppercase text-muted-foreground flex items-center gap-2 shrink-0 bg-muted/20">
                <Plus className="w-4 h-4" /> Component Library
              </div>
              <ScrollArea className="flex-1 p-3 bg-muted/10">
            <Accordion type="single" collapsible className="w-full space-y-2">
              {['Layout', 'Content', 'Structural', 'Interactive', 'Composites', 'Feedback'].map(category => {
                const categoryBlocks = Object.values(CmsBlockRegistry).filter(def => def.category === category);
                if (categoryBlocks.length === 0) return null;
                return (
                  <AccordionItem key={category} value={category} className="border bg-card rounded-md shadow-sm overflow-hidden">
                    <AccordionTrigger className="px-3 py-2 hover:bg-muted/50 text-xs font-semibold tracking-wide uppercase text-muted-foreground border-b-0 hover:no-underline">
                      {category}
                    </AccordionTrigger>
                    <AccordionContent className="p-2 space-y-2 bg-muted/10">
                      {categoryBlocks.map(def => (
                        <button
                          key={def.id}
                          onClick={() => handleAddBlock(def)}
                          className="w-full flex items-start gap-3 p-2 rounded border bg-background hover:border-primary hover:shadow-sm transition-all text-left group"
                        >
                          <div className="p-1.5 rounded bg-muted group-hover:bg-primary/10 group-hover:text-primary transition-colors shrink-0">
                            <def.icon className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-xs font-medium">{def.name}</h4>
                            <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-2 leading-tight opacity-80">{def.description}</p>
                          </div>
                        </button>
                      ))}
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="queries" className="flex-1 flex-col data-[state=active]:flex m-0 h-full border-none outline-none overflow-y-auto bg-card custom-scrollbar">
          <div className="p-3 border-b text-xs font-semibold uppercase text-muted-foreground flex items-center gap-2 shrink-0 bg-muted/20">
            <Code className="w-4 h-4 text-primary" /> Graph Blueprint
          </div>
          <div className="p-4 space-y-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Define the ViewGraph JSON mapping algorithm. Use <code>{"{{url.param}}"}</code> or <code>{"{{node.field}}"}</code> path bindings.
            </p>
            <GraphBlueprintEditor 
              viewConfigString={viewConfigString} 
              onChange={(val) => { setViewConfigString(val); setIsDirty(true); }}
            />
            <div className="space-y-1.5 pt-4 mt-2 border-t border-border/50">
               <Label className="text-[10px] uppercase text-muted-foreground tracking-wider font-semibold">Mock URL Variables (JSON)</Label>
               <Input 
                 value={mockParams} 
                 onChange={e => setMockParams(e.target.value)} 
                 placeholder='{"slug": "test-page"}'
                 className="font-mono text-xs h-8" 
               />
            </div>
            <Button 
              onClick={handleEvaluateView} 
              disabled={isEvaluating}
              className="w-full h-8 text-xs font-medium"
            >
              {isEvaluating ? "Executing Graph..." : "Run Preview Query"}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="context" className="flex-1 flex-col data-[state=active]:flex m-0 h-full border-none outline-none overflow-hidden bg-muted/10">
          <div className="p-2 border-b text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between shrink-0 bg-card h-[40px]">
            <div className="flex items-center gap-1.5 text-primary/80 pl-1">
              <Database className="w-3.5 h-3.5" /> Live Context
            </div>
            <Button size="sm" onClick={handleEvaluateView} disabled={isEvaluating} className="h-6 text-[10px] px-2 py-0">
               {isEvaluating ? "Executing..." : "Run Query"}
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto w-full custom-scrollbar p-0">
            {previewDataContext ? (
              <InteractiveJsonTree data={previewDataContext} onNodeSelect={handleNodeSelect} />
            ) : (
              <div className="flex items-center justify-center h-full text-xs text-muted-foreground/60 p-6 text-center leading-relaxed">
                Execute a Blueprint query to populate realtime Database Objects.
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="settings" className="flex-1 flex-col data-[state=active]:flex m-0 h-full border-none outline-none overflow-y-auto p-4 bg-muted/10">
          <div className="space-y-5">
            <h3 className="text-sm font-semibold tracking-tight border-b pb-2">Page Configuration</h3>
            <div>
              <Label className="text-xs uppercase text-muted-foreground tracking-wider font-semibold flex mb-1.5">Page Title</Label>
              <Input disabled value={page.title || ""} className="h-8 text-xs bg-card" />
              <p className="text-[10px] text-muted-foreground mt-1">Global SEO title wrapper representing this page blueprint.</p>
            </div>
            <div>
              <Label className="text-xs uppercase text-muted-foreground tracking-wider font-semibold flex mb-1.5">URL Pathname</Label>
              <Input disabled value={page.slug || ""} className="h-8 font-mono text-xs bg-card" />
              <p className="text-[10px] text-muted-foreground mt-1">The routing slug mapping internally generated by the frontend orchestrator.</p>
            </div>
            <div>
              <Label className="text-xs uppercase text-muted-foreground tracking-wider font-semibold flex mb-1.5">Visibility Status</Label>
              <Select disabled value={page.published ? "published" : "draft"}>
                <SelectTrigger className="h-8 text-xs bg-card"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="draft">Draft Mode</SelectItem><SelectItem value="published">Published Live</SelectItem></SelectContent>
              </Select>
            </div>
            
            <h3 className="text-sm font-semibold tracking-tight border-b pb-2 pt-4">SEO Metadata Engine</h3>
            <div>
              <Label className="text-xs uppercase text-muted-foreground tracking-wider font-semibold flex mb-1.5">Meta Title</Label>
              <Input value={seoForm.metaTitle} onChange={e => { setSeoForm({...seoForm, metaTitle: e.target.value}); setIsDirty(true); }} placeholder="e.g. Acme Corp | Home" className="h-8 text-xs bg-card" />
            </div>
            <div>
              <Label className="text-xs uppercase text-muted-foreground tracking-wider font-semibold flex mb-1.5">Meta Description</Label>
              <textarea value={seoForm.metaDesc} onChange={e => { setSeoForm({...seoForm, metaDesc: e.target.value}); setIsDirty(true); }} placeholder="Standard Google SERP description..." className="flex min-h-[60px] w-full rounded-md border border-input bg-card px-3 py-2 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" />
            </div>
            <div>
              <Label className="text-xs uppercase text-muted-foreground tracking-wider font-semibold flex mb-1.5">OpenGraph Image URL</Label>
              <Input value={seoForm.metaImage} onChange={e => { setSeoForm({...seoForm, metaImage: e.target.value}); setIsDirty(true); }} placeholder="https://cdn.acme.com/og-banner.png" className="h-8 text-xs bg-card" />
            </div>
            <div>
              <Label className="text-xs uppercase text-muted-foreground tracking-wider font-semibold flex mb-1.5">Canonical URL</Label>
              <Input value={seoForm.canonicalUrl} onChange={e => { setSeoForm({...seoForm, canonicalUrl: e.target.value}); setIsDirty(true); }} placeholder="https://www.acme.com/home" className="h-8 text-xs bg-card" />
            </div>
            
            <h3 className="text-sm font-semibold tracking-tight border-b pb-2 pt-4 flex justify-between items-center">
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
            
            <h3 className="text-sm font-semibold tracking-tight border-b pb-2 pt-4 flex items-center gap-2">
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
            
            <div className="pt-4 border-t">
              <Button disabled variant="outline" className="w-full text-xs text-red-600 border-red-200 bg-red-50 hover:bg-red-100">
                <Trash2 className="w-3 h-3 mr-2" /> Delete Page
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </ResizablePanel>

    <ResizableHandle withHandle />

    {/* CENTER PANEL: Interactive Canvas exclusively */}
    <ResizablePanel defaultSize="55" minSize="30" className="flex flex-col bg-dot-pattern overflow-hidden relative shadow-[inset_0_0_20px_rgba(0,0,0,0.02)]">
      {/* Viewport Toolbar */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 flex items-center bg-background/80 backdrop-blur-md rounded-full shadow-sm border p-1 border-border/50">
        <Button 
          variant={viewport === "desktop" ? "secondary" : "ghost"} 
          size="icon" 
          className="w-8 h-8 rounded-full" 
          onClick={() => setViewport("desktop")}
        ><Monitor className="w-4 h-4" /></Button>
        <Button 
          variant={viewport === "tablet" ? "secondary" : "ghost"} 
          size="icon" 
          className="w-8 h-8 rounded-full" 
          onClick={() => setViewport("tablet")}
        ><Tablet className="w-4 h-4" /></Button>
        <Button 
          variant={viewport === "mobile" ? "secondary" : "ghost"} 
          size="icon" 
          className="w-8 h-8 rounded-full" 
          onClick={() => setViewport("mobile")}
        ><Smartphone className="w-4 h-4" /></Button>
      </div>

      <div className="flex-1 overflow-auto p-4 md:p-8 pt-16">
        <div 
          className={`mx-auto min-h-[600px] border shadow-md rounded-xl overflow-hidden bg-background transition-all duration-300 ease-in-out ${
            viewport === "mobile" ? "max-w-[375px]" : viewport === "tablet" ? "max-w-[768px]" : "max-w-5xl"
          }`}
        >
          {blocks.length === 0 ? (
            <div className="h-full min-h-[600px] flex flex-col items-center justify-center text-muted-foreground p-12 text-center">
              <LayoutTemplate className="w-12 h-12 mb-4 opacity-20" />
              <h3 className="text-lg font-medium">Empty Layout Matrix</h3>
              <p className="text-sm mt-1 max-w-[250px] mb-6">Open the Blocks tab on the left to freely drop Primitives, or enforce a rigid Grid Layout.</p>
              <Button onClick={handleInitGridLayout} className="gap-2"><LayoutTemplate className="w-4 h-4"/> Initialize Rigid Grid Layout</Button>
            </div>
          ) : (
            <div className="flex flex-col h-full">
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                 {renderRecursive(blocks, 0)}
              </DndContext>
            </div>
          )}
        </div>
      </div>
    </ResizablePanel>

    <ResizableHandle withHandle />

        {/* RIGHT PANEL: Property Inspector */}
        <ResizablePanel 
          defaultSize="20" 
          minSize="15" 
          maxSize="30" 
          collapsible 
          className="border-l bg-card flex flex-col"
        >
          <div className="p-3 border-b text-xs font-semibold uppercase text-muted-foreground flex items-center gap-2">
            <Settings2 className="w-4 h-4" /> Properties
          </div>
          
          <ScrollArea className="flex-1 p-4">
            {!selectedBlock || !blockDef ? (
              <div className="text-center text-sm text-muted-foreground mt-12">
                Select a block on the canvas to edit its properties.
              </div>
            ) : (
              <div className="space-y-6 pb-20">
                <div className="flex items-center gap-2 pb-4 border-b">
                  <div className="p-1.5 rounded bg-primary/10 text-primary">
                    <blockDef.icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-medium text-sm leading-none">{blockDef.name}</h3>
                    <p className="text-[10px] text-muted-foreground mt-1 font-mono">{blockDef.id}</p>
                  </div>
                </div>

                {blockDef.schema.map((field) => {
                  const targetId = selectedBlockId || selectedBlock.id;
                  const propValue = selectedBlock.props[field.name] || "";
                  
                  return (
                    <div key={field.name} className="space-y-2">
                      <Label className="text-xs uppercase text-muted-foreground tracking-wider">{field.label}</Label>
                      
                      {field.type === 'string' && (
                        <Input 
                          value={propValue} 
                          onFocus={() => setActivePropTarget(field.name)}
                          onChange={(e) => handlePropChange(targetId, field.name, e.target.value)}
                          className={`h-8 shadow-none transition-all ${activePropTarget === field.name ? 'ring-1 ring-emerald-500 border-emerald-500 bg-emerald-500/5' : ''}`}
                        />
                      )}

                      {field.type === 'text' && (
                        <textarea 
                          className={`flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 transition-all ${activePropTarget === field.name ? 'ring-1 ring-emerald-500 border-emerald-500 bg-emerald-500/5' : ''}`}
                          value={propValue}
                          onFocus={() => setActivePropTarget(field.name)}
                          onChange={(e) => handlePropChange(targetId, field.name, e.target.value)}
                        />
                      )}

                      {field.type === 'select' && field.options && (
                        <Select 
                          value={propValue || field.defaultValue || ""} 
                          onValueChange={(val) => handlePropChange(targetId, field.name, val)}
                        >
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {field.options.map(opt => (
                              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  );
                })}

                {/* Phase 10.2 Component RBAC Injection */}
                <div className="space-y-4 border-t pt-6 mt-6 border-border/50">
                  <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    <Database className="w-3 h-3" /> Security Rules
                  </h3>
                  <div className="space-y-2">
                    <Label className="text-xs">Visibility Restrictions (Roles)</Label>
                    <Input
                      placeholder="e.g. employee, admin (leave blank for Public)"
                      value={selectedBlock?.visibilityRoles ? selectedBlock.visibilityRoles.join(', ') : ''}
                      onChange={e => handleRoleChange(selectedBlock!.id, e.target.value)}
                      className="font-mono text-xs"
                    />
                    <p className="text-[10px] text-muted-foreground/80 leading-snug">
                      Comma-separated specific role IDs. The layout renderer will natively drop and strip this component entirely if the current user JWT doesn't map to these roles.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </ScrollArea>
        </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}
