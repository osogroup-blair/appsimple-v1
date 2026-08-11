// @ts-nocheck
import { useState } from "react";
import {
  useFeatureFlagsList,
  useCreateFlag,
  useUpdateFlag,
  useDeleteFlag,
  type FeatureFlag
} from "../api/platform-features-api";
import {
  Card, CardHeader, CardTitle, CardDescription, CardContent,
  Button, Badge, Input, Label, Textarea, Select, SelectTrigger,
  SelectValue, SelectContent, SelectItem,
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
  Switch
} from "@appsimple/ui";
import { Flag, Plus, Trash2, Pencil, Search, ToggleLeft, Zap, Target, Clock, Tag } from "lucide-react";
import { toast } from "sonner";

const SCOPE_COLORS: Record<string, string> = {
  GLOBAL: "bg-blue-500/10 text-blue-600 border-blue-500/30",
  APP: "bg-purple-500/10 text-purple-600 border-purple-500/30",
  TENANT: "bg-amber-500/10 text-amber-600 border-amber-500/30",
  USER: "bg-green-500/10 text-green-600 border-green-500/30",
};

const TAG_COLORS: Record<string, string> = {
  beta: "bg-violet-500/10 text-violet-600 border-violet-500/30",
  experiment: "bg-pink-500/10 text-pink-600 border-pink-500/30",
  "kill-switch": "bg-red-500/10 text-red-600 border-red-500/30",
};

interface FlagFormData {
  key: string;
  name: string;
  description: string;
  scope: "GLOBAL" | "APP" | "TENANT" | "USER";
  enabled: boolean;
  rolloutPercent: number;
  tags: string[];
  moduleId: string;
  pageId: string;
  targetAppIds: string;
  targetTenantIds: string;
  targetUserIds: string;
}

const defaultForm: FlagFormData = {
  key: "",
  name: "",
  description: "",
  scope: "GLOBAL",
  enabled: false,
  rolloutPercent: 100,
  tags: [],
  moduleId: "",
  pageId: "",
  targetAppIds: "",
  targetTenantIds: "",
  targetUserIds: "",
};

