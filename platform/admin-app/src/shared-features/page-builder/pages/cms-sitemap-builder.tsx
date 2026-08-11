import { useState, useMemo } from "react";
import { Plus, Trash2, GripVertical, Settings, Globe, Shield } from "lucide-react";
import { Button, Badge, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@appsimple/ui";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { toast } from "sonner";
import { useModelData, useCreateRecord, useDeleteRecord, useUpdateRecord } from "../api/data";

// --- Sortable Item Component ---
function SortableNavItem({ id, node, pages, onEdit, onDelete, depth = 0 }: any) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style = { transform: CSS.Transform.toString(transform), transition, marginLeft: `${depth * 2}rem` };

  const boundPage = node.targetType === 'PAGE' && pages ? pages.find((p: any) => p.id === node.pageId) : null;

  return (
    <div ref={setNodeRef} style={style} className="flex items-center gap-3 bg-card border rounded-md p-3 mb-2 hover:border-primary/50 transition-colors group">
      <div {...attributes} {...listeners} className="cursor-grab hover:bg-muted p-1 rounded text-muted-foreground">
         <GripVertical className="w-5 h-5" />
      </div>
      <div className="flex-1 flex items-center justify-between">
         <div>
            <div className="font-semibold flex items-center gap-2">
               {node.icon && <span className="text-muted-foreground text-sm">[{node.icon}]</span>}
               {node.label}
               {!node.isPublic && <Shield className="w-3 h-3 text-warning" />}
            </div>
            <div className="text-xs font-mono text-muted-foreground flex items-center gap-2 mt-1">
               <span className="bg-muted px-1.5 py-0.5 rounded">{node.targetType || "PAGE"}</span>
               {node.targetType === 'PAGE' && (
                 boundPage 
                   ? <span className="text-blue-500 font-sans text-[11px] bg-blue-500/10 px-1.5 py-0.5 rounded truncate max-w-[200px]">→ {boundPage.title}</span> 
                   : <span className="text-destructive font-sans text-[11px] bg-destructive/10 px-1.5 py-0.5 rounded flex items-center gap-1">⚠ Unmapped Payload</span>
               )}
               <span className={node.targetType === 'PAGE' && !boundPage ? "opacity-30" : "opacity-60"}>{node.path}</span>
            </div>
         </div>
         <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => onEdit(node)}><Settings className="w-4 h-4" /></Button>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => onDelete(node.id)}><Trash2 className="w-4 h-4" /></Button>
         </div>
      </div>
    </div>
  );
}

