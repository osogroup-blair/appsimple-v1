// @ts-nocheck
import { useState } from "react";
import {
  useSubscriptionsList,
  useCreateSubscription,
  useUpdateSubscription,
  usePlansList,
  type Subscription
} from "../api/plans-api";
import {
  Card, CardContent,
  Button, Badge, Input,
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
  Label
} from "@appsimple/ui";
import { Receipt, Plus, ArrowUpDown, Building2 } from "lucide-react";
import { toast } from "sonner";

// Fetch tenants from admin endpoint
function useTenantsList() {
  const { useQuery } = require("@tanstack/react-query");
  return useQuery({
    queryKey: ["tenants-list"],
    queryFn: async () => {
      const token = localStorage.getItem("admin-token") || localStorage.getItem("auth_token");
      const res = await fetch("/api/admin/tenants", {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-tenant-source": "admin-app",
        },
      });
      if (!res.ok) return [];
      const data = await res.json();
      return data.data || [];
    },
  });
}

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-green-500/10 text-green-600 border-green-500/30",
  PAST_DUE: "bg-red-500/10 text-red-600 border-red-500/30",
  CANCELED: "bg-gray-500/10 text-gray-500 border-gray-500/30",
  TRIALING: "bg-blue-500/10 text-blue-600 border-blue-500/30",
  PAUSED: "bg-amber-500/10 text-amber-600 border-amber-500/30",
};

export function SubscriptionsPage() {
  const { data: subscriptions, isLoading } = useSubscriptionsList();
  const { data: plans } = usePlansList();
  const { data: tenants } = useTenantsList();
  const createSub = useCreateSubscription();
  const updateSub = useUpdateSubscription();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ tenantId: "", planId: "", status: "ACTIVE" });

  const openAssign = () => {
    setForm({ tenantId: "", planId: "", status: "ACTIVE" });
    setDialogOpen(true);
  };

  const handleAssign = async () => {
    try {
      await createSub.mutateAsync(form);
      toast.success("Subscription assigned");
      setDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleChangePlan = async (sub: Subscription, planId: string) => {
    try {
      await updateSub.mutateAsync({ tenantId: sub.tenantId, planId });
      toast.success("Plan changed");
    } catch {
      toast.error("Failed to change plan");
    }
  };

  const handleChangeStatus = async (sub: Subscription, status: string) => {
    try {
      await updateSub.mutateAsync({ tenantId: sub.tenantId, status });
      toast.success("Status updated");
    } catch {
      toast.error("Failed to update status");
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 border border-green-500/20">
            <Receipt className="w-6 h-6 text-green-500" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Tenant Subscriptions</h1>
            <p className="text-sm text-muted-foreground">
              Manage which plan each tenant is subscribed to.
            </p>
          </div>
        </div>
        <Button onClick={openAssign} className="gap-2">
          <Plus className="w-4 h-4" /> Assign Plan
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Total", value: subscriptions?.length ?? 0, color: "text-blue-500" },
          { label: "Active", value: subscriptions?.filter(s => s.status === "ACTIVE").length ?? 0, color: "text-green-500" },
          { label: "Trialing", value: subscriptions?.filter(s => s.status === "TRIALING").length ?? 0, color: "text-violet-500" },
          { label: "Past Due", value: subscriptions?.filter(s => s.status === "PAST_DUE").length ?? 0, color: "text-red-500" },
        ].map(s => (
          <Card key={s.label} className="bg-card/50 border-border/50">
            <CardContent className="p-4 flex items-center gap-3">
              <Receipt className={`w-5 h-5 ${s.color}`} />
              <div>
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Subscriptions Table */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !subscriptions?.length ? (
        <Card className="border-dashed">
          <CardContent className="p-12 text-center">
            <Receipt className="w-10 h-10 text-muted-foreground/40 mx-auto mb-4" />
            <p className="text-lg font-semibold">No subscriptions yet</p>
            <p className="text-sm text-muted-foreground mt-1">Assign a plan to a tenant to enable entitlement-based access.</p>
            <Button onClick={openAssign} className="mt-4 gap-2" variant="outline">
              <Plus className="w-4 h-4" /> Assign First Plan
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {subscriptions.map(sub => (
            <Card key={sub.id} className="group hover:border-primary/30 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <Building2 className="w-5 h-5 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{sub.tenant.name}</span>
                        <Badge variant="outline" className={`text-[10px] ${STATUS_COLORS[sub.status]}`}>
                          {sub.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                        <span>Plan: <strong>{sub.plan.name}</strong> (Tier {sub.plan.tier})</span>
                        {sub.providerType && <span>• {sub.providerType}</span>}
                      </div>
                    </div>
                  </div>

                  {/* Inline plan changer */}
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Select value={sub.planId} onValueChange={v => handleChangePlan(sub, v)}>
                      <SelectTrigger className="w-[140px] h-8 text-xs">
                        <SelectValue placeholder="Change plan" />
                      </SelectTrigger>
                      <SelectContent>
                        {plans?.map(p => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name} (T{p.tier})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={sub.status} onValueChange={v => handleChangeStatus(sub, v)}>
                      <SelectTrigger className="w-[120px] h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {["ACTIVE", "PAST_DUE", "CANCELED", "TRIALING", "PAUSED"].map(s => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Assign Plan Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Plan to Tenant</DialogTitle>
            <DialogDescription>Select a tenant and a plan to create or update their subscription.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase text-muted-foreground">Tenant</Label>
              <Select value={form.tenantId} onValueChange={v => setForm(p => ({ ...p, tenantId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select tenant" /></SelectTrigger>
                <SelectContent>
                  {tenants?.map((t: any) => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase text-muted-foreground">Plan</Label>
              <Select value={form.planId} onValueChange={v => setForm(p => ({ ...p, planId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select plan" /></SelectTrigger>
                <SelectContent>
                  {plans?.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name} — ${p.monthlyPrice}/mo</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAssign} disabled={!form.tenantId || !form.planId || createSub.isPending}>
              Assign Plan
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