export function FeatureFlagsPage() {
  const { data: flags, isLoading, error } = useFeatureFlagsList();
  const createFlag = useCreateFlag();
  const updateFlag = useUpdateFlag();
  const deleteFlag = useDeleteFlag();

  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<FeatureFlag | null>(null);
  const [form, setForm] = useState<FlagFormData>(defaultForm);

  const openCreate = () => {
    setEditing(null);
    setForm(defaultForm);
    setDialogOpen(true);
  };

  const openEdit = (flag: FeatureFlag) => {
    setEditing(flag);
    setForm({
      key: flag.key,
      name: flag.name,
      description: flag.description || "",
      scope: flag.scope,
      enabled: flag.enabled,
      rolloutPercent: flag.rolloutPercent,
      tags: flag.tags,
      moduleId: flag.moduleId || "",
      pageId: flag.pageId || "",
      targetAppIds: flag.targetAppIds.join(", "),
      targetTenantIds: flag.targetTenantIds.join(", "),
      targetUserIds: flag.targetUserIds.join(", "),
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      const payload: any = {
        key: form.key,
        name: form.name,
        description: form.description || null,
        scope: form.scope,
        enabled: form.enabled,
        rolloutPercent: form.rolloutPercent,
        tags: form.tags,
        moduleId: form.moduleId || null,
        pageId: form.pageId || null,
        targetAppIds: form.targetAppIds ? form.targetAppIds.split(",").map(s => s.trim()).filter(Boolean) : [],
        targetTenantIds: form.targetTenantIds ? form.targetTenantIds.split(",").map(s => s.trim()).filter(Boolean) : [],
        targetUserIds: form.targetUserIds ? form.targetUserIds.split(",").map(s => s.trim()).filter(Boolean) : [],
      };

      if (editing) {
        await updateFlag.mutateAsync({ id: editing.id, ...payload });
        toast.success("Flag updated successfully");
      } else {
        await createFlag.mutateAsync(payload);
        toast.success("Flag created successfully");
      }
      setDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to save flag");
    }
  };

  const handleToggle = async (flag: FeatureFlag) => {
    try {
      await updateFlag.mutateAsync({ id: flag.id, enabled: !flag.enabled });
      toast.success(`Flag "${flag.key}" ${!flag.enabled ? 'enabled' : 'disabled'}`);
    } catch {
      toast.error("Failed to toggle flag");
    }
  };

  const handleDelete = async (flag: FeatureFlag) => {
    if (!confirm(`Delete flag "${flag.key}"? This action cannot be undone.`)) return;
    try {
      await deleteFlag.mutateAsync(flag.id);
      toast.success("Flag deleted");
    } catch {
      toast.error("Failed to delete flag");
    }
  };

  const filtered = flags?.filter(f =>
    f.key.toLowerCase().includes(search.toLowerCase()) ||
    f.name.toLowerCase().includes(search.toLowerCase()) ||
    f.tags.some(t => t.toLowerCase().includes(search.toLowerCase()))
  ) ?? [];

  const tagOptions = ["beta", "experiment", "kill-switch", "rollout", "internal"];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-500/20">
            <Flag className="w-6 h-6 text-indigo-500" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Feature Flags</h1>
            <p className="text-sm text-muted-foreground">
              Control feature visibility across the platform with scope-based targeting and gradual rollouts.
            </p>
          </div>
        </div>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="w-4 h-4" /> Create Flag
        </Button>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Total Flags", value: flags?.length ?? 0, icon: Flag, color: "text-blue-500" },
          { label: "Active", value: flags?.filter(f => f.enabled).length ?? 0, icon: Zap, color: "text-green-500" },
          { label: "Beta Tags", value: flags?.filter(f => f.tags.includes("beta")).length ?? 0, icon: Tag, color: "text-violet-500" },
          { label: "Kill Switches", value: flags?.filter(f => f.tags.includes("kill-switch")).length ?? 0, icon: ToggleLeft, color: "text-red-500" },
        ].map(stat => (
          <Card key={stat.label} className="bg-card/50 border-border/50">
            <CardContent className="p-4 flex items-center gap-3">
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
              <div>
                <p className="text-2xl font-bold">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search flags by key, name, or tag..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Flags List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : error ? (
        <Card className="border-destructive/30">
          <CardContent className="p-8 text-center text-destructive">
            Failed to load feature flags. Is the API Gateway running?
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-12 text-center">
            <Flag className="w-10 h-10 text-muted-foreground/40 mx-auto mb-4" />
            <p className="text-lg font-semibold">No feature flags yet</p>
            <p className="text-sm text-muted-foreground mt-1">Create your first flag to control feature visibility across the platform.</p>
            <Button onClick={openCreate} className="mt-4 gap-2" variant="outline">
              <Plus className="w-4 h-4" /> Create First Flag
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map(flag => (
            <Card key={flag.id} className="group hover:border-primary/30 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    {/* Toggle */}
                    <Switch
                      checked={flag.enabled}
                      onCheckedChange={() => handleToggle(flag)}
                    />

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-semibold">{flag.key}</span>
                        <Badge variant="outline" className={`text-[10px] ${SCOPE_COLORS[flag.scope]}`}>
                          {flag.scope}
                        </Badge>
                        {flag.rolloutPercent < 100 && (
                          <Badge variant="outline" className="text-[10px] bg-orange-500/10 text-orange-600 border-orange-500/30">
                            {flag.rolloutPercent}% rollout
                          </Badge>
                        )}
                        {flag.moduleId && (
                          <Badge variant="outline" className="text-[10px] bg-cyan-500/10 text-cyan-600 border-cyan-500/30">
                            module: {flag.moduleId}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5 truncate">
                        {flag.name}{flag.description ? ` — ${flag.description}` : ''}
                      </p>
                      {flag.tags.length > 0 && (
                        <div className="flex gap-1 mt-1.5">
                          {flag.tags.map(tag => (
                            <Badge key={tag} variant="outline" className={`text-[9px] ${TAG_COLORS[tag] || "bg-muted text-muted-foreground border-border"}`}>
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(flag)} title="Edit flag">
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(flag)} className="hover:text-destructive" title="Delete flag">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Flag className="w-5 h-5 text-indigo-500" />
              {editing ? "Edit Feature Flag" : "Create Feature Flag"}
            </DialogTitle>
            <DialogDescription>
              {editing ? `Editing "${editing.key}"` : "Define a new feature flag with targeting and rollout controls."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            {/* Key + Name */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Flag Key</Label>
                <Input
                  placeholder="beta-ai-chat"
                  value={form.key}
                  onChange={e => setForm(p => ({ ...p, key: e.target.value }))}
                  className="font-mono"
                  disabled={!!editing}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Display Name</Label>
                <Input
                  placeholder="Beta AI Chat"
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</Label>
              <Textarea
                placeholder="What does this flag control?"
                value={form.description}
                onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                rows={2}
              />
            </div>

            {/* Scope + Enable + Rollout */}
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Scope</Label>
                <Select value={form.scope} onValueChange={v => setForm(p => ({ ...p, scope: v as any }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GLOBAL">Global</SelectItem>
                    <SelectItem value="APP">App-Specific</SelectItem>
                    <SelectItem value="TENANT">Tenant-Specific</SelectItem>
                    <SelectItem value="USER">User-Specific</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Enabled</Label>
                <div className="flex items-center gap-2 h-10">
                  <Switch checked={form.enabled} onCheckedChange={v => setForm(p => ({ ...p, enabled: v }))} />
                  <span className="text-sm text-muted-foreground">{form.enabled ? "On" : "Off"}</span>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Rollout %</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={form.rolloutPercent}
                  onChange={e => setForm(p => ({ ...p, rolloutPercent: parseInt(e.target.value) || 0 }))}
                />
              </div>
            </div>

            {/* Targeting */}
            {form.scope !== "GLOBAL" && (
              <div className="p-4 bg-muted/30 border rounded-lg space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Target className="w-4 h-4 text-amber-500" /> Targeting
                </div>
                {(form.scope === "APP" || form.scope === "GLOBAL") && (
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Target App IDs (comma-separated)</Label>
                    <Input
                      placeholder="spoke-template"
                      value={form.targetAppIds}
                      onChange={e => setForm(p => ({ ...p, targetAppIds: e.target.value }))}
                      className="font-mono text-xs"
                    />
                  </div>
                )}
                {form.scope === "TENANT" && (
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Target Tenant IDs (comma-separated)</Label>
                    <Input
                      placeholder="tenant-uuid-1, tenant-uuid-2"
                      value={form.targetTenantIds}
                      onChange={e => setForm(p => ({ ...p, targetTenantIds: e.target.value }))}
                      className="font-mono text-xs"
                    />
                  </div>
                )}
                {form.scope === "USER" && (
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Target User IDs (comma-separated)</Label>
                    <Input
                      placeholder="user-uuid-1, user-uuid-2"
                      value={form.targetUserIds}
                      onChange={e => setForm(p => ({ ...p, targetUserIds: e.target.value }))}
                      className="font-mono text-xs"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Module / Page linking */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Module Link (Optional)</Label>
                <Input
                  placeholder="intelligence"
                  value={form.moduleId}
                  onChange={e => setForm(p => ({ ...p, moduleId: e.target.value }))}
                  className="font-mono text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Page Link (Optional)</Label>
                <Input
                  placeholder="agents"
                  value={form.pageId}
                  onChange={e => setForm(p => ({ ...p, pageId: e.target.value }))}
                  className="font-mono text-sm"
                />
              </div>
            </div>

            {/* Tags */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Tags</Label>
              <div className="flex flex-wrap gap-2">
                {tagOptions.map(tag => (
                  <button
                    key={tag}
                    onClick={() => setForm(p => ({
                      ...p,
                      tags: p.tags.includes(tag) ? p.tags.filter(t => t !== tag) : [...p.tags, tag]
                    }))}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      form.tags.includes(tag)
                        ? TAG_COLORS[tag] || "bg-primary/10 text-primary border-primary/30"
                        : "bg-muted/30 text-muted-foreground border-border hover:bg-muted/60"
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={handleSave}
              disabled={!form.key || !form.name || createFlag.isPending || updateFlag.isPending}
            >
              {editing ? "Save Changes" : "Create Flag"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
