import { useState } from 'react';
import { Card, CardContent, CardHeader, Badge, Input, Label } from '@appsimple/ui';
import { Button } from '@appsimple/ui';
import { Plus, Puzzle, Globe2, Database, Search, Workflow, MessageSquare, Mail, Settings, Trash2, Loader2 } from 'lucide-react';
import { useConnectors, useCreateConnector, useUpdateConnector, useDeleteConnector } from '../api/connectors';
import { useSetVaultSecret } from '../api/vault';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@appsimple/ui';

export function IntegrationsHubPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingConnector, setEditingConnector] = useState<any>(null);

  const { data: connectors, isLoading } = useConnectors();
  const createMutation = useCreateConnector();
  const updateMutation = useUpdateConnector();
  const deleteMutation = useDeleteConnector();
  const setVaultMutation = useSetVaultSecret();

  const handleOpenNew = () => {
    setEditingConnector({ id: '', name: '', description: '', baseUrl: '', vaultSecretRef: '', authType: 'BEARER_TOKEN', rawCredential: '' });
    setModalOpen(true);
  };

  const handleOpenEdit = (conn: any) => {
    setEditingConnector({
      ...conn,
      baseUrl: conn.environments?.[0]?.baseUrl || '',
      vaultSecretRef: conn.environments?.[0]?.vaultSecretRef || '',
      rawCredential: '' // Do not load raw credentials into UI
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    let payload = { ...editingConnector };

    // 1. If user typed a new credential, save it to Vault first
    if (editingConnector.rawCredential) {
      const vaultKey = `vault:secret/connectors/${editingConnector.id}`;
      await setVaultMutation.mutateAsync({ key: vaultKey, value: editingConnector.rawCredential });
      payload.vaultSecretRef = vaultKey;
    }

    // Remove UI-only fields
    delete payload.rawCredential;

    // 2. Save Connector
    if (connectors?.find((c: any) => c.id === editingConnector.id) && !createMutation.isPending && !updateMutation.isPending) {
      await updateMutation.mutateAsync(payload);
    } else {
      await createMutation.mutateAsync(payload);
    }
    setModalOpen(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this connector?')) {
      await deleteMutation.mutateAsync(id);
    }
  };

  const getIcon = (provider: string) => {
    const p = provider.toLowerCase();
    if (p.includes('stripe') || p.includes('billing')) return <Globe2 className="w-10 h-10 text-indigo-500" />;
    if (p.includes('hubspot') || p.includes('crm')) return <Database className="w-10 h-10 text-orange-500" />;
    if (p.includes('jira')) return <Workflow className="w-10 h-10 text-blue-500" />;
    if (p.includes('slack')) return <MessageSquare className="w-10 h-10 text-green-500" />;
    if (p.includes('mail')) return <Mail className="w-10 h-10 text-red-500" />;
    return <Puzzle className="w-10 h-10 text-slate-500" />;
  };

  const filteredCatalog = (connectors || []).filter((c: any) => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-background relative overflow-hidden">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 border-b bg-card/50 backdrop-blur-sm z-10 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Puzzle className="w-6 h-6 text-purple-500" />
            Integrations App Store
          </h1>
          <p className="text-muted-foreground mt-1 max-w-3xl text-sm">
            Manage external subscriptions, webhooks, and REST endpoints. Install logical connectors to dynamically sync external SaaS platforms directly down to the Data Object boundaries safely.
          </p>
        </div>
        <div className="flex items-center gap-2">
            <Button size="sm" onClick={handleOpenNew} className="bg-purple-600 hover:bg-purple-700 text-white">
                <Plus className="w-4 h-4 mr-2" />
                New Connector
            </Button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-auto p-6 relative z-10 bg-zinc-950/20">
        <div className="w-full max-w-7xl mx-auto animate-in fade-in zoom-in-95 duration-200">
           
           <div className="mb-8 border-l-2 border-emerald-500 pl-4 py-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
             <div>
               <h3 className="text-xl font-semibold text-foreground">Configured Connectors</h3>
               <p className="text-sm text-muted-foreground mt-1">
                 Manage active connectors bound to the platform blueprints.
               </p>
             </div>
             
             <div className="relative w-full max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                <input 
                  type="text" 
                  placeholder="Search integrations (e.g., CAP-INT-EMAIL)..." 
                  className="w-full h-10 pl-9 pr-4 rounded-md border border-input bg-background/60 text-sm ring-offset-background placeholder:text-muted-foreground/50 focus:bg-background focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
             </div>
           </div>

           {isLoading ? (
             <div className="flex items-center justify-center py-12 text-muted-foreground gap-2"><Loader2 className="animate-spin w-5 h-5"/> Loading connectors...</div>
           ) : filteredCatalog.length === 0 ? (
             <div className="text-center py-12 text-muted-foreground">No connectors found. Click "New Connector" to bind one.</div>
           ) : (
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredCatalog.map((connector: any) => (
                  <Card key={connector.id} className="group hover:border-emerald-500/50 hover:shadow-md transition-all bg-card/60 backdrop-blur-sm relative overflow-hidden flex flex-col h-full">
                    <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500 opacity-20 group-hover:opacity-100 transition-opacity" />
                    <CardHeader className="flex flex-row items-start justify-between pb-2">
                      <div className="bg-background p-3 rounded-2xl border border-emerald-500/10 shadow-sm transition-transform bg-gradient-to-br from-background to-emerald-950/10">
                        {getIcon(connector.provider || connector.name)}
                      </div>
                      <Badge variant="outline" className="bg-indigo-500/10 text-indigo-400 border-indigo-500/20 font-semibold text-[10px] uppercase font-mono">
                         {connector.id}
                      </Badge>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-4 flex-1 flex flex-col">
                      <div>
                        <h4 className="text-xl font-semibold mb-1 text-foreground">{connector.name}</h4>
                        <p className="text-[11px] font-bold text-emerald-500/80 uppercase tracking-widest">{connector.provider}</p>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed min-h-[40px] flex-1">
                        {connector.description}
                      </p>
                      
                      <div className="pt-4 border-t border-border/50 flex items-center justify-between mt-auto">
                         <span className="text-[10px] font-mono font-bold text-muted-foreground bg-muted/50 px-2 py-1 rounded-sm border">
                           {connector.domainCategory || 'REST_API'}
                         </span>
                         <div className="flex gap-2">
                           <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => handleOpenEdit(connector)}>
                             <Settings className="w-4 h-4" />
                           </Button>
                           <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive/50 hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(connector.id)}>
                             <Trash2 className="w-4 h-4" />
                           </Button>
                         </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
             </div>
           )}
        </div>
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingConnector?.id && connectors?.find((c: any) => c.id === editingConnector.id) ? 'Edit Connector' : 'New Connector Binding'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Capability Ref (ID)</Label>
              <Input value={editingConnector?.id || ''} onChange={e => setEditingConnector({ ...editingConnector, id: e.target.value })} placeholder="e.g. CAP-INT-EMAIL" disabled={!!connectors?.find((c: any) => c.id === editingConnector?.id)} />
              <p className="text-xs text-muted-foreground">This must strictly match the connector_ref from the Blueprint Architecture.</p>
            </div>
            <div className="grid gap-2">
              <Label>Name</Label>
              <Input value={editingConnector?.name || ''} onChange={e => setEditingConnector({ ...editingConnector, name: e.target.value })} placeholder="e.g. SendGrid Email Sync" />
            </div>
            <div className="grid gap-2">
              <Label>Provider</Label>
              <Input value={editingConnector?.provider || ''} onChange={e => setEditingConnector({ ...editingConnector, provider: e.target.value })} placeholder="e.g. Stripe, SendGrid, Internal" />
            </div>
            <div className="grid gap-2">
              <Label>Base URL</Label>
              <Input value={editingConnector?.baseUrl || ''} onChange={e => setEditingConnector({ ...editingConnector, baseUrl: e.target.value })} placeholder="https://api.provider.com/v1" />
            </div>
            <div className="grid gap-2">
              <Label>Authentication Type</Label>
              <select 
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                value={editingConnector?.authType || 'BEARER_TOKEN'}
                onChange={e => setEditingConnector({ ...editingConnector, authType: e.target.value })}
              >
                <option value="BEARER_TOKEN">Bearer Token</option>
                <option value="API_KEY">API Key</option>
                <option value="BASIC">Basic Auth</option>
                <option value="OAUTH">OAuth 2.0</option>
              </select>
            </div>
            <div className="grid gap-2">
              <Label>Credentials (API Key / Token)</Label>
              <Input type="password" value={editingConnector?.rawCredential || ''} onChange={e => setEditingConnector({ ...editingConnector, rawCredential: e.target.value })} placeholder="Enter new secret to overwrite (hidden)" />
              {editingConnector?.vaultSecretRef && !editingConnector?.rawCredential && (
                <p className="text-xs text-emerald-600 font-medium">✓ Secret is securely stored in Vault.</p>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
              {(createMutation.isPending || updateMutation.isPending) ? <Loader2 className="w-4 h-4 animate-spin"/> : 'Save Binding'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
