import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useBlueprintStore } from '../store/blueprint-store';
import { Card, CardContent, CardHeader, CardTitle, Button, Badge, Input, Textarea } from '@appsimple/ui';
import { ChevronLeft, FileText, Globe, Database, Shield, LayoutTemplate, AlertTriangle, CheckCircle2, Server } from 'lucide-react';
import { useModelData, useCreateRecord, useDataModels } from '../../data-objects/api/data';
import { toast } from 'sonner';
import { MultiReferencePicker } from '../components/editors/multi-reference-picker';
import { ReferencePicker } from '../components/editors/reference-picker';

export function PageEditorPage() {
  const { pageId } = useParams();
  const navigate = useNavigate();
  const store = useBlueprintStore();
  const project = store.project;

  const page = project?.architecture?.pages?.find((p: any) => p.page_id === pageId || p.id === pageId);

  useEffect(() => {
    if (project && !page) {
      navigate('/admin/design-time/architecture');
    }
  }, [project, page, navigate]);

  if (!project || !page) return null;

  // Use either the new page_id or the legacy id
  const idToUpdate = (page.page_id || page.id) as string;

  const { data: runtimePages, isLoading: isRuntimeLoading } = useModelData("page");
  const createPage = useCreateRecord("page");
  const { data: runtimeModels, isLoading: isModelsLoading } = useDataModels();

  const isSynced = runtimePages?.some((rp: any) => rp.slug === (page.slug || page.route_path) || rp.id === idToUpdate);

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-20 pt-6">
      <div className="flex items-center gap-4 border-b pb-4">
        <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => navigate('/admin/design-time/architecture')}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Globe className="w-6 h-6 text-indigo-500" /> Page Planner
          </h1>
          <p className="text-sm text-muted-foreground">Plan and configure the required runtime context and bindings for this future page.</p>
        </div>
      </div>

      <div className="grid grid-cols-[2fr_1fr] gap-6">
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-500" /> Basic Details
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Title</label>
                  <Input value={page.title || page.name || ''} onChange={(e) => store.updatePage(idToUpdate, { title: e.target.value, name: e.target.value })} className="h-8" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Slug / URL Route</label>
                  <Input value={page.slug || page.route_path || ''} onChange={(e) => store.updatePage(idToUpdate, { slug: e.target.value.toLowerCase().replace(/[^a-z0-9-:\\/]/g, '-'), route_path: e.target.value.toLowerCase().replace(/[^a-z0-9-:\\/]/g, '-') })} className="h-8 font-mono text-sm" />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-muted-foreground">Purpose & Context</label>
                <Textarea value={page.purpose || ''} onChange={(e) => store.updatePage(idToUpdate, { purpose: e.target.value })} className="min-h-[80px]" placeholder="Explain what this page is for and what the user accomplishes here..." />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <LayoutTemplate className="w-4 h-4 text-emerald-500" /> Display & Access
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Layout Template</label>
                  <select value={page.component || page.layout_component || 'StandardPage'} onChange={(e) => store.updatePage(idToUpdate, { component: e.target.value, layout_component: e.target.value })} className="w-full h-9 rounded-md border bg-transparent px-3 text-sm">
                    <option value="StandardPage">StandardPage</option>
                    <option value="FormPage">FormPage</option>
                    <option value="DashboardPage">DashboardPage</option>
                    <option value="SplitPage">SplitPage</option>
                    <option value="BlankPage">BlankPage</option>
                      <option value="AdvancedPage">Advanced Custom Builder</option>
                  </select>
                </div>
                
                <div className="space-y-3 pt-2">
                  <div className="flex items-center gap-2">
                    <input 
                      type="checkbox" 
                      checked={page.is_public || false} 
                      onChange={(e) => store.updatePage(idToUpdate, { is_public: e.target.checked })}
                      className="w-4 h-4 rounded border-input"
                    />
                    <label className="text-sm font-medium">Public Access (No Auth Required)</label>
                  </div>
                  
                  {!page.is_public && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold uppercase text-muted-foreground flex items-center gap-1">
                        <Shield className="w-3 h-3" /> Required Roles
                      </label>
                      <Input 
                        value={(page.required_roles || []).join(', ')} 
                        onChange={(e) => store.updatePage(idToUpdate, { required_roles: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} 
                        className="h-8 text-sm" 
                        placeholder="e.g. Sales Rep, Manager (comma separated)"
                      />
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Database className="w-4 h-4 text-blue-500" /> Bindings
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-6">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-muted-foreground">Data Objects</label>
                <p className="text-xs text-muted-foreground pb-2">Select the domain models that provide data to this page.</p>
                <MultiReferencePicker
                  entityType="business_objects"
                  values={page.data_object_refs || []}
                  onChange={(ids) => store.updatePage(idToUpdate, { data_object_refs: ids })}
                  addLabel="Select Data Objects..."
                />
                {(page.data_object_refs?.length > 0) && (
                  <div className="mt-4 space-y-2 border-t pt-4">
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Runtime Database Verification</p>
                    {isModelsLoading ? (
                      <span className="text-xs text-muted-foreground animate-pulse">Checking live models...</span>
                    ) : (
                      page.data_object_refs.map((refId: string) => {
                        const bo = project.architecture?.business_objects?.find((b: any) => b.object_id === refId);
                        if (!bo) return null;
                        
                        const hasRuntimeModel = runtimeModels?.some((m: any) => 
                          (m.name || m.modelName)?.toLowerCase() === bo.name.toLowerCase()
                        );

                        return (
                          <div key={refId} className="flex items-center justify-between p-2 rounded-md border bg-muted/20 text-xs">
                            <span className="font-medium">{bo.name}</span>
                            {hasRuntimeModel ? (
                              <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 gap-1 text-[10px] py-0 h-5">
                                <CheckCircle2 className="w-3 h-3" /> Validated
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20 gap-1 text-[10px] py-0 h-5">
                                <AlertTriangle className="w-3 h-3" /> Missing Live Model
                              </Badge>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-muted-foreground">State Model Binding</label>
                <p className="text-xs text-muted-foreground pb-2">Link this page to a global state machine.</p>
                <ReferencePicker
                  entityType="state_models"
                  value={page.state_model_ref || ''}
                  onChange={(id) => store.updatePage(idToUpdate, { state_model_ref: id || undefined })}
                  placeholder="Select State Model..."
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3 border-b bg-muted/20">
              <CardTitle className="text-sm font-semibold">Metadata & Sync</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="flex flex-col gap-1 border-b pb-4 mb-4">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase">Runtime Sync Status</span>
                {isRuntimeLoading ? (
                  <span className="text-xs text-muted-foreground animate-pulse">Checking status...</span>
                ) : isSynced ? (
                  <Badge variant="outline" className="w-fit bg-emerald-500/10 text-emerald-600 border-emerald-500/20 gap-1 px-2 py-1">
                    <Server className="w-3 h-3" /> Live in Runtime Engine
                  </Badge>
                ) : (
                  <div className="space-y-3">
                    <Badge variant="outline" className="w-fit bg-amber-500/10 text-amber-600 border-amber-500/20 gap-1 px-2 py-1">
                      <AlertTriangle className="w-3 h-3" /> Blueprint Draft Only
                    </Badge>
                    <Button 
                      size="sm" 
                      variant="default" 
                      className="w-full text-xs h-8"
                      onClick={async () => {
                        try {
                          await createPage.mutateAsync({
                            id: idToUpdate,
                            title: page.title || page.name || 'Untitled',
                            slug: page.slug || page.route_path || '/untitled',
                            status: 'DRAFT',
                            component: (page.component || page.layout_component || 'standard').toLowerCase().replace('page', '')
                          });
                          toast.success("Page published to runtime successfully!");
                        } catch (err: any) {
                          toast.error(err.message || "Failed to publish page");
                        }
                      }}
                      disabled={createPage.isPending}
                    >
                      {createPage.isPending ? "Publishing..." : "Publish to Runtime"}
                    </Button>
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase">Page ID</span>
                <span className="font-mono text-xs">{idToUpdate}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase">Application</span>
                <span className="text-sm">{page.applicationId || 'simple-app'}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase">Status</span>
                <Badge variant={page.status === 'PUBLISHED' ? 'default' : 'secondary'} className="w-fit text-[10px]">
                  {page.status || 'DRAFT'}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Note: TraceabilityBadges expects to be rendered where it is exported, we should just let the user see it in the Architecture page, or we could duplicate it here, but it's fine without it for now. */}
        </div>
      </div>
    </div>
  );
}
