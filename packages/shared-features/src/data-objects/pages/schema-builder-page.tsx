import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from '../../core/providers/auth-provider';
import { useSchemaModels } from '../../developer-tools/api-docs/api/schema';
import { useConnections } from '../../settings/api/connections';
import { Building2, Save, Plus, Trash2, Key, Loader2 } from "lucide-react";
import { Button, Checkbox } from "@appsimple/ui";
import { toast } from "sonner";

// Native SYSTEM_MODELS from gateway
const SYSTEM_MODELS = [
  'Role', 'Permission', 'RolePermission', 'User', 'SystemLog', 'LoggingRule', 
  'SystemSetting', 'NotificationTemplate', 'NotificationLog', 'VerificationToken', 
  'ModelMetadata', 'ConnectedApp', 'StudioCollection', 'StudioRequest', 'StudioEnvironment',
  'DataSourceConnection'
];

type DraftField = {
  id: string; // for React UI keys
  name: string;
  type: string;
  isList: boolean;
  isOptional: boolean;
  isPrimary: boolean;
  isUnique: boolean;
  isUpdatedAt: boolean;
  defaultValue?: string;
  relationTarget?: string;
};

type DraftModel = {
  id: string; // Internal UI key
  name: string;
  isExisting: boolean;
  fields: DraftField[];
  apps: string[]; // Access bounds
  taxonomyCategory?: string; // Injected isolation parameter
  dataSourceId?: string;
};

function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

