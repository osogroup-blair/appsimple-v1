// @ts-nocheck
import { useState } from "react";
import {
  usePlansList,
  useCreatePlan,
  useUpdatePlan,
  useDeletePlan,
  useSetEntitlements,
  type Plan,
  type Entitlement
} from "../api/plans-api";
import {
  Card, CardContent,
  Button, Badge, Input, Label, Textarea,
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
  Switch
} from "@appsimple/ui";
import { CreditCard, Plus, Trash2, Pencil, DollarSign, Crown, Shield, Layers, Package } from "lucide-react";
import { toast } from "sonner";

const TIER_COLORS: Record<number, string> = {
  0: "bg-gray-500/10 text-gray-500 border-gray-500/30",
  1: "bg-blue-500/10 text-blue-600 border-blue-500/30",
  2: "bg-violet-500/10 text-violet-600 border-violet-500/30",
  3: "bg-amber-500/10 text-amber-600 border-amber-500/30",
};

const TIER_ICONS: Record<number, any> = {
  0: Package,
  1: Shield,
  2: Crown,
  3: Layers,
};

const AVAILABLE_MODULES = [
  "core", "portal", "data-objects", "page-builder", "intelligence",
  "theming", "operations", "messaging", "developer-tools", "design-time",
  "settings", "identity"
];

interface PlanFormData {
  name: string;
  tier: number;
  description: string;
  monthlyPrice: string;
  yearlyPrice: string;
  isPublic: boolean;
}

const defaultPlanForm: PlanFormData = {
  name: "", tier: 0, description: "", monthlyPrice: "0", yearlyPrice: "0", isPublic: true
};