// --- Main Builder Workspace ---
export function CmsSitemapBuilder() {
  const { data: rawNodes, isLoading } = useModelData("sitemapNode");
  const { data: pages } = useModelData("page");
  
  const createNode = useCreateRecord("sitemapNode");
  const updateNode = useUpdateRecord("sitemapNode");
  const deleteNode = useDeleteRecord("sitemapNode");

  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  
  // Local state for instant drag-and-drop feedback
  const nodes = useMemo(() => {
    if (!rawNodes) return [];
    return [...rawNodes].sort((a, b) => a.orderIndex - b.orderIndex);
  }, [rawNodes]);

  const flattenedNodes = useMemo(() => {
    const roots = nodes.filter(n => !n.parentId);
    const result: any[] = [];
    roots.forEach(root => {
       result.push(root);
       const children = nodes.filter(n => n.parentId === root.id);
       result.push(...children);
    });
    return result;
  }, [nodes]);

  const activeNode = nodes.find(n => n.id === activeNodeId) || null;

  // DND Setup
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeNode = nodes.find((n) => n.id === active.id);
    const overNode = nodes.find((n) => n.id === over.id);

    if (!activeNode || !overNode) return;

    if (activeNode.parentId !== overNode.parentId) {
      toast.error("Drag-and-drop only supports reordering within the same parent level. Use the settings panel to change parent nesting.");
      return;
    }

    const siblings = nodes.filter(n => n.parentId === activeNode.parentId).sort((a, b) => a.orderIndex - b.orderIndex);
    const oldIndex = siblings.findIndex((n) => n.id === active.id);
    const newIndex = siblings.findIndex((n) => n.id === over.id);
    const reordered = arrayMove(siblings, oldIndex, newIndex);
    
    // Persist new order indexes mathematically
    try {
       await Promise.all(reordered.map((node, index) => 
          updateNode.mutateAsync({ id: node.id, data: { orderIndex: index } })
       ));
       toast.success("Navigation order saved");
    } catch (e) {
       toast.error("Failed to save reorder");
    }
  };

  const initNewNode = async () => {
    try {
      const fresh = await createNode.mutateAsync({
        label: "New Link", path: `/new-link-${Date.now()}`, targetType: "PAGE", isPublic: true, orderIndex: nodes.length
      });
      setActiveNodeId(fresh.id);
    } catch(e) { toast.error("Failed creating node."); }
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-background">
      
      {/* LEFT: Tree Workspace */}
      <div className="flex-1 flex flex-col border-r h-full overflow-hidden">
        <div className="p-4 border-b flex justify-between items-center bg-card/50">
           <div>
             <h2 className="font-semibold text-lg flex items-center gap-2"><Globe className="w-5 h-5 text-primary" /> Navigation Structure</h2>
             <p className="text-sm text-muted-foreground">Drag to route. Click settings to map data.</p>
           </div>
           <Button onClick={initNewNode} size="sm" className="gap-2"><Plus className="w-4 h-4"/> Add Node</Button>
        </div>
        
        <div className="flex-1 overflow-auto p-4 custom-scrollbar bg-muted/10">
            {isLoading ? (
             <div className="text-center p-8 text-muted-foreground animate-pulse">Building interactive hierarchy...</div>
           ) : (
             <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
               <SortableContext items={flattenedNodes.map(n => n.id)} strategy={verticalListSortingStrategy}>
                 {nodes.filter(n => !n.parentId).map(node => (
                   <div key={node.id}>
                     <SortableNavItem id={node.id} node={node} pages={pages} onEdit={(n: any) => setActiveNodeId(n.id)} onDelete={(id: string) => deleteNode.mutate(id)} />
                     {nodes.filter(child => child.parentId === node.id).map(child => (
                        <SortableNavItem key={child.id} id={child.id} node={child} pages={pages} depth={1} onEdit={(n: any) => setActiveNodeId(n.id)} onDelete={(id: string) => deleteNode.mutate(id)} />
                     ))}
                   </div>
                 ))}
               </SortableContext>
             </DndContext>
           )}
        </div>
      </div>

      {/* RIGHT: Node Configuration Drawer */}
      <div className="w-[400px] flex flex-col h-full bg-card overflow-y-auto shadow-[-4px_0_15px_-3px_rgba(0,0,0,0.1)] z-10 custom-scrollbar">
         {activeNode ? (
            <div className="p-6 space-y-6">
               <div className="flex items-center justify-between border-b pb-4">
                  <h3 className="font-semibold text-lg">Node Properties</h3>
                  <Badge variant="outline" className="text-xs font-mono">{activeNode.id.split('-')[0]}</Badge>
               </div>
               
               <div className="space-y-4">
                  <div className="space-y-2">
                     <Label>Display Label</Label>
                     <Input 
                       key={`label-${activeNode.id}`}
                       defaultValue={activeNode.label} 
                       onBlur={(e) => {
                         if (e.target.value !== activeNode.label) {
                           updateNode.mutate({ id: activeNode.id, data: { label: e.target.value }});
                         }
                       }} 
                       onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                     />
                  </div>
                  
                  <div className="space-y-2">
                     <Label>Route Path / URL</Label>
                     <Input 
                       key={`path-${activeNode.id}`}
                       defaultValue={activeNode.path} 
                       onBlur={(e) => {
                         if (e.target.value !== activeNode.path) {
                           updateNode.mutate({ id: activeNode.id, data: { path: e.target.value }});
                         }
                       }}
                       onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                     />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                       <Label>Target Logic</Label>
                       <Select 
                         value={activeNode.targetType || "PAGE"} 
                         onValueChange={(val) => updateNode.mutate({ id: activeNode.id, data: { targetType: val }})}
                       >
                         <SelectTrigger><SelectValue/></SelectTrigger>
                         <SelectContent>
                           <SelectItem value="PAGE">CMS Page / Layout Payload</SelectItem>
                           <SelectItem value="EXTERNAL">External URL</SelectItem>
                           <SelectItem value="ACTION">Trigger UI Action</SelectItem>
                         </SelectContent>
                       </Select>
                    </div>
                    {activeNode.targetType === "PAGE" && (
                    <div className="space-y-2">
                        <Label>Bound Core Layout</Label>
                        <Select
                          value={activeNode.pageId || "unmapped"}
                          onValueChange={(val) => updateNode.mutate({ id: activeNode.id, data: { pageId: val }})}
                        >
                          <SelectTrigger className={!activeNode.pageId ? "border-warning text-warning" : ""}><SelectValue placeholder="Select a CMS Layout Matrix..."/></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="unmapped" disabled>-- Select a Core Page --</SelectItem>
                            {pages?.map((p: any) => (
                               <SelectItem key={p.id} value={p.id}>{p.title} ({p.slug})</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                    </div>
                    )}
                    <div className="space-y-2">
                       <Label>Lucide Icon</Label>
                       <Input 
                         key={`icon-${activeNode.id}`}
                         placeholder="e.g. Home, Users..."
                         defaultValue={activeNode.icon || ""} 
                         onBlur={(e) => {
                           if (e.target.value !== (activeNode.icon || "")) {
                             updateNode.mutate({ id: activeNode.id, data: { icon: e.target.value }});
                           }
                         }}
                         onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                       />
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t mt-4">
                     <Label>Parent Nesting</Label>
                     <Select 
                       value={activeNode.parentId || "none"} 
                       onValueChange={(val) => updateNode.mutate({ id: activeNode.id, data: { parentId: val === "none" ? null : val }})}
                     >
                       <SelectTrigger><SelectValue placeholder="Root Level"/></SelectTrigger>
                       <SelectContent>
                         <SelectItem value="none">-- Root Level (No Parent) --</SelectItem>
                         {nodes.filter(n => n.id !== activeNode.id && !n.parentId).map(n => (
                           <SelectItem key={n.id} value={n.id}>{n.label}</SelectItem>
                         ))}
                       </SelectContent>
                     </Select>
                  </div>
                  
                  <div className="space-y-2 pt-2 border-t mt-4">
                     <Label>Access Controls (RBAC)</Label>
                     <Select 
                       value={activeNode.isPublic ? "public" : "private"} 
                       onValueChange={(val) => updateNode.mutate({ id: activeNode.id, data: { isPublic: val === "public" }})}
                     >
                       <SelectTrigger><SelectValue/></SelectTrigger>
                       <SelectContent>
                         <SelectItem value="public">Public (Everyone)</SelectItem>
                         <SelectItem value="private">Secured (Requires Auth / Rules)</SelectItem>
                       </SelectContent>
                     </Select>
                  </div>

               </div>
               
               <div className="pt-8 flex justify-end">
                  <Button variant="destructive" onClick={() => { deleteNode.mutate(activeNode.id); setActiveNodeId(null); }}>
                    Delete Node
                  </Button>
               </div>
            </div>
         ) : (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground p-8 text-center space-y-4">
               <Settings className="w-12 h-12 opacity-20" />
               <p>Select a node from the workspace to configure its routing and visibility properties.</p>
            </div>
         )}
      </div>

    </div>
  );
}