export function SchemaBuilderPage({ isEmbedded = false }: { isEmbedded?: boolean }) {
  const { data: dmmfModels, isLoading: schemasLoading } = useSchemaModels();
  const { data: connections } = useConnections();
  const { token } = useAuth();
  const { modelName } = useParams<{ modelName?: string }>();
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true) }, []);

  const [drafts, setDrafts] = useState<DraftModel[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);

  // Deploy Mutation
  const deployMutation = useMutation({
    mutationFn: async (payload: { draftModels: any[] }) => {
      const res = await fetch('/api/admin/data/schema/deploy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-App-Source': 'admin-app',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to deploy schema');
      }
      return res.json();
    }
  });

  // Seed Initial State from DMMF
  useEffect(() => {
    if (dmmfModels && drafts.length === 0) {
      // Pipe all models downwards now, utilizing the new taxonomyCategory to isolate logic
      const initialDrafts: DraftModel[] = dmmfModels.map(m => ({
        id: generateId(),
        name: m.name,
        isExisting: true,
        apps: m.metadata?.apps || [],
        dataSourceId: (m.metadata as any)?.dataSourceId || undefined,
        taxonomyCategory: (m as any).taxonomyCategory || 'APP',
        fields: m.fields.map(f => ({
          id: generateId(),
          name: f.name,
          type: ['String', 'Int', 'Boolean', 'DateTime', 'Json', 'Float'].includes(f.type) ? f.type : 'Relation',
          relationTarget: !['String', 'Int', 'Boolean', 'DateTime', 'Json', 'Float'].includes(f.type) ? f.type : undefined,
          isList: f.isList,
          isOptional: !f.isRequired,
          isPrimary: f.isId,
          isUnique: f.isUnique,
          isUpdatedAt: f.name === 'updatedAt' // Naive mapping
        }))
      }));
      setDrafts(initialDrafts);
      
      if (initialDrafts.length > 0) {
        if (isEmbedded && modelName) {
           const found = initialDrafts.find(d => d.name === modelName);
           setSelectedModelId(found?.id || initialDrafts[0].id);
        } else {
           setSelectedModelId(initialDrafts[0].id);
        }
      }
    }
  }, [dmmfModels, isEmbedded, modelName]);

  const activeModel = drafts.find(d => d.id === selectedModelId);
  const isLocked = Boolean(activeModel && activeModel.taxonomyCategory && activeModel.taxonomyCategory !== 'APP');

  const handleAddField = () => {
    if (!activeModel) return;
    const newField: DraftField = {
      id: generateId(),
      name: 'newField',
      type: 'String',
      isList: false,
      isOptional: false,
      isPrimary: false,
      isUnique: false,
      isUpdatedAt: false
    };
    setDrafts(prev => prev.map(m => m.id === activeModel.id ? { ...m, fields: [...m.fields, newField] } : m));
  };

  const handleUpdateField = (fieldId: string, updates: Partial<DraftField>) => {
    if (!activeModel) return;
    setDrafts(prev => prev.map(m => {
      if (m.id !== activeModel.id) return m;
      return { ...m, fields: m.fields.map(f => f.id === fieldId ? { ...f, ...updates } : f) };
    }));
  };

  const handleDeleteField = (fieldId: string) => {
    if (!activeModel) return;
    setDrafts(prev => prev.map(m => {
      if (m.id !== activeModel.id) return m;
      return { ...m, fields: m.fields.filter(f => f.id !== fieldId) };
    }));
  };

  const handleAddModel = () => {
    const newModel: DraftModel = {
      id: generateId(),
      name: 'NewModel',
      isExisting: false,
      apps: [],
      fields: [
        { id: generateId(), name: 'id', type: 'String', isPrimary: true, isOptional: false, isList: false, isUnique: false, isUpdatedAt: false, defaultValue: 'uuid()' },
        { id: generateId(), name: 'createdAt', type: 'DateTime', isPrimary: false, isOptional: false, isList: false, isUnique: false, isUpdatedAt: false, defaultValue: 'now()' },
        { id: generateId(), name: 'updatedAt', type: 'DateTime', isPrimary: false, isOptional: false, isList: false, isUnique: false, isUpdatedAt: true }
      ]
    };
    setDrafts([...drafts, newModel]);
    setSelectedModelId(newModel.id);
  };

  const handleDeleteModel = (id: string) => {
    if (!confirm('Are you sure you want to drop this entire table? This will execute data loss!')) return;
    const filtered = drafts.filter(m => m.id !== id);
    setDrafts(filtered);
    if (selectedModelId === id) setSelectedModelId(filtered[0]?.id || null);
  };

  const handleDeploy = async () => {
    if (!confirm('WARNING: Executing a Schema Push will rebuild the AST and force a physical server reboot. All active WebSocket connections will drop momentarily. Proceed?')) return;
    
    // Clean payload for AST compiler
    const payloadFields = drafts.map(m => ({
      name: m.name.charAt(0).toUpperCase() + m.name.slice(1), // Ensure PascalCase
      isExisting: m.isExisting,
      apps: m.apps,
      dataSourceId: m.dataSourceId,
      fields: m.fields.map(f => ({
        name: f.name,
        type: f.type,
        isList: f.isList,
        isOptional: f.isOptional,
        isPrimary: f.isPrimary,
        isUnique: f.isUnique,
        isUpdatedAt: f.isUpdatedAt,
        defaultValue: f.defaultValue,
        relationTarget: f.type === 'Relation' ? (f.relationTarget || SYSTEM_MODELS[0]) : undefined
      }))
    }));

    try {
      await deployMutation.mutateAsync({ draftModels: payloadFields });
      toast.success('Schema Deployment Triggered', { description: 'The server is currently rebooting. Please wait 5 seconds before making further requests.' });
      
      // Auto-refresh UI after timeout
      setTimeout(() => {
        window.location.reload();
      }, 5000);
    } catch (err: any) {
      toast.error('AST Compilation Failed', { description: err.message });
    }
  };

  if (schemasLoading) return <div className="p-12 text-muted-foreground flex items-center justify-center h-full"><Loader2 className="animate-spin w-8 h-8 text-primary" /></div>;

  const actionNode = (
    <Button onClick={handleDeploy} disabled={deployMutation.isPending} className="bg-emerald-600 hover:bg-emerald-700 text-white min-w-[160px] shadow-sm ml-2 h-9">
      {deployMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
      Deploy & Reboot
    </Button>
  );

  return (
    <>
    {isEmbedded && mounted && document.getElementById('data-action-portal') && createPortal(actionNode, document.getElementById('data-action-portal')!)}
    <div className={`flex flex-col h-full ${isEmbedded ? 'bg-transparent' : 'bg-background/50'}`}>
      {!isEmbedded && (
        <div className="px-8 py-6 border-b bg-card">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight mb-2 flex items-center gap-3">
                <Building2 className="w-8 h-8 text-indigo-600" />
                Visual Schema Studio
              </h1>
              <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed">
                Design and manipulate the foundational database Abstract Syntax Tree natively. Deploying these changes writes directly to <code className="text-xs bg-muted px-1.5 py-0.5 rounded">schema.prisma</code> and hot-reboots the API Gateway.
              </p>
            </div>
            {actionNode}
          </div>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar: Models (Hidden when embedded) */}
        {!isEmbedded && (
          <div className="w-64 border-r bg-card h-full flex flex-col shrink-0">
            <div className="p-4 border-b flex items-center justify-between bg-muted/30">
              <h3 className="font-semibold text-sm">Data Models</h3>
              <Button variant="ghost" size="icon" className="h-6 w-6 text-indigo-600 hover:bg-indigo-50" onClick={handleAddModel}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {drafts.map(model => (
                <div 
                  key={model.id}
                  onClick={() => setSelectedModelId(model.id)}
                  className={`flex items-center justify-between px-3 py-2 rounded-md cursor-pointer text-sm font-medium transition-colors ${selectedModelId === model.id ? 'bg-indigo-600 text-white shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                >
                  <span>{model.name}</span>
                  {(!model.taxonomyCategory || model.taxonomyCategory === 'APP') ? (
                    <Trash2 
                      className={`w-3.5 h-3.5 opacity-50 hover:opacity-100 transition-opacity ${selectedModelId === model.id ? 'text-white hover:text-red-200' : 'hover:text-red-500'}`} 
                      onClick={(e) => { e.stopPropagation(); handleDeleteModel(model.id); }}
                    />
                  ) : (
                    <Key className={`w-3.5 h-3.5 opacity-40 ${selectedModelId === model.id ? 'text-white' : 'text-indigo-400'}`} />
                  )}
                </div>
              ))}
              {drafts.length === 0 && <div className="text-xs text-muted-foreground text-center p-4">No custom models. Create one to begin.</div>}
            </div>
          </div>
        )}

        {/* Main Canvas: Fields */}
        <div className={`flex-1 overflow-y-auto ${isEmbedded ? 'p-6' : 'bg-muted/5 p-8'}`}>
          {activeModel ? (
            <div className={`${isEmbedded ? 'w-full' : 'max-w-4xl mx-auto'} space-y-8`}>
              <div className="flex items-center justify-between border-b pb-4">
                <input 
                  type="text" 
                  value={activeModel.name}
                  onChange={e => !isLocked && setDrafts(prev => prev.map(m => m.id === activeModel.id ? { ...m, name: e.target.value.replace(/[^a-zA-Z0-9]/g, '') } : m))}
                  className={`text-3xl font-bold bg-transparent border-none outline-none focus:ring-0 p-0 hover:bg-muted/50 rounded pointer-events-auto transition-colors ${isLocked ? 'cursor-not-allowed opacity-90' : ''}`}
                  placeholder="ModelName"
                  disabled={isLocked}
                />
                
                <div className="flex items-center gap-3">
                  {!isLocked && (
                    <select
                      className="text-xs bg-muted/30 border border-muted-foreground/20 rounded px-2 py-1.5 focus:border-indigo-500 outline-none max-w-[150px]"
                      value={activeModel.dataSourceId || ""}
                      onChange={e => setDrafts(prev => prev.map(m => m.id === activeModel.id ? { ...m, dataSourceId: e.target.value } : m))}
                    >
                      <option value="">Primary DB (Local)</option>
                      {connections?.filter(c => c.isActive).map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  )}
                  {isLocked && (
                    <span className="text-xs font-bold uppercase tracking-widest bg-slate-100 border border-slate-200 text-slate-500 px-3 py-1.5 rounded-md flex items-center gap-1.5 shadow-sm">
                      <Key className="w-3.5 h-3.5" /> Read Only
                    </span>
                  )}
                  {!isLocked && (
                    <Button variant="outline" size="sm" onClick={handleAddField} className="gap-2 shadow-sm bg-background">
                      <Plus className="w-4 h-4" /> Add Field
                    </Button>
                  )}
                </div>
              </div>

              <div className="bg-card border rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-sm text-left">
                  <thead className="bg-muted text-muted-foreground">
                    <tr>
                      <th className="p-4 font-medium w-48">Field Name</th>
                      <th className="p-4 font-medium w-40">Data Type</th>
                      <th className="p-4 font-medium text-center">Required</th>
                      <th className="p-4 font-medium text-center">Array</th>
                      <th className="p-4 font-medium text-center">Unique</th>
                      <th className="p-4 font-medium">Constraints / Defaults</th>
                      <th className="p-4 font-medium w-16"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {activeModel.fields.map(field => (
                      <tr key={field.id} className="hover:bg-muted/30 transition-colors group">
                        <td className="p-3">
                          <input 
                            value={field.name} 
                            onChange={e => handleUpdateField(field.id, { name: e.target.value.trim() })}
                            disabled={field.isPrimary || isLocked}
                            className={`w-full bg-transparent border rounded px-2 py-1.5 focus:border-indigo-500 outline-none transition-colors ${(field.isPrimary || isLocked) ? 'opacity-50 cursor-not-allowed font-bold bg-muted/20' : 'hover:border-input'}`}
                          />
                        </td>
                         <td className="p-3">
                           <select 
                             className={`w-full bg-background border rounded px-2 py-1.5 focus:border-indigo-500 outline-none ${(field.isPrimary || isLocked) ? 'opacity-50 cursor-not-allowed' : ''}`}
                             value={field.type}
                             onChange={e => handleUpdateField(field.id, { type: e.target.value })}
                             disabled={field.isPrimary || isLocked}
                           >
                              <option value="String">String (Text)</option>
                              <option value="Int">Integer (Num)</option>
                              <option value="Float">Float (Decimal)</option>
                              <option value="Boolean">Boolean</option>
                              <option value="DateTime">Date Time</option>
                              <option value="Json">JSON Object</option>
                              <option value="Relation">Relation Model</option>
                           </select>
                           {field.type === 'Relation' && (
                              <select 
                                value={field.relationTarget || ''}
                                onChange={e => handleUpdateField(field.id, { relationTarget: e.target.value })}
                                disabled={isLocked}
                                className={`mt-1 w-full text-xs font-semibold border rounded px-2 py-1.5 bg-indigo-50/50 text-indigo-700 outline-none focus:border-indigo-500 hover:border-indigo-300 transition-colors shadow-sm ${isLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                              >
                                <option value="" disabled>Select Target Model...</option>
                                <optgroup label="System Models">
                                   {SYSTEM_MODELS.map(sysModel => (
                                     <option key={sysModel} value={sysModel}>{sysModel}</option>
                                   ))}
                                </optgroup>
                                <optgroup label="Dynamic Models">
                                   {drafts.filter(d => d.name).map(draft => (
                                     <option key={draft.id} value={draft.name}>{draft.name}</option>
                                   ))}
                                </optgroup>
                              </select>
                           )}
                        </td>
                        <td className="p-3 text-center">
                          <Checkbox 
                            checked={!field.isOptional} 
                            onCheckedChange={c => handleUpdateField(field.id, { isOptional: !c })} 
                            disabled={field.isPrimary || isLocked} 
                          />
                        </td>
                        <td className="p-3 text-center">
                          <Checkbox 
                            checked={field.isList} 
                            onCheckedChange={c => handleUpdateField(field.id, { isList: !!c })} 
                            disabled={field.isPrimary || isLocked} 
                          />
                        </td>
                        <td className="p-3 text-center">
                          <Checkbox 
                            checked={field.isUnique} 
                            onCheckedChange={c => handleUpdateField(field.id, { isUnique: !!c })} 
                            disabled={field.isPrimary || isLocked} 
                          />
                        </td>
                        <td className="p-3">
                          <div className="flex gap-2">
                             {field.isPrimary && <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-1 rounded uppercase flex items-center gap-1"><Key className="w-3 h-3"/> PK</span>}
                             {field.isUpdatedAt && <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-1 rounded uppercase">@updatedAt</span>}
                             <input 
                               className={`flex-1 bg-background border rounded px-2 py-1 text-xs outline-none focus:border-indigo-500 placeholder:text-muted-foreground/50 min-w-[100px] ${((field.isPrimary && field.defaultValue === 'uuid()') || isLocked) ? 'opacity-50 cursor-not-allowed bg-muted/20' : ''}`}
                               placeholder="Default (e.g. 'uuid()')"
                               value={field.defaultValue || ''}
                               onChange={e => handleUpdateField(field.id, { defaultValue: e.target.value })}
                               disabled={(field.isPrimary && field.defaultValue === 'uuid()') || isLocked}
                             />
                          </div>
                        </td>
                        <td className="p-3 text-right">
                          {(!field.isPrimary && !isLocked) && (
                            <Button variant="ghost" size="icon" onClick={() => handleDeleteField(field.id)} className="text-muted-foreground hover:text-red-500 h-8 w-8 opacity-40 group-hover:opacity-100 transition-opacity">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
              <Building2 className="w-16 h-16 opacity-20 mb-4" />
              <p>Select a model from the sidebar to inspect its architecture.</p>
            </div>
          )}
        </div>
      </div>
    </div>
    </>
  );
}
