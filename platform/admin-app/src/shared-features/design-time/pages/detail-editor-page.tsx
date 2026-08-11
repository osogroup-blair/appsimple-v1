import { useState, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useBlueprintStore } from "../store/blueprint-store";
import { Button, Input, Card, CardContent, CardHeader, CardTitle, Textarea, Badge } from '@appsimple/ui';
import { ArrowLeft, Save, Plus, Trash2, Shield, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { generateId } from "../utils/id-generator";
import type { AcceptanceCriteria, L3Detail } from "../types/design-time-project";

export function DetailEditorPage() {
  const { detailId } = useParams<{ detailId?: string }>();
  const navigate = useNavigate();
  const project = useBlueprintStore(s => s.project);
  const store = useBlueprintStore();

  const { detail, updateFn } = useMemo(() => {
    if (!project || !detailId) return { detail: null, type: null, updateFn: null };
    const si = project.strategy.details;
    let found: L3Detail | undefined;
    let t: string | null = null;
    let fn: Function | null = null;

    if ((found = si.user_stories.find(x => x.detail_id === detailId))) {
      t = 'user_stories'; fn = store.updateL3UserStory;
    } else if ((found = si.agent_tools.find(x => x.detail_id === detailId))) {
      t = 'agent_tools'; fn = store.updateL3AgentTool;
    } else if ((found = si.workflow_actions.find(x => x.detail_id === detailId))) {
      t = 'workflow_actions'; fn = store.updateL3WorkflowAction;
    } else if ((found = si.specs.find(x => x.detail_id === detailId))) {
      t = 'specs'; fn = store.updateL3Endpoint;
    } else if ((found = si.configurations.find(x => x.detail_id === detailId))) {
      t = 'configurations'; fn = store.updateL3ConfigStep;
    }

    return { detail: found || null, type: t, updateFn: fn };
  }, [project, detailId, store]);

  // Form State
  const [formData, setFormData] = useState<any>(detail || {});
  const [isSaving, setIsSaving] = useState(false);

  // If not found
  if (!project) return null;
  if (!detailId || !detail || !updateFn) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <AlertCircle className="w-12 h-12 text-muted-foreground" />
        <h2 className="text-xl font-bold">Detail Not Found</h2>
        <p className="text-muted-foreground text-sm">The requested L3 detail could not be found.</p>
        <Button variant="outline" asChild><Link to="/admin/design-time/solution-intent">Return to Solution Intent</Link></Button>
      </div>
    );
  }

  const handleSave = async () => {
    setIsSaving(true);
    try {
      updateFn(detailId, formData);
      toast.success("Detail saved successfully");
    } catch (err) {
      toast.error("Failed to save detail");
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateField = (field: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
  };

  // Acceptance Criteria Management
  const addAc = () => {
    const newAc: AcceptanceCriteria = {
      ac_id: generateId('AC'),
      given: '',
      when: '',
      then: '',
      status: 'Not Tested',
      test_type: 'UAT',
      validation_method: 'Manual',
      owner: 'Engineer'
    };
    handleUpdateField('acceptance_criteria', [...(formData.acceptance_criteria || []), newAc]);
  };

  const updateAc = (idx: number, updates: Partial<AcceptanceCriteria>) => {
    const list = [...(formData.acceptance_criteria || [])];
    list[idx] = { ...list[idx], ...updates };
    handleUpdateField('acceptance_criteria', list);
  };

  const removeAc = (idx: number) => {
    const list = [...(formData.acceptance_criteria || [])];
    list.splice(idx, 1);
    handleUpdateField('acceptance_criteria', list);
  };

  // Render Domain-Specific Fields
  const renderDomainFields = () => {
    switch (formData.domain) {
      case 'Experience':
        return (
          <>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">User Group</label>
              <Input value={formData.user_group || ''} onChange={e => handleUpdateField('user_group', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Priority</label>
              <select 
                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                value={formData.priority || 'Should'}
                onChange={e => handleUpdateField('priority', e.target.value)}
              >
                <option value="Must">Must</option>
                <option value="Should">Should</option>
                <option value="Could">Could</option>
                <option value="Wont">Wont</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</label>
              <select 
                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                value={formData.status || 'Planned'}
                onChange={e => handleUpdateField('status', e.target.value)}
              >
                <option value="Planned">Planned</option>
                <option value="In Progress">In Progress</option>
                <option value="Done">Done</option>
                <option value="Blocked">Blocked</option>
                <option value="Deprecated">Deprecated</option>
              </select>
            </div>
          </>
        );
      case 'Agent':
        return (
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Fallback Action</label>
            <Input value={formData.fallback_action || ''} onChange={e => handleUpdateField('fallback_action', e.target.value)} />
          </div>
        );
      case 'Integration':
        return (
          <>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Action</label>
              <Input value={formData.action || ''} onChange={e => handleUpdateField('action', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">URL</label>
              <Input value={formData.url || ''} onChange={e => handleUpdateField('url', e.target.value)} />
            </div>
          </>
        );
      case 'Foundation':
        return (
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">System Target</label>
            <Input value={formData.system || ''} onChange={e => handleUpdateField('system', e.target.value)} />
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-6 pb-24 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* ── Header ───────────────────────────────────────── */}
      <div className="flex items-center justify-between border-b pb-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge className="bg-indigo-500 text-white font-mono uppercase tracking-widest">{formData.domain} Detail</Badge>
              <Badge variant="outline" className="font-mono">{detailId}</Badge>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">{formData.name}</h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => navigate(-1)}>Cancel</Button>
          <Button onClick={handleSave} disabled={isSaving} className="gap-2 bg-indigo-600 hover:bg-indigo-700">
            <Save className="w-4 h-4" /> Save Changes
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* ── Left Column: Core Fields ───────────────────── */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="border shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Core Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Name</label>
                <Input value={formData.name || ''} onChange={e => handleUpdateField('name', e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</label>
                <Textarea value={formData.description || ''} onChange={e => handleUpdateField('description', e.target.value)} className="min-h-[100px]" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Complexity</label>
                  <select 
                    className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    value={formData.complexity || 'Medium'}
                    onChange={e => handleUpdateField('complexity', e.target.value)}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Effort</label>
                  <select 
                    className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    value={formData.effort || 'S'}
                    onChange={e => handleUpdateField('effort', e.target.value)}
                  >
                    <option value="XS">XS</option>
                    <option value="S">S</option>
                    <option value="M">M</option>
                    <option value="L">L</option>
                    <option value="XL">XL</option>
                  </select>
                </div>
              </div>

              {renderDomainFields()}
            </CardContent>
          </Card>
        </div>

        {/* ── Right Column: Acceptance Criteria ──────────── */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between border-b pb-4 mb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Shield className="w-5 h-5 text-emerald-500" />
                Acceptance Criteria
                <Badge variant="secondary" className="ml-2">{formData.acceptance_criteria?.length || 0}</Badge>
              </CardTitle>
              <Button onClick={addAc} size="sm" variant="outline" className="gap-2">
                <Plus className="w-4 h-4" /> Add AC
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {!formData.acceptance_criteria?.length ? (
                <div className="text-center py-8 border-2 border-dashed rounded-lg">
                  <p className="text-muted-foreground text-sm">No acceptance criteria defined.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {formData.acceptance_criteria.map((ac: AcceptanceCriteria, idx: number) => (
                    <Card key={ac.ac_id} className="border shadow-none bg-muted/20">
                      <CardContent className="p-4 space-y-4">
                        <div className="flex items-center justify-between border-b border-border/50 pb-2">
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-xs text-muted-foreground">{ac.ac_id}</span>
                            <select 
                              className="h-7 text-xs rounded border border-input bg-background px-2"
                              value={ac.status || 'Not Tested'}
                              onChange={e => updateAc(idx, { status: e.target.value as any })}
                            >
                              <option value="Pass">Pass</option>
                              <option value="Fail">Fail</option>
                              <option value="Not Tested">Not Tested</option>
                            </select>
                            <select 
                              className="h-7 text-xs rounded border border-input bg-background px-2"
                              value={ac.test_type || 'UAT'}
                              onChange={e => updateAc(idx, { test_type: e.target.value as any })}
                            >
                              <option value="Unit">Unit</option>
                              <option value="Integration">Integration</option>
                              <option value="E2E">E2E</option>
                              <option value="UAT">UAT</option>
                            </select>
                          </div>
                          <Button variant="ghost" size="icon" onClick={() => removeAc(idx)} className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="w-16 text-xs font-bold text-emerald-500 uppercase">Given</span>
                            <Input value={ac.given} onChange={e => updateAc(idx, { given: e.target.value })} className="h-8 text-sm" placeholder="the system is in a specific state..." />
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-16 text-xs font-bold text-blue-500 uppercase">When</span>
                            <Input value={ac.when} onChange={e => updateAc(idx, { when: e.target.value })} className="h-8 text-sm" placeholder="the user takes an action..." />
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-16 text-xs font-bold text-amber-500 uppercase">Then</span>
                            <Input value={ac.then} onChange={e => updateAc(idx, { then: e.target.value })} className="h-8 text-sm" placeholder="this specific outcome occurs..." />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
