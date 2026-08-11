import { useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { useBlueprintStore } from "../store/blueprint-store";
import { Button, Input, Card, CardContent, CardHeader, CardTitle, Badge, Tabs, TabsList, TabsTrigger, TabsContent } from '@appsimple/ui';
import { ArrowLeft, Save, Database, Server, Plus, Trash2, AlertCircle, CheckCircle2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useDataModels, useDeploySchema } from "../../data-objects/api/data";

export function BusinessObjectEditorPage() {
  const { objectId } = useParams();
  const store = useBlueprintStore();
  const bo = store.project?.architecture?.business_objects?.find(b => b.object_id === objectId);
  const [isSyncing, setIsSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState("custom");

  const CORE_PLATFORM_ATTRIBUTES = [
    { name: 'id', type: 'string', required: true, description: 'Primary Key (Managed by Platform)' },
    { name: 'tenant_id', type: 'string', required: true, description: 'Data Isolation (Managed by Platform)' },
    { name: 'created_at', type: 'date', required: true, description: 'Audit Timestamp (Managed by Platform)' },
    { name: 'updated_at', type: 'date', required: true, description: 'Audit Timestamp (Managed by Platform)' },
  ];

  const { data: runtimeModels, isLoading: modelsLoading } = useDataModels();
  const deploySchema = useDeploySchema();

  const syncStatus = useMemo(() => {
    if (!bo || !runtimeModels) return null;
    const targetName = (bo.name || '').toLowerCase();
    const match = runtimeModels.find((m: any) => m.name.toLowerCase() === targetName);
    
    if (match) {
      // Check attributes
      const physicalFields = match.fields || [];
      const missingFields = (bo.attributes || []).filter(attr => 
        !physicalFields.some((pf: any) => pf.name.toLowerCase() === attr.name.toLowerCase())
      );

      return {
        exists: true,
        isFoundation: match.isFoundation,
        taxonomy: match.taxonomyCategory,
        missingFields
      };
    }
    return { exists: false, isFoundation: false, taxonomy: null, missingFields: bo.attributes || [] };
  }, [bo, runtimeModels]);

  if (!bo) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Business Object not found. <Link to="/admin/design-time/architecture" className="text-primary underline">Return to Architecture</Link>
      </div>
    );
  }

  const handleSyncToRuntime = async () => {
    try {
      setIsSyncing(true);
      
      const mapType = (t: string) => {
        switch(t) {
          case 'number': return 'Int';
          case 'boolean': return 'Boolean';
          case 'date': return 'DateTime';
          default: return 'String';
        }
      };

      const fields = [
        { name: 'id', type: 'String', isId: true, isRequired: true, isUnique: true },
        { name: 'tenant_id', type: 'String', isId: false, isRequired: true, isUnique: false },
        { name: 'created_at', type: 'DateTime', isId: false, isRequired: true, isUnique: false },
        { name: 'updated_at', type: 'DateTime', isId: false, isRequired: true, isUnique: false }
      ];

      (bo.attributes || []).forEach(attr => {
        const lowerName = attr.name.toLowerCase();
        if (!['id', 'tenant_id', 'created_at', 'updated_at'].includes(lowerName)) {
          fields.push({
            name: attr.name,
            type: mapType(attr.type),
            isId: false,
            isRequired: attr.required || false,
            isUnique: false
          });
        }
      });

      const payload = {
        draftModels: [
          {
            name: bo.name,
            fields
          }
        ]
      };

      await deploySchema.mutateAsync(payload);
      toast.success(`Schema ${bo.name} synced to runtime successfully!`);
    } catch (err: any) {
      toast.error(err.message || "Failed to sync schema. You may be on deployment cooldown.");
    } finally {
      setIsSyncing(false);
    }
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
            <Database className="w-6 h-6 text-blue-500" />
            <h1 className="text-2xl font-bold tracking-tight">Business Object Planner</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="gap-2" onClick={() => toast.success("Blueprint saved!")}>
            <Save className="w-4 h-4" /> Save Draft
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="pb-3 border-b mb-4">
              <CardTitle className="text-base flex items-center gap-2">
                <Database className="w-4 h-4 text-primary" /> Object Definition
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Name</label>
                  <Input value={bo.name || ''} onChange={(e) => store.updateBusinessObject(bo.object_id, { name: e.target.value })} placeholder="e.g. Company" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Type</label>
                  <select value={bo.object_type || 'Master'} onChange={(e: any) => store.updateBusinessObject(bo.object_id, { object_type: e.target.value as any })} className="w-full h-10 rounded-md border bg-transparent px-3 text-sm">
                    <option value="Master">Master</option>
                    <option value="Transactional">Transactional</option>
                    <option value="Reference">Reference</option>
                    <option value="Analytical">Analytical</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-muted-foreground">Description</label>
                <textarea 
                  value={bo.description || ''} 
                  onChange={(e) => store.updateBusinessObject(bo.object_id, { description: e.target.value })}
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="What does this object represent?"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3 border-b mb-4 flex flex-row items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Server className="w-4 h-4 text-primary" /> Data Attributes
              </CardTitle>
              {activeTab === "custom" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const newAttr = { attribute_id: `ATTR-${Date.now()}`, name: 'new_attribute', type: 'string' as any, required: false, description: '' };
                    store.updateBusinessObject(bo.object_id, { attributes: [...(bo.attributes || []), newAttr] });
                  }}
                  className="h-7 text-xs"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" /> Add Attribute
                </Button>
              )}
            </CardHeader>
            <CardContent>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="mb-4">
                  <TabsTrigger value="custom">Custom Attributes</TabsTrigger>
                  <TabsTrigger value="core">Platform Core Attributes</TabsTrigger>
                </TabsList>
                
                <TabsContent value="custom" className="space-y-4">
                  {(!bo.attributes || bo.attributes.filter((a: any) => !['id', 'tenant_id', 'created_at', 'updated_at'].includes(a.name.toLowerCase())).length === 0) ? (
                    <div className="p-8 text-center border border-dashed rounded-md text-muted-foreground text-sm">
                      No custom attributes defined. Click Add Attribute to start.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {bo.attributes
                        .map((attr: any, i: number) => ({ attr, originalIndex: i }))
                        .filter(({ attr }: any) => !['id', 'tenant_id', 'created_at', 'updated_at'].includes(attr.name.toLowerCase()))
                        .map(({ attr, originalIndex }: any) => (
                        <div key={attr.attribute_id} className="flex items-center gap-3 p-3 rounded-md bg-muted/30 border border-transparent hover:border-border transition-colors">
                          <Input 
                            value={attr.name || ''} 
                            onChange={(e: any) => {
                              const newAttrs = [...bo.attributes];
                              newAttrs[originalIndex] = { ...newAttrs[originalIndex], name: e.target.value };
                              store.updateBusinessObject(bo.object_id, { attributes: newAttrs });
                            }}
                            className="h-8 font-mono text-xs flex-1"
                            placeholder="attribute_name"
                          />
                          <select
                            value={attr.type || 'string'}
                            onChange={(e: any) => {
                              const newAttrs = [...bo.attributes];
                              newAttrs[originalIndex] = { ...newAttrs[originalIndex], type: e.target.value };
                              store.updateBusinessObject(bo.object_id, { attributes: newAttrs });
                            }}
                            className="h-8 rounded-md border bg-transparent px-2 text-xs w-[120px]"
                          >
                            <option value="string">String</option>
                            <option value="number">Number</option>
                            <option value="boolean">Boolean</option>
                            <option value="date">Date</option>
                            <option value="reference">Reference</option>
                          </select>
                          <label className="flex items-center gap-1.5 text-xs cursor-pointer select-none shrink-0 w-[80px]">
                            <input 
                              type="checkbox" 
                              checked={attr.required || false}
                              onChange={(e: any) => {
                                const newAttrs = [...bo.attributes];
                                newAttrs[originalIndex] = { ...newAttrs[originalIndex], required: e.target.checked };
                                store.updateBusinessObject(bo.object_id, { attributes: newAttrs });
                              }}
                            /> Required
                          </label>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive/60 hover:text-destructive shrink-0" onClick={() => {
                            const newAttrs = bo.attributes.filter((_: any, idx: number) => idx !== originalIndex);
                            store.updateBusinessObject(bo.object_id, { attributes: newAttrs });
                          }}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="core" className="space-y-4">
                  <div className="p-4 bg-muted/10 border rounded-md mb-4 text-xs text-muted-foreground">
                    These attributes are strictly managed by the Platform Hub to ensure data isolation, auditing, and structural integrity across all tenants. They are automatically injected when the blueprint is compiled.
                  </div>
                  <div className="space-y-3 opacity-80 pointer-events-none select-none">
                    {CORE_PLATFORM_ATTRIBUTES.map((attr) => (
                      <div key={attr.name} className="flex items-center gap-3 p-3 rounded-md bg-muted/50 border border-muted-foreground/10">
                        <Input 
                          value={attr.name} 
                          readOnly
                          className="h-8 font-mono text-xs flex-1 bg-transparent border-none shadow-none focus-visible:ring-0"
                        />
                        <div className="h-8 flex items-center justify-center rounded-md border bg-transparent px-3 text-xs w-[120px] text-muted-foreground">
                          {attr.type.charAt(0).toUpperCase() + attr.type.slice(1)}
                        </div>
                        <label className="flex items-center gap-1.5 text-xs w-[80px] text-muted-foreground">
                          <input type="checkbox" checked={attr.required} readOnly /> Required
                        </label>
                        <div className="flex-1 text-xs text-muted-foreground truncate">
                          {attr.description}
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Cards */}
        <div className="space-y-6">
          <Card className="border-indigo-500/20 shadow-sm shadow-indigo-500/10">
            <CardHeader className="bg-indigo-50/50 dark:bg-indigo-500/5 pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Database className="w-4 h-4 text-indigo-500" /> Data Validation & Sync
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              {modelsLoading ? (
                <div className="text-xs text-muted-foreground animate-pulse">Checking runtime verification...</div>
              ) : syncStatus ? (
                <div className="space-y-4">
                  {syncStatus.exists ? (
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 rounded-md border border-emerald-200 dark:border-emerald-500/20 flex gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Live in Runtime Engine</p>
                        <p className="text-xs text-emerald-600/80 dark:text-emerald-400/80 mt-1">
                          {syncStatus.isFoundation ? "Platform Hub Core Model" : syncStatus.taxonomy === 'APP' ? "Spoke Dynamic Model" : "Business Model"}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 bg-yellow-50 dark:bg-yellow-500/10 rounded-md border border-yellow-200 dark:border-yellow-500/20 flex gap-3">
                      <AlertCircle className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-yellow-800 dark:text-yellow-400">Blueprint Draft Only</p>
                        <p className="text-xs text-yellow-700/80 dark:text-yellow-400/80 mt-1">This table does not exist in the live database.</p>
                      </div>
                    </div>
                  )}

                  {syncStatus.missingFields.length > 0 && (
                    <div className="p-3 bg-red-50 dark:bg-red-500/10 rounded-md border border-red-200 dark:border-red-500/20">
                      <div className="flex gap-2 items-center mb-2">
                        <ShieldAlert className="w-4 h-4 text-red-500" />
                        <p className="text-sm font-semibold text-red-700 dark:text-red-400">Attributes Out of Sync</p>
                      </div>
                      <p className="text-[10px] text-red-600/80 dark:text-red-400/80 mb-2">The following Blueprint attributes are missing in the physical runtime database:</p>
                      <div className="flex flex-wrap gap-1">
                        {syncStatus.missingFields.map((f: any) => (
                          <Badge key={f.attribute_id} variant="outline" className="bg-red-100 text-red-700 border-red-200 text-[9px] font-mono">
                            {f.name}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {(!syncStatus.exists || syncStatus.missingFields.length > 0) && (
                    <div className="pt-2 border-t border-dashed">
                      <Button 
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-md transition-all active:scale-[0.98]"
                        onClick={handleSyncToRuntime}
                        disabled={isSyncing}
                      >
                        {isSyncing ? "Deploying Schema..." : "Sync to Runtime Database"}
                      </Button>
                      <p className="text-[10px] text-center text-muted-foreground mt-2">
                        Warning: Subject to 5-minute deployment cooldown per user.
                      </p>
                    </div>
                  )}
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-sm font-semibold">Meta Information</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase">Object ID</span>
                <span className="font-mono text-xs">{objectId}</span>
              </div>
              <div className="pt-2 border-t">
                {/* <TraceabilityBadges entityId={bo.object_id} entityType="business_object" /> */}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
