// @ts-nocheck
import { useState, useMemo } from "react";
import {
  usePageAccessRulesList,
  useAdminRolesList,
  useSetPageAccessRules,
  useDeletePageAccessRule,
  type PageAccessRule,
  type RoleInfo
} from "../api/page-access-api";
import {
  Card, CardContent,
  Button, Badge, Label,
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from "@appsimple/ui";
import { ShieldCheck, Plus, Trash2, Lock, EyeOff, Check, Filter } from "lucide-react";
import { toast } from "sonner";

const AVAILABLE_PAGES: Record<string, string[]> = {
  core: ["dashboard"],
  "data-objects": ["data-objects", "forms"],
  "page-builder": ["pages", "navigation"],
  intelligence: ["chatbots", "agents", "workflows", "skills", "tools", "knowledge", "settings", "logs", "actions", "pages"],
  theming: ["brand", "components"],
  operations: ["health", "support", "logs", "ai-validation"],
  messaging: ["email-templates", "in-app-alerts"],
  "developer-tools": ["api", "studio", "integrations"],
  "design-time": ["architecture", "strategy", "solution-intent", "explorer", "flow-modeler", "value-streams", "objects", "requirements", "io"],
  settings: ["general", "authentication", "applications"],
  identity: ["users", "iam", "tenants"],
  "platform-services": ["logs", "notifications"],
  "platform-governance": ["flags", "plans", "subscriptions", "billing", "access"],
};

const ACCESS_OPTIONS = [
  { value: "ALLOW", label: "Allow", icon: Check, color: "text-green-500 bg-green-500/10 border-green-500/30" },
  { value: "DENY", label: "Deny", icon: Lock, color: "text-red-500 bg-red-500/10 border-red-500/30" },
  { value: "HIDDEN", label: "Hidden", icon: EyeOff, color: "text-gray-500 bg-gray-500/10 border-gray-500/30" },
];

export function PageAccessPage() {
  const [selectedRole, setSelectedRole] = useState<string>("");
  const { data: roles, isLoading: rolesLoading } = useAdminRolesList();
  const { data: rules, isLoading: rulesLoading } = usePageAccessRulesList(selectedRole || undefined);
  const setRules = useSetPageAccessRules();
  const deleteRule = useDeletePageAccessRule();

  // Build local state for editing
  const [editorOpen, setEditorOpen] = useState(false);
  const [editRules, setEditRules] = useState<Record<string, Record<string, string>>>({});

  const openEditor = () => {
    if (!selectedRole) return;
    // Build from existing rules
    const map: Record<string, Record<string, string>> = {};
    if (rules) {
      for (const r of rules) {
        if (!map[r.moduleId]) map[r.moduleId] = {};
        map[r.moduleId][r.pageId] = r.access;
      }
    }
    setEditRules(map);
    setEditorOpen(true);
  };

  const toggleRule = (moduleId: string, pageId: string) => {
    setEditRules(prev => {
      const mod = { ...prev[moduleId] } || {};
      const current = mod[pageId] || "ALLOW";
      const cycle = ["ALLOW", "DENY", "HIDDEN"];
      const nextIdx = (cycle.indexOf(current) + 1) % cycle.length;
      mod[pageId] = cycle[nextIdx];
      return { ...prev, [moduleId]: mod };
    });
  };

  const saveRules = async () => {
    if (!selectedRole) return;
    try {
      const flatRules: any[] = [];
      for (const [moduleId, pages] of Object.entries(editRules)) {
        for (const [pageId, access] of Object.entries(pages)) {
          if (access !== "ALLOW") { // Only store DENY/HIDDEN rules
            flatRules.push({ moduleId, pageId, access });
          }
        }
      }
      await setRules.mutateAsync({ roleId: selectedRole, rules: flatRules });
      toast.success("Page access rules saved");
      setEditorOpen(false);
    } catch {
      toast.error("Failed to save rules");
    }
  };

  const selectedRoleName = roles?.find(r => r.id === selectedRole)?.name;

  // Stats
  const denyCount = rules?.filter(r => r.access === "DENY").length || 0;
  const hiddenCount = rules?.filter(r => r.access === "HIDDEN").length || 0;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-rose-500/20 to-pink-500/20 border border-rose-500/20">
            <ShieldCheck className="w-6 h-6 text-rose-500" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Page Access Control</h1>
            <p className="text-sm text-muted-foreground">
              Define granular page-level access rules per role. Controls nav visibility and route access.
            </p>
          </div>
        </div>
      </div>

      {/* Role Selector */}
      <Card>
        <CardContent className="p-4 flex items-center gap-4">
          <Filter className="w-5 h-5 text-muted-foreground" />
          <div className="flex-1">
            <Label className="text-xs font-semibold uppercase text-muted-foreground">Select Role</Label>
            <Select value={selectedRole} onValueChange={setSelectedRole}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Choose a role to manage" />
              </SelectTrigger>
              <SelectContent>
                {roles?.map(role => (
                  <SelectItem key={role.id} value={role.id}>
                    {role.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {selectedRole && (
            <Button onClick={openEditor} className="gap-2 mt-5">
              <Plus className="w-4 h-4" /> Edit Rules
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Stats */}
      {selectedRole && (
        <div className="grid grid-cols-3 gap-4">
          <Card className="bg-card/50">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold">{rules?.length || 0}</p>
              <p className="text-xs text-muted-foreground">Total Rules</p>
            </CardContent>
          </Card>
          <Card className="bg-card/50">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-red-500">{denyCount}</p>
              <p className="text-xs text-muted-foreground">Denied Pages</p>
            </CardContent>
          </Card>
          <Card className="bg-card/50">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-gray-500">{hiddenCount}</p>
              <p className="text-xs text-muted-foreground">Hidden Pages</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Current Rules List */}
      {selectedRole && (
        <Card>
          <CardContent className="p-5">
            <h3 className="text-lg font-semibold mb-4">
              Active Rules for "{selectedRoleName}"
            </h3>
            {rulesLoading ? (
              <div className="flex justify-center py-8">
                <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : !rules?.length ? (
              <div className="text-sm text-muted-foreground text-center py-8">
                No page restrictions — role has full access to all pages. Click "Edit Rules" to add restrictions.
              </div>
            ) : (
              <div className="space-y-2">
                {rules.map(rule => {
                  const opt = ACCESS_OPTIONS.find(a => a.value === rule.access) || ACCESS_OPTIONS[0];
                  const Icon = opt.icon;
                  return (
                    <div key={rule.id} className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-muted/10 border border-border/50 group">
                      <div className="flex items-center gap-3">
                        <Icon className={`w-4 h-4 ${opt.color.split(' ')[0]}`} />
                        <div>
                          <span className="text-sm font-medium font-mono">{rule.moduleId}</span>
                          <span className="text-muted-foreground mx-1">/</span>
                          <span className="text-sm font-mono">{rule.pageId}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={`text-[9px] ${opt.color}`}>
                          {rule.access}
                        </Badge>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="opacity-0 group-hover:opacity-100 hover:text-destructive"
                          onClick={async () => {
                            await deleteRule.mutateAsync(rule.id);
                            toast.success("Rule removed");
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Rule Matrix Editor Dialog */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-rose-500" />
              Page Access Matrix — {selectedRoleName}
            </DialogTitle>
            <DialogDescription>
              Click on a page to cycle through access levels: Allow → Deny → Hidden.
              Only DENY and HIDDEN rules are stored.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {Object.entries(AVAILABLE_PAGES).map(([moduleId, pages]) => (
              <div key={moduleId} className="space-y-1.5">
                <div className="text-xs font-semibold uppercase text-muted-foreground tracking-wider">
                  {moduleId}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {pages.map(pageId => {
                    const access = editRules[moduleId]?.[pageId] || "ALLOW";
                    const opt = ACCESS_OPTIONS.find(a => a.value === access) || ACCESS_OPTIONS[0];
                    const Icon = opt.icon;
                    return (
                      <button
                        key={pageId}
                        onClick={() => toggleRule(moduleId, pageId)}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-mono transition-all cursor-pointer ${opt.color}`}
                      >
                        <Icon className="w-3 h-3" />
                        {pageId}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center pt-4 border-t">
            <div className="text-xs text-muted-foreground">
              DENY/HIDDEN rules will be saved. ALLOW = unrestricted (default).
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setEditorOpen(false)}>Cancel</Button>
              <Button onClick={saveRules} disabled={setRules.isPending}>
                Save Rules
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