export function PlansPage() {
  const { data: plans, isLoading, error } = usePlansList();
  const createPlan = useCreatePlan();
  const updatePlan = useUpdatePlan();
  const deletePlan = useDeletePlan();
  const setEntitlements = useSetEntitlements();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Plan | null>(null);
  const [form, setForm] = useState<PlanFormData>(defaultPlanForm);

  // Entitlement editor
  const [entDialogOpen, setEntDialogOpen] = useState(false);
  const [entPlan, setEntPlan] = useState<Plan | null>(null);
  const [selectedModules, setSelectedModules] = useState<string[]>([]);

  const openCreate = () => { setEditing(null); setForm(defaultPlanForm); setDialogOpen(true); };
  const openEdit = (plan: Plan) => {
    setEditing(plan);
    setForm({
      name: plan.name, tier: plan.tier, description: plan.description || "",
      monthlyPrice: plan.monthlyPrice, yearlyPrice: plan.yearlyPrice, isPublic: plan.isPublic
    });
    setDialogOpen(true);
  };

  const openEntitlements = (plan: Plan) => {
    setEntPlan(plan);
    setSelectedModules(plan.entitlements.map(e => e.moduleId));
    setEntDialogOpen(true);
  };

  const handleSavePlan = async () => {
    try {
      const payload = {
        ...form,
        monthlyPrice: parseFloat(form.monthlyPrice) || 0,
        yearlyPrice: parseFloat(form.yearlyPrice) || 0,
      };
      if (editing) {
        await updatePlan.mutateAsync({ id: editing.id, ...payload });
        toast.success("Plan updated");
      } else {
        await createPlan.mutateAsync(payload);
        toast.success("Plan created");
      }
      setDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleSaveEntitlements = async () => {
    if (!entPlan) return;
    try {
      const entitlements = selectedModules.map(moduleId => ({ moduleId }));
      await setEntitlements.mutateAsync({ planId: entPlan.id, entitlements });
      toast.success("Entitlements updated");
      setEntDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (plan: Plan) => {
    if (!confirm(`Delete plan "${plan.name}"?`)) return;
    try {
      await deletePlan.mutateAsync(plan.id);
      toast.success("Plan deleted");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-violet-500/20 to-purple-500/20 border border-violet-500/20">
            <CreditCard className="w-6 h-6 text-violet-500" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Plans & Entitlements</h1>
            <p className="text-sm text-muted-foreground">
              Define pricing tiers and control which modules each plan unlocks.
            </p>
          </div>
        </div>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="w-4 h-4" /> Create Plan
        </Button>
      </div>

      {/* Plans Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : error ? (
        <Card className="border-destructive/30">
          <CardContent className="p-8 text-center text-destructive">Failed to load plans.</CardContent>
        </Card>
      ) : !plans?.length ? (
        <Card className="border-dashed">
          <CardContent className="p-12 text-center">
            <CreditCard className="w-10 h-10 text-muted-foreground/40 mx-auto mb-4" />
            <p className="text-lg font-semibold">No plans configured</p>
            <p className="text-sm text-muted-foreground mt-1">Create your first plan to enable entitlement-based module access.</p>
            <Button onClick={openCreate} className="mt-4 gap-2" variant="outline">
              <Plus className="w-4 h-4" /> Create First Plan
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map(plan => {
            const TierIcon = TIER_ICONS[plan.tier] || Package;
            return (
              <Card key={plan.id} className="group hover:border-primary/30 transition-colors relative overflow-hidden">
                {/* Tier gradient bar */}
                <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${
                  plan.tier === 0 ? 'from-gray-400 to-gray-500' :
                  plan.tier === 1 ? 'from-blue-400 to-blue-600' :
                  plan.tier === 2 ? 'from-violet-400 to-purple-600' :
                  'from-amber-400 to-orange-500'
                }`} />

                <CardContent className="p-5 pt-6 space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <TierIcon className="w-5 h-5 text-muted-foreground" />
                      <h3 className="text-lg font-bold">{plan.name}</h3>
                    </div>
                    <Badge variant="outline" className={`text-[10px] ${TIER_COLORS[plan.tier]}`}>
                      Tier {plan.tier}
                    </Badge>
                  </div>

                  {plan.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2">{plan.description}</p>
                  )}

                  <div className="flex items-baseline gap-1">
                    <DollarSign className="w-4 h-4 text-muted-foreground" />
                    <span className="text-2xl font-bold">{plan.monthlyPrice}</span>
                    <span className="text-xs text-muted-foreground">/mo</span>
                  </div>

                  {/* Entitlement count */}
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{plan.entitlements.length} module(s)</span>
                    <span>{plan._count?.subscriptions || 0} sub(s)</span>
                  </div>

                  {/* Module pills */}
                  <div className="flex flex-wrap gap-1">
                    {plan.entitlements.slice(0, 5).map(e => (
                      <Badge key={e.moduleId} variant="outline" className="text-[9px] bg-muted/30">
                        {e.moduleId}
                      </Badge>
                    ))}
                    {plan.entitlements.length > 5 && (
                      <Badge variant="outline" className="text-[9px] bg-muted/30">
                        +{plan.entitlements.length - 5}
                      </Badge>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-1">
                    <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={() => openEntitlements(plan)}>
                      <Layers className="w-3 h-3 mr-1" /> Entitlements
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => openEdit(plan)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="hover:text-destructive" onClick={() => handleDelete(plan)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create/Edit Plan Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Plan" : "Create Plan"}</DialogTitle>
            <DialogDescription>{editing ? `Editing "${editing.name}"` : "Define a new pricing tier."}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase text-muted-foreground">Plan Name</Label>
                <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Pro" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase text-muted-foreground">Tier (0-3)</Label>
                <Input type="number" min={0} max={10} value={form.tier} onChange={e => setForm(p => ({ ...p, tier: parseInt(e.target.value) || 0 }))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase text-muted-foreground">Description</Label>
              <Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={2} />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase text-muted-foreground">Monthly ($)</Label>
                <Input type="number" value={form.monthlyPrice} onChange={e => setForm(p => ({ ...p, monthlyPrice: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase text-muted-foreground">Yearly ($)</Label>
                <Input type="number" value={form.yearlyPrice} onChange={e => setForm(p => ({ ...p, yearlyPrice: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase text-muted-foreground">Public</Label>
                <div className="flex items-center gap-2 h-10">
                  <Switch checked={form.isPublic} onCheckedChange={v => setForm(p => ({ ...p, isPublic: v }))} />
                  <span className="text-sm text-muted-foreground">{form.isPublic ? "Yes" : "No"}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSavePlan} disabled={!form.name || createPlan.isPending || updatePlan.isPending}>
              {editing ? "Save" : "Create Plan"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Entitlement Editor Dialog */}
      <Dialog open={entDialogOpen} onOpenChange={setEntDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-violet-500" />
              Entitlements for "{entPlan?.name}"
            </DialogTitle>
            <DialogDescription>Select which modules this plan grants access to.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            {AVAILABLE_MODULES.map(moduleId => (
              <label
                key={moduleId}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border cursor-pointer transition-colors ${
                  selectedModules.includes(moduleId)
                    ? "bg-primary/5 border-primary/30"
                    : "bg-muted/20 border-border hover:bg-muted/40"
                }`}
              >
                <input
                  type="checkbox"
                  checked={selectedModules.includes(moduleId)}
                  onChange={() => {
                    setSelectedModules(prev =>
                      prev.includes(moduleId) ? prev.filter(m => m !== moduleId) : [...prev, moduleId]
                    );
                  }}
                  className="accent-primary w-4 h-4"
                />
                <span className="font-mono text-sm">{moduleId}</span>
              </label>
            ))}
          </div>
          <div className="flex justify-between pt-2">
            <div className="text-xs text-muted-foreground">
              {selectedModules.length} module(s) selected
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setEntDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveEntitlements} disabled={setEntitlements.isPending}>
                Save Entitlements
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
