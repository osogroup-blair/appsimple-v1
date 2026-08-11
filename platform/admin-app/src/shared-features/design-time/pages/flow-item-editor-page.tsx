
import { useParams, Link } from "react-router-dom";
import { useBlueprintStore } from "../store/blueprint-store";
import { Button, Input, Card, CardContent, CardHeader, CardTitle, Textarea, Badge } from '@appsimple/ui';
import { ArrowLeft, Save, FileText, Plus, Trash2, Code, Database } from "lucide-react";
import { toast } from "sonner";

export function FlowItemEditorPage() {
  const { id } = useParams();
  const store = useBlueprintStore();
  const flowItem = store.project?.architecture?.flow_items?.find(f => f.flow_item_id === id);
  const businessObjects = store.project?.architecture?.business_objects || [];

  if (!flowItem) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Flow Item not found. <Link to="/admin/design-time/architecture" className="text-primary underline">Return to Architecture</Link>
      </div>
    );
  }

  const handleSave = () => {
    toast.success("Blueprint saved!");
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-4">
        <div className="flex items-center gap-4">
          <Link to="/admin/design-time/architecture">
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <FileText className="w-6 h-6 text-emerald-500" />
            <h1 className="text-2xl font-bold tracking-tight">Flow Item Planner</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="gap-2" onClick={handleSave}>
            <Save className="w-4 h-4" /> Save Draft
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="pb-3 border-b mb-4">
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-500" /> Meta Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Name</label>
                  <Input 
                    value={flowItem.name || ''} 
                    onChange={(e) => store.updateFlowItem(flowItem.flow_item_id, { name: e.target.value })} 
                    placeholder="e.g. Order Payload" 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Type</label>
                  <select 
                    value={flowItem.flow_item_type || 'Input Package'} 
                    onChange={(e: any) => store.updateFlowItem(flowItem.flow_item_id, { flow_item_type: e.target.value })} 
                    className="w-full h-10 rounded-md border bg-transparent px-3 text-sm"
                  >
                    <option value="Input Package">Input Package</option>
                    <option value="Review Package">Review Package</option>
                    <option value="Output Package">Output Package</option>
                    <option value="Decision Package">Decision Package</option>
                    <option value="Generated Artifact">Generated Artifact</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Source</label>
                  <select 
                    value={flowItem.source_type || 'Internal'} 
                    onChange={(e: any) => store.updateFlowItem(flowItem.flow_item_id, { source_type: e.target.value })} 
                    className="w-full h-10 rounded-md border bg-transparent px-3 text-sm"
                  >
                    <option value="Internal">Internal</option>
                    <option value="External">External</option>
                    <option value="Automated">Automated</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Lifecycle Role</label>
                  <Input 
                    value={flowItem.lifecycle_role || ''} 
                    onChange={(e) => store.updateFlowItem(flowItem.flow_item_id, { lifecycle_role: e.target.value })} 
                    placeholder="e.g. Transient, Permanent" 
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-muted-foreground">Description</label>
                <Textarea 
                  value={flowItem.description || ''} 
                  onChange={(e) => store.updateFlowItem(flowItem.flow_item_id, { description: e.target.value })}
                  placeholder="Describe the purpose of this flow item..."
                  className="min-h-[80px]"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3 border-b mb-4 flex flex-row items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Code className="w-4 h-4 text-emerald-500" /> Schema Summary
              </CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const newSchema = [...(flowItem.schema_summary || []), "new_field: string"];
                  store.updateFlowItem(flowItem.flow_item_id, { schema_summary: newSchema });
                }}
                className="h-7 text-xs"
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Add Field
              </Button>
            </CardHeader>
            <CardContent>
              {(!flowItem.schema_summary || flowItem.schema_summary.length === 0) ? (
                <div className="p-8 text-center border border-dashed rounded-md text-muted-foreground text-sm">
                  No schema fields defined. Click Add Field to start.
                </div>
              ) : (
                <div className="space-y-2">
                  {flowItem.schema_summary.map((field, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <Input 
                        value={field}
                        onChange={(e) => {
                          const newSchema = [...flowItem.schema_summary];
                          newSchema[index] = e.target.value;
                          store.updateFlowItem(flowItem.flow_item_id, { schema_summary: newSchema });
                        }}
                        className="font-mono text-xs"
                      />
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive/60 hover:text-destructive shrink-0" onClick={() => {
                        const newSchema = flowItem.schema_summary.filter((_, i) => i !== index);
                        store.updateFlowItem(flowItem.flow_item_id, { schema_summary: newSchema });
                      }}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Database className="w-4 h-4 text-blue-500" /> Linked Business Objects
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="space-y-2">
                {businessObjects.map(bo => {
                  const isLinked = flowItem.business_object_refs?.includes(bo.object_id);
                  return (
                    <div key={bo.object_id} className="flex items-center gap-3 p-2 rounded-md hover:bg-muted/50">
                      <input 
                        type="checkbox" 
                        checked={isLinked || false}
                        onChange={(e) => {
                          let refs = [...(flowItem.business_object_refs || [])];
                          if (e.target.checked) {
                            refs.push(bo.object_id);
                          } else {
                            refs = refs.filter(r => r !== bo.object_id);
                          }
                          store.updateFlowItem(flowItem.flow_item_id, { business_object_refs: refs });
                        }}
                        className="cursor-pointer"
                      />
                      <div className="flex-1 text-sm font-medium">{bo.name}</div>
                      <Badge variant="outline" className="text-[10px]">{bo.object_id}</Badge>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-sm font-semibold">Meta Information</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase">Flow Item ID</span>
                <span className="font-mono text-xs">{flowItem.flow_item_id}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
