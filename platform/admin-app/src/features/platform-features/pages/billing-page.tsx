// @ts-nocheck
import { useBillingSummary } from "../api/billing-api";
import { useSubscriptionsList, usePlansList } from "../api/plans-api";
import { Card, CardContent, Badge } from "@appsimple/ui";
import {
  DollarSign, Receipt, TrendingUp, AlertTriangle, CreditCard,
  CheckCircle2, XCircle, Clock, Zap, Shield, BarChart3
} from "lucide-react";

const STATUS_ICONS: Record<string, any> = {
  ACTIVE: CheckCircle2,
  PAST_DUE: AlertTriangle,
  CANCELED: XCircle,
  TRIALING: Clock,
  PAUSED: Clock,
};

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "text-green-500",
  PAST_DUE: "text-red-500",
  CANCELED: "text-gray-500",
  TRIALING: "text-blue-500",
  PAUSED: "text-amber-500",
};

export function BillingPage() {
  const { data: summary, isLoading: summaryLoading } = useBillingSummary();
  const { data: subscriptions } = useSubscriptionsList();
  const { data: plans } = usePlansList();

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500/20 to-green-500/20 border border-emerald-500/20">
          <DollarSign className="w-6 h-6 text-emerald-500" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Billing & Revenue</h1>
          <p className="text-sm text-muted-foreground">
            Platform billing overview, payment provider status, and revenue metrics.
          </p>
        </div>
      </div>

      {summaryLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Revenue & Metrics Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 to-green-500" />
              <CardContent className="p-5 pt-6">
                <div className="flex items-center justify-between mb-2">
                  <TrendingUp className="w-5 h-5 text-emerald-500" />
                  <Badge variant="outline" className="text-[9px] bg-emerald-500/10 text-emerald-600 border-emerald-500/30">MRR</Badge>
                </div>
                <p className="text-3xl font-bold">${summary?.revenue?.estimatedMrr?.toFixed(2) || '0.00'}</p>
                <p className="text-xs text-muted-foreground mt-1">{summary?.revenue?.currency || 'USD'} / month</p>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-400 to-indigo-500" />
              <CardContent className="p-5 pt-6">
                <div className="flex items-center justify-between mb-2">
                  <Receipt className="w-5 h-5 text-blue-500" />
                  <span className="text-xs text-muted-foreground">Total</span>
                </div>
                <p className="text-3xl font-bold">{summary?.subscriptions?.total || 0}</p>
                <p className="text-xs text-muted-foreground mt-1">Subscriptions</p>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-green-400 to-emerald-500" />
              <CardContent className="p-5 pt-6">
                <div className="flex items-center justify-between mb-2">
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  <span className="text-xs text-muted-foreground">Active</span>
                </div>
                <p className="text-3xl font-bold">{summary?.subscriptions?.active || 0}</p>
                <p className="text-xs text-muted-foreground mt-1">Active + Trialing: {summary?.subscriptions?.trialing || 0}</p>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-400 to-rose-500" />
              <CardContent className="p-5 pt-6">
                <div className="flex items-center justify-between mb-2">
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                  <span className="text-xs text-muted-foreground">At Risk</span>
                </div>
                <p className="text-3xl font-bold">{summary?.subscriptions?.pastDue || 0}</p>
                <p className="text-xs text-muted-foreground mt-1">Canceled: {summary?.subscriptions?.canceled || 0}</p>
              </CardContent>
            </Card>
          </div>

          {/* Plan Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-4">
                  <BarChart3 className="w-5 h-5 text-violet-500" />
                  <h3 className="text-lg font-semibold">Plan Distribution</h3>
                </div>
                {summary?.plans?.length ? (
                  <div className="space-y-3">
                    {summary.plans.map(plan => {
                      const maxSubs = Math.max(...summary.plans.map(p => p.subscribers), 1);
                      const pct = (plan.subscribers / maxSubs) * 100;
                      return (
                        <div key={plan.id} className="space-y-1">
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-medium">{plan.name}</span>
                            <span className="text-muted-foreground">{plan.subscribers} subscriber(s)</span>
                          </div>
                          <div className="h-2 bg-muted/30 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                plan.tier === 0 ? 'bg-gray-400' :
                                plan.tier === 1 ? 'bg-blue-500' :
                                plan.tier === 2 ? 'bg-violet-500' : 'bg-amber-500'
                              }`}
                              style={{ width: `${Math.max(pct, 4)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-8">No plans configured</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Zap className="w-5 h-5 text-amber-500" />
                  <h3 className="text-lg font-semibold">Payment Providers</h3>
                </div>
                <div className="space-y-3">
                  {(summary?.providers || []).map(provider => (
                    <div key={provider} className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-muted/20 border border-border">
                      <div className={`p-1.5 rounded-lg ${
                        provider === 'stripe' ? 'bg-indigo-500/10' : 'bg-gray-500/10'
                      }`}>
                        {provider === 'stripe' ? (
                          <CreditCard className="w-4 h-4 text-indigo-500" />
                        ) : (
                          <Shield className="w-4 h-4 text-gray-500" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium capitalize">{provider}</p>
                        <p className="text-xs text-muted-foreground">
                          {provider === 'stripe'
                            ? (process.env.STRIPE_SECRET_KEY ? 'Connected' : 'API Key Required')
                            : 'Admin-assigned subscriptions'}
                        </p>
                      </div>
                      <Badge variant="outline" className={`text-[9px] ${
                        provider === 'manual'
                          ? 'bg-green-500/10 text-green-600 border-green-500/30'
                          : 'bg-amber-500/10 text-amber-600 border-amber-500/30'
                      }`}>
                        {provider === 'manual' ? 'Ready' : 'Key Required'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Subscriptions */}
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <Receipt className="w-5 h-5 text-blue-500" />
                <h3 className="text-lg font-semibold">Recent Subscriptions</h3>
              </div>
              {!subscriptions?.length ? (
                <div className="text-sm text-muted-foreground text-center py-8">
                  No subscriptions yet. Assign plans via the Subscriptions page.
                </div>
              ) : (
                <div className="space-y-2">
                  {subscriptions.slice(0, 10).map(sub => {
                    const StatusIcon = STATUS_ICONS[sub.status] || Clock;
                    return (
                      <div key={sub.id} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-muted/10 border border-border/50">
                        <StatusIcon className={`w-4 h-4 ${STATUS_COLORS[sub.status] || 'text-gray-500'}`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">{sub.tenant.name}</span>
                            <Badge variant="outline" className="text-[9px]">{sub.plan.name}</Badge>
                          </div>
                        </div>
                        <Badge variant="outline" className={`text-[9px] ${
                          sub.status === 'ACTIVE' ? 'bg-green-500/10 text-green-600 border-green-500/30' :
                          sub.status === 'PAST_DUE' ? 'bg-red-500/10 text-red-600 border-red-500/30' :
                          'bg-gray-500/10 text-gray-500 border-gray-500/30'
                        }`}>
                          {sub.status}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {sub.providerType || 'manual'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
