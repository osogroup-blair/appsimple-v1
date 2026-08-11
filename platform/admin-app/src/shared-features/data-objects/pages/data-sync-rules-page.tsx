import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Button, Input, Badge, Card, CardHeader, CardTitle, CardContent } from '@appsimple/ui';
import { RefreshCw, Plus, Save, Trash2, Webhook, Activity } from 'lucide-react';

export function DataSyncRulesPage() {
  const { modelName } = useParams();
  const [connectors, setConnectors] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // New Rule Form State
  const [showNewForm, setShowNewForm] = useState(false);
  const [newRule, setNewRule] = useState({
    connectorId: '',
    direction: 'PUSH',
    triggerActions: ['CREATE', 'UPDATE', 'DELETE'],
    fieldMapping: [{ localField: '', remoteField: '' }]
  });

  useEffect(() => {
    fetchData();
  }, [modelName]);

  const fetchData = async () => {
    try {
      // 1. Fetch available integrations
      const connRes = await fetch('/api/admin/connections');
      const connData = await connRes.json();
      if (connData.success) {
        setConnectors(connData.data || []);
      }

      // 2. Fetch active sync rules for this model
      const rulesRes = await fetch(`/api/admin/data/records/DataSyncRule`);
      const rulesData = await rulesRes.json();
      let modelRules = [];
      if (rulesData.success) {
        // Filter strictly client side since federation logic depends on generic queries
        modelRules = (rulesData.data || []).filter((r: any) => r.modelName === modelName);
        setRules(modelRules);
      }

      // 3. Fetch SyncEventLog metrics
      const evRes = await fetch(`/api/admin/data/records/SyncEventLog`);
      const evData = await evRes.json();
      if (evData.success) {
         const ruleIds = modelRules.map((r:any) => r.id);
         setEvents((evData.data || [])
            .filter((e:any) => ruleIds.includes(e.ruleId))
            .sort((a:any, b:any) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
         );
      }
    } catch (err) {
      console.error("Failed to load sync configurations", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveRule = async () => {
    if (!newRule.connectorId || newRule.fieldMapping.some(f => !f.localField || !f.remoteField)) {
      alert("Please assign a connector and ensure mapping fields are filled.");
      return;
    }

    try {
      const payload = {
        modelName,
        connectorId: newRule.connectorId,
        direction: newRule.direction,
        triggerActions: newRule.triggerActions,
        fieldMapping: newRule.fieldMapping,
        isActive: true
      };

      const res = await fetch('/api/admin/data/records/DataSyncRule', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}` // Temporary security fallback
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (data.success) {
        setShowNewForm(false);
        fetchData();
      } else {
        alert("Failed to save rule.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const deleteRule = async (id: string) => {
    try {
      await fetch(`/api/admin/data/records/DataSyncRule/${id}`, { method: 'DELETE' });
      fetchData();
    } catch (e) {}
  };

  return (
    <div className="p-8 max-w-5xl mx-auto overflow-y-auto h-full space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Integrations & Sync</h2>
          <p className="text-muted-foreground mt-1">
            Map {modelName} object changes dynamically to external systems.
          </p>
        </div>
        <Button onClick={() => setShowNewForm(true)} disabled={showNewForm} className="gap-2">
          <Plus className="w-4 h-4" /> Connect Integration
        </Button>
      </div>

      {showNewForm && (
        <Card className="border-indigo-500/50 shadow-sm border-2">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-indigo-500" /> Request Outbound Sync Rule
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm border-0 font-semibold">Target Connector</label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                  value={newRule.connectorId}
                  onChange={e => setNewRule({ ...newRule, connectorId: e.target.value })}
                >
                  <option value="">-- Select Connector --</option>
                  {connectors.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.engine})</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Sync Direction</label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                  value={newRule.direction}
                  onChange={e => setNewRule({ ...newRule, direction: e.target.value })}
                >
                  <option value="PUSH">Push (Outbound Only)</option>
                  <option value="PULL" disabled>Pull (Inbound Only) - Coming Soon</option>
                  <option value="BIDIRECTIONAL" disabled>Bidirectional - Coming Soon</option>
                </select>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-sm font-semibold">Field Mapping (Schema Translation)</label>
              <div className="bg-muted/30 p-4 rounded-xl space-y-3 border">
                {newRule.fieldMapping.map((mapItem, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <Input 
                      placeholder="Local Prisma Field (e.g. email)" 
                      value={mapItem.localField}
                      onChange={e => {
                        const m = [...newRule.fieldMapping];
                        m[idx].localField = e.target.value;
                        setNewRule({...newRule, fieldMapping: m});
                      }}
                    />
                    <Webhook className="w-4 h-4 text-muted-foreground shrink-0" />
                    <Input 
                      placeholder="Remote JSON Key (e.g. contactEmail)" 
                      value={mapItem.remoteField}
                      onChange={e => {
                        const m = [...newRule.fieldMapping];
                        m[idx].remoteField = e.target.value;
                        setNewRule({...newRule, fieldMapping: m});
                      }}
                    />
                    <Button variant="ghost" size="sm" onClick={() => {
                        const m = [...newRule.fieldMapping];
                        m.splice(idx, 1);
                        setNewRule({...newRule, fieldMapping: m});
                      }} className="text-red-500 shrink-0">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                <Button variant="outline" size="sm" onClick={() => {
                  setNewRule({...newRule, fieldMapping: [...newRule.fieldMapping, { localField: '', remoteField: '' }]});
                }} className="mt-2 text-xs">
                  + Add Header Mapping
                </Button>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button variant="ghost" onClick={() => setShowNewForm(false)}>Cancel</Button>
              <Button onClick={handleSaveRule} className="gap-2"><Save className="w-4 h-4" /> Save Active Rule</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Existing Rules */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="h-32 flex items-center justify-center border border-dashed rounded-xl">
            <span className="text-muted-foreground animate-pulse text-sm font-medium">Loading sync engines...</span>
          </div>
        ) : rules.length === 0 ? (
          <div className="h-32 flex flex-col items-center justify-center border border-dashed rounded-xl bg-muted/10 gap-2">
             <Activity className="w-6 h-6 text-muted-foreground/30" />
             <span className="text-muted-foreground text-sm font-medium">No active sync orchestrations applied to {modelName}.</span>
          </div>
        ) : (
          rules.map(rule => (
            <Card key={rule.id} className="shadow-none border border-border/50 bg-background/50 hover:bg-background transition-colors">
              <CardHeader className="py-4 pb-0 flex flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-indigo-500/10 p-2 rounded-lg">
                     <Webhook className="w-5 h-5 text-indigo-500" />
                  </div>
                  <div>
                    <CardTitle className="text-base">Sync with Connector ID: {rule.connectorId.substring(0,8)}...</CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5 font-medium flex items-center gap-2">
                       <Badge variant="outline" className="text-[10px] uppercase font-bold text-teal-600 bg-teal-500/10 border-teal-500/20 shadow-none">
                         {rule.direction}
                       </Badge>
                       on {rule.triggerActions.join(', ')}
                    </p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => deleteRule(rule.id)} className="text-red-500">Disconnect</Button>
              </CardHeader>
              <CardContent className="py-4">
                 <div className="text-xs text-muted-foreground mb-2 font-semibold tracking-wider uppercase">Active Transformations</div>
                 <div className="flex flex-wrap gap-2">
                   {rule.fieldMapping?.map((m: any, i: number) => (
                     <div key={i} className="bg-muted px-2.5 py-1 rounded-md text-xs font-mono border shadow-sm">
                       {m.localField} <span className="text-indigo-400 mx-1">→</span> {m.remoteField}
                     </div>
                   ))}
                 </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Observability Board */}
      {rules.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-border">
           <h3 className="text-lg font-bold flex items-center gap-2">
             <Activity className="w-5 h-5 text-indigo-500" /> Sync Observability Matrix
           </h3>
           <Card className="shadow-none border border-border/50 bg-card">
              <CardContent className="p-0">
                 <table className="w-full text-sm">
                   <thead>
                     <tr className="border-b bg-muted/30">
                       <th className="text-left py-3 px-4 font-semibold text-muted-foreground w-1/4">Status</th>
                       <th className="text-left py-3 px-4 font-semibold text-muted-foreground w-1/4">Attempts</th>
                       <th className="text-left py-3 px-4 font-semibold text-muted-foreground w-1/4">HTTP Code</th>
                       <th className="text-right py-3 px-4 font-semibold text-muted-foreground w-1/4">Last Executed</th>
                     </tr>
                   </thead>
                   <tbody>
                     {events.length === 0 ? (
                       <tr><td colSpan={4} className="text-center py-6 text-muted-foreground">No recent sync telemetries captured.</td></tr>
                     ) : (
                       events.slice(0, 10).map(evt => (
                         <tr key={evt.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                           <td className="py-2.5 px-4 cursor-help" title={JSON.stringify(evt.responseBody)}>
                             <Badge variant="outline" className={evt.status === 'SUCCESS' ? 'text-green-600 bg-green-500/10 border-green-500/20' : evt.status === 'FAILED' ? 'text-red-600 bg-red-500/10 border-red-500/20' : 'text-orange-600 bg-orange-500/10 border-orange-500/20'}>
                               {evt.status}
                             </Badge>
                           </td>
                           <td className="py-2.5 px-4 font-mono text-xs">{evt.attemptCount} / 5 max</td>
                           <td className="py-2.5 px-4 font-mono text-xs text-indigo-400">{evt.responseCode || 'Network Timeout'}</td>
                           <td className="py-2.5 px-4 text-right text-muted-foreground">{new Date(evt.updatedAt).toLocaleTimeString()}</td>
                         </tr>
                       ))
                     )}
                   </tbody>
                 </table>
              </CardContent>
           </Card>
        </div>
      )}
    </div>
  );
}
