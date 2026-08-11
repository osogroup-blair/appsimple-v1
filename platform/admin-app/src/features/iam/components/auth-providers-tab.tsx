import { useState } from "react";
import { Card, Button, Badge, Input } from "@appsimple/ui";
import { Link2, Plus, Trash2 } from "lucide-react";
import { useIdpProviders, useCreateIdpProvider, useDeleteIdpProvider } from "../api/authentication";

export function AuthProvidersTab() {
  const { data: providers, isLoading } = useIdpProviders();
  const createProvider = useCreateIdpProvider();
  const deleteProvider = useDeleteIdpProvider();

  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({ name: '', protocol: 'OIDC', clientId: '', clientSecret: '', metadataUrl: '' });
  const [template, setTemplate] = useState('custom');

  const handleTemplateSelect = (e: any) => {
    const val = e.target.value;
    setTemplate(val);
    if (val === 'google') {
      setFormData({ name: 'Google SSO', protocol: 'OIDC', clientId: '', clientSecret: '', metadataUrl: 'https://accounts.google.com/.well-known/openid-configuration' });
    } else {
      setFormData({ name: '', protocol: 'OIDC', clientId: '', clientSecret: '', metadataUrl: '' });
    }
  };

  const handleCreate = async () => {
     await createProvider.mutateAsync(formData);
     setIsAdding(false);
     setFormData({ name: '', protocol: 'OIDC', clientId: '', clientSecret: '', metadataUrl: '' });
     setTemplate('custom');
  };

  return (
    <Card className="h-full p-6 bg-card/50 flex flex-col">
      <div className="flex items-center justify-between mb-6 shrink-0">
        <div>
          <h3 className="text-lg font-semibold">Configured Routing Providers</h3>
          <p className="text-sm text-muted-foreground">Attach external Authentication flows to your platform via standard protocols.</p>
        </div>
        {!isAdding && (
          <Button onClick={() => setIsAdding(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm gap-2">
            <Plus className="w-4 h-4" /> Connect Provider
          </Button>
        )}
      </div>
      
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {isAdding && (
           <Card className="p-6 mb-6 border-indigo-500/50">
             <div className="flex justify-between items-center mb-4">
               <h4 className="font-semibold text-lg">New Identity Connection</h4>
               <select 
                 value={template} 
                 onChange={handleTemplateSelect}
                 className="h-9 rounded-md border border-input bg-background/50 px-3 py-1 text-sm outline-none focus:border-indigo-500"
               >
                 <option value="custom">Custom Configuration</option>
                 <option value="google">Google SSO Template</option>
               </select>
             </div>

             {template === 'google' && (
               <div className="mb-6 p-4 rounded-lg bg-indigo-500/5 border border-indigo-500/20 text-sm shadow-inner">
                 <h5 className="font-semibold text-indigo-400 flex items-center gap-2 mb-2">
                   <Link2 className="w-4 h-4" /> Google Workspace Setup Instructions
                 </h5>
                 <ol className="list-decimal list-inside space-y-2 text-muted-foreground ml-1">
                   <li>Navigate to the <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer" className="text-indigo-400 hover:underline font-medium">Google Cloud Developer Console</a>.</li>
                   <li>Click <strong>Create Credentials</strong> &rarr; <strong>OAuth client ID</strong>.</li>
                   <li>Set Application Type to <strong>Web application</strong>.</li>
                   <li>Under <em>Authorized redirect URIs</em>, add exactly:<br/>
                     <code className="bg-black/30 px-1.5 py-0.5 rounded text-indigo-300 font-mono text-xs ml-4">http://localhost:11400/auth/sso/callback</code> (For Local Dev)<br/>
                     <code className="bg-black/30 px-1.5 py-0.5 rounded text-indigo-300 font-mono text-xs ml-4">https://api.your-domain.com/auth/sso/callback</code> (For Production)
                   </li>
                   <li>Copy the resulting <strong>Client ID</strong> and <strong>Client Secret</strong> into the fields below.</li>
                 </ol>
               </div>
             )}

             <div className="grid grid-cols-2 gap-4 mb-4">
               <div className="col-span-1">
                  <label className="text-sm font-medium text-zinc-300 mb-1 block">Provider Name</label>
                  <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g. Google Workspace" className="bg-black/20" />
               </div>
               <div className="col-span-1">
                  <label className="text-sm font-medium text-zinc-300 mb-1 block">Protocol</label>
                  <select 
                     value={formData.protocol} 
                     onChange={e => setFormData({...formData, protocol: e.target.value})}
                     className="flex h-10 w-full rounded-md border border-input bg-black/20 px-3 py-2 text-sm ring-offset-background"
                  >
                     <option value="OIDC">OpenID Connect (OIDC)</option>
                     <option value="SAML">SAML 2.0</option>
                  </select>
               </div>
               <div className="col-span-1">
                  <label className="text-sm font-medium text-zinc-300 mb-1 block">Client ID</label>
                  <Input value={formData.clientId} onChange={e => setFormData({...formData, clientId: e.target.value})} placeholder="Obtained from Identity Provider..." className="bg-black/20 font-mono text-xs" />
               </div>
               <div className="col-span-1">
                  <label className="text-sm font-medium text-zinc-300 mb-1 block">Client Secret</label>
                  <Input type="password" value={formData.clientSecret} onChange={e => setFormData({...formData, clientSecret: e.target.value})} placeholder="Shared secret..." className="bg-black/20 font-mono text-xs" />
               </div>
               <div className="col-span-2">
                  <label className="text-sm font-medium text-zinc-300 mb-1 block">Metadata / Discovery URL</label>
                  <Input value={formData.metadataUrl} onChange={e => setFormData({...formData, metadataUrl: e.target.value})} placeholder="https://..." className="bg-black/20 font-mono text-xs" />
               </div>
             </div>
             
             <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-border/50">
               <Button variant="ghost" onClick={() => { setIsAdding(false); setTemplate('custom'); }} className="hover:bg-zinc-800">Cancel</Button>
               <Button onClick={handleCreate} disabled={createProvider.isPending || !formData.name || !formData.clientId} className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-md">
                  {createProvider.isPending ? "Connecting..." : "Create Binding"}
               </Button>
             </div>
           </Card>
        )}

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
          {isLoading ? (
             <div className="p-8 text-center col-span-full text-muted-foreground">Loading Providers...</div>
          ) : providers?.length === 0 ? (
             <div className="text-center p-12 border border-dashed rounded-xl bg-muted/20 col-span-full">
                <p className="text-muted-foreground text-sm">No external identity providers configured.</p>
             </div>
          ) : (
             providers?.map((p: any) => (
               <Card key={p.id} className="p-5 flex flex-col group hover:border-indigo-500/50 transition-colors bg-card">
                 <div className="flex justify-between items-start mb-4">
                   <div className="flex items-center gap-3">
                     <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center border font-bold text-muted-foreground">
                       {p.name.charAt(0)}
                     </div>
                     <div>
                       <h4 className="font-semibold text-foreground leading-tight">{p.name}</h4>
                       <span className="text-xs text-muted-foreground font-mono">{p.protocol} PROTOCOL</span>
                     </div>
                   </div>
                   <Button onClick={() => { if(confirm("Sever this integration?")) deleteProvider.mutate(p.id) }} variant="ghost" size="icon" className="h-8 w-8 text-red-500 opacity-50 group-hover:opacity-100 transition-opacity">
                     <Trash2 className="w-4 h-4" />
                   </Button>
                 </div>
                 
                 <div className="mt-auto space-y-4 pt-4 border-t border-border/50">
                   <div className="flex justify-between items-center text-sm">
                     <span className="text-muted-foreground">Status</span>
                     <Badge variant="outline" className={p.isActive ? "bg-green-500/10 text-green-600 border-green-500/20" : "bg-muted text-muted-foreground"}>
                       {p.isActive ? "Active Routing" : "Suspended"}
                     </Badge>
                   </div>
                   <div className="flex justify-between items-center text-xs text-muted-foreground">
                     <span>Created</span>
                     <span>{new Date(p.createdAt).toLocaleDateString()}</span>
                   </div>
                   <Button variant="outline" className="w-full gap-2 mt-2">
                      <Link2 className="w-4 h-4" /> Configuration
                   </Button>
                 </div>
               </Card>
             ))
          )}
        </div>
      </div>
    </Card>
  );
}
