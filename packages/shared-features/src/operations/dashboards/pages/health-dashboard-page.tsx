import { Card, CardHeader, CardTitle, CardContent } from "@appsimple/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@appsimple/ui";
import { Badge } from "@appsimple/ui";
import { Activity, Clock, AlertTriangle, ShieldCheck, RefreshCw, Database } from "lucide-react";
import { useEffect, useState } from "react";
import { getGatewayHealth, type HealthMetrics } from "../api/mock-health";
import { useSpokeList } from '../../../core/lib/spoke-object-client';
import { Button } from "@appsimple/ui";
import { APP_ID } from '../../../config/env';
import { useRegisterChatContext } from '../../../core/chat/chat-context';

export function HealthDashboardPage() {
  const [health, setHealth] = useState<HealthMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const { data: customerSpokes, loading: loadingSpokes } = useSpokeList('Customer');

  const fetchHealth = async () => {
    setLoading(true);
    const data = await getGatewayHealth();
    setHealth(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchHealth();
    // In a real app we'd set up an interval poll here
  }, []);

  // Register health data into chat context for the AI assistant
  useRegisterChatContext({
    platformObjects: health ? [
      { id: 'gateway-health', type: 'HealthMetrics', status: health.status, latency: health.latency, errorRate: health.errorRate },
      ...Object.entries(health.services).map(([key, svc]) => ({ id: key, type: 'ServiceCheck', name: key, ...(svc as any) }))
    ] : [],
    uiState: { loading, appId: APP_ID }
  });

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Connection Health</h1>
          <p className="text-muted-foreground">Monitor App Simple's connection to the Gateway microservices.</p>
        </div>
        <Button onClick={fetchHealth} disabled={loading} variant="outline" className="gap-2">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`.trim()} />
          Refresh Status
        </Button>
      </div>

      {!health && loading ? (
        <div className="py-12 text-center text-muted-foreground">Pinging Gateway...</div>
      ) : health ? (
        <>
          {/* Status Hero */}
          <div className={`p-4 rounded-lg flex items-center justify-between border-l-4 ${health.status === 'online' ? 'bg-green-500/10 border-green-500 text-green-700 dark:text-green-400' : health.status === 'degraded' ? 'bg-yellow-500/10 border-yellow-500 text-yellow-700 dark:text-yellow-400' : 'bg-red-500/10 border-red-500 text-red-700 dark:text-red-400'}`}>
            <div className="flex items-center gap-3">
              <Activity className="w-6 h-6" />
              <div>
                <h3 className="font-semibold text-lg">
                  {health.status === 'online' ? 'All Systems Operational' :
                   health.status === 'degraded' ? 'Partial System Degradation' : 'Connection Offline'}
                </h3>
                <p className="text-sm opacity-90">
                  {health.services.ecosystemBinding?.status === 'ok' 
                    ? `Application ID ('${APP_ID}') physically registered and verified.` 
                    : "Application ID missing from database registry."}
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">{health.latency}ms</div>
              <div className="text-xs uppercase font-medium opacity-80">Ping</div>
            </div>
          </div>

          {/* Metric Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium">Gateway Request Latency</CardTitle>
                <Clock className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{health.latency}ms</div>
                <p className="text-xs text-muted-foreground mt-1">Average over last 5 mins</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium">Gateway Error Rate</CardTitle>
                <AlertTriangle className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{health.errorRate}%</div>
                <p className="text-xs text-muted-foreground mt-1">4xx & 5xx responses (last 1h)</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium">Auth Token Status</CardTitle>
                <ShieldCheck className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">Valid</div>
                <p className="text-xs text-muted-foreground mt-1">Expires in {health.tokenExpiresIn}</p>
              </CardContent>
            </Card>
          </div>

          {/* Service Checks Table */}
          <Card>
            <CardHeader>
              <CardTitle>Microservice Connectivity Details</CardTitle>
            </CardHeader>
            <CardContent>
               <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Service Target</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Latency</TableHead>
                    <TableHead>Last Checked</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Object.entries(health.services).map(([key, svc]) => (
                    <TableRow key={key}>
                      <TableCell className="font-medium capitalize">
                        {key === 'ecosystemBinding' ? 'Application Registry Binding' : `${key.replace(/([A-Z])/g, ' $1').trim()} API`}
                      </TableCell>
                      <TableCell>
                        <Badge variant={svc.status === 'ok' ? 'default' : svc.status === 'degraded' ? 'secondary' : 'destructive'} 
                               className={svc.status === 'degraded' ? 'bg-amber-500 hover:bg-amber-600' : ''}>
                          {svc.status.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-sm">{svc.latency}ms</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{svc.lastChecked}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Spoke Objects Data Table */}
          <Card className="mt-8 border-indigo-500/30 shadow-lg shadow-indigo-500/10">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5 text-indigo-400" />
                Live Customer Spoke Data
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingSpokes ? (
                <div className="text-center py-8 text-slate-500">Fetching local data objects...</div>
              ) : (
                <Table>
                  <TableHeader className="bg-slate-900/50">
                    <TableRow>
                      <TableHead>Spoke Node ID</TableHead>
                      <TableHead>Customer Name</TableHead>
                      <TableHead>Contract Tier</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customerSpokes && customerSpokes.length > 0 ? (
                      customerSpokes.map((spoke) => {
                        const view = spoke.envelope?._extensions || {};
                        return (
                          <TableRow key={spoke.id}>
                            <TableCell className="font-mono text-xs opacity-70">{spoke.id.slice(0, 8)}...</TableCell>
                            <TableCell className="font-semibold text-white">{view.companyName || 'Unknown'}</TableCell>
                            <TableCell>
                              <Badge variant={view.contractTier === 'Enterprise' ? 'default' : 'secondary'} className={view.contractTier === 'Enterprise' ? 'bg-indigo-600' : ''}>
                                {view.contractTier || 'Standard'}
                              </Badge>
                            </TableCell>
                            <TableCell>
                                {view.isActive ? (
                                    <span className="flex items-center text-emerald-400 text-sm gap-1"><ShieldCheck className="w-4 h-4"/> Active</span>
                                ) : (
                                    <span className="text-slate-500 text-sm">Inactive</span>
                                )}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-slate-500 py-8">No Customer Spoke objects found in this Tenant.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
