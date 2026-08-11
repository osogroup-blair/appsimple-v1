import { useState } from "react";
import type { PrismaModel } from "../api/schema";
import { useSchemaModels } from "../api/schema";
import { Card, Badge } from "@appsimple/ui";
import { TerminalSquare, Lock, Braces, ArrowRight, Play, RefreshCw, ShieldAlert } from "lucide-react";
import { useAuth } from '../../../core/providers/auth-provider';
import { useRoles } from '../../../core/api/roles';

const MethodBadge = ({ method }: { method: string }) => {
  const colors: Record<string, string> = {
    GET: "bg-blue-100 text-blue-700 border-blue-200",
    POST: "bg-emerald-100 text-emerald-700 border-emerald-200",
    PATCH: "bg-amber-100 text-amber-700 border-amber-200",
    DELETE: "bg-rose-100 text-red-700 border-red-200",
  };
  return (
    <Badge variant="outline" className={`${colors[method] || 'bg-gray-100'} text-[11px] font-mono tracking-widest uppercase shadow-none px-2 py-0.5`}>
      {method}
    </Badge>
  );
};

function EndpointExecutor({ method, model, activeToken, chaosHeaders, imposterRoleName }: { 
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE', 
  model: PrismaModel,
  activeToken: string,
  chaosHeaders: Record<string, string>,
  imposterRoleName: string | null
}) {
  const [expanded, setExpanded] = useState(false);
  const [requestBody, setRequestBody] = useState(() => {
    if (method === 'POST' || method === 'PATCH') {
      const defaultBody: Record<string, any> = {};
      model.fields.forEach(f => {
        if (!f.isId && f.name !== 'createdAt' && f.name !== 'updatedAt') {
          defaultBody[f.name] = f.type === 'String' ? '' : f.type === 'Int' ? 0 : f.type === 'Boolean' ? false : null;
        }
      });
      return JSON.stringify(defaultBody, null, 2);
    }
    return '';
  });
  
  const [response, setResponse] = useState<any>(null);
  const [latency, setLatency] = useState<number | null>(null);
  const [status, setStatus] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [idParam, setIdParam] = useState('');

  const urlPath = `/api/admin/data/${model.name.toLowerCase()}${['PATCH', 'DELETE'].includes(method) ? `/${idParam || ':id'}` : ''}`;
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3500';

  const execute = async () => {
    if (['PATCH', 'DELETE'].includes(method) && !idParam) {
      setResponse({ error: "Missing :id URL parameter required for this operation." });
      return;
    }
    
    setLoading(true);
    setResponse(null);
    const start = performance.now();
    try {
      const res = await fetch(urlPath, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${activeToken}`,
          ...chaosHeaders
        },
        body: ['POST', 'PATCH'].includes(method) ? requestBody : undefined
      });
      setStatus(res.status);
      const data = await res.json().catch(() => null);
      setResponse(data);
    } catch (e: any) {
      setResponse({ error: e.message });
      setStatus(0);
    } finally {
      setLatency(Math.round(performance.now() - start));
      setLoading(false);
    }
  };

  const curlHeaders = Object.entries(chaosHeaders)
    .map(([k, v]) => `\\\n  -H "${k}: ${v}"`)
    .join(' ');

  const curlSnippet = `curl -X ${method} ${origin}${urlPath} \\
  -H "Authorization: Bearer \${TOKEN}" ${curlHeaders} ${['POST', 'PATCH'].includes(method) ? `\\\n  -H "Content-Type: application/json" \\\n  -d '${requestBody.replace(/\n/g, '')}'` : ''}`;

  return (
    <div className="border rounded-xl bg-card overflow-hidden shadow-sm transition-all hover:shadow-md">
      <div className="bg-muted/10 border-b p-4 flex items-center justify-between cursor-pointer hover:bg-muted/30" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-center gap-3">
          <MethodBadge method={method} />
          <code className="text-sm font-bold tracking-tight text-foreground">{urlPath}</code>
        </div>
        <Badge className="bg-primary/10 text-primary hover:bg-primary/20 transition-colors shadow-none px-3 py-1">
          {expanded ? 'Close Console' : 'Test Endpoint'} <ArrowRight className={`ml-2 w-3 h-3 transition-transform ${expanded ? 'rotate-90' : ''}`}/>
        </Badge>
      </div>
      
      {expanded && (
         <div className="p-4 space-y-5 border-t bg-muted/5">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 space-y-4">
                {/* Auth Notice */}
                <div className={`flex items-center justify-between text-[13px] border p-2.5 rounded-lg ${imposterRoleName ? 'bg-purple-50 text-purple-700 border-purple-200' : 'text-emerald-600 bg-emerald-50 border-emerald-100'}`}>
                  <div className="flex items-center gap-2 font-medium">
                    {imposterRoleName ? <ShieldAlert className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    <span>{imposterRoleName ? `Spoofing authenticated session as "${imposterRoleName}"` : 'Authenticated securely as active Administrator.'}</span>
                  </div>
                </div>
                
                {['PATCH', 'DELETE'].includes(method) && (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Target ID (UUID)</label>
                    <input 
                      type="text" 
                      className="border rounded-md px-3 py-2 text-sm bg-background font-mono shadow-sm focus:ring-1 focus:ring-primary outline-none" 
                      value={idParam} 
                      onChange={e => setIdParam(e.target.value)} 
                      placeholder="Enter record UUID..." 
                    />
                  </div>
                )}
                
                {['POST', 'PATCH'].includes(method) && (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Request Body (JSON)</label>
                    <textarea 
                      className="border rounded-md px-3 py-3 text-sm font-mono h-40 bg-background w-full shadow-sm focus:ring-1 focus:ring-primary outline-none custom-scrollbar leading-relaxed"
                      value={requestBody}
                      onChange={e => setRequestBody(e.target.value)}
                      spellCheck={false}
                    />
                  </div>
                )}
              </div>

              {/* Side Meta Panel */}
              <div className="w-full md:w-80 flex flex-col gap-4">
                <div className="border bg-background p-3 rounded-lg shadow-sm">
                   <h5 className="font-semibold text-[10px] uppercase tracking-wider text-muted-foreground mb-1">RBAC Scope</h5>
                   <div className="font-mono text-xs font-medium text-primary">
                     {method === 'GET' ? 'read' : method === 'DELETE' ? 'delete' : 'write'}:data:{model.name}
                   </div>
                </div>
                
                {['POST', 'PATCH'].includes(method) && (
                   <div className="border bg-background rounded-lg shadow-sm overflow-hidden flex flex-col max-h-48">
                     <h5 className="font-semibold text-[10px] uppercase tracking-wider bg-muted/50 p-2 border-b text-muted-foreground">Prisma Definition</h5>
                     <div className="overflow-y-auto custom-scrollbar p-2 text-[11px] font-mono leading-tight space-y-1">
                       {model.fields.filter(f => !f.isId && f.name !== 'createdAt' && f.name !== 'updatedAt').map(f => (
                         <div key={f.name} className="flex justify-between border-b border-dashed pb-1 mb-1 last:border-0">
                           <span className={f.isRequired ? 'font-bold text-foreground' : 'text-muted-foreground'}>{f.name}{f.isRequired ? '*' : ''}</span>
                           <span className="text-primary">{f.type}{f.isList ? '[]' : ''}</span>
                         </div>
                       ))}
                     </div>
                   </div>
                )}
              </div>
            </div>
            
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Generated Snippet (cURL)</label>
              <pre className="bg-zinc-950 text-zinc-300 p-3 rounded-lg font-mono text-xs overflow-x-auto whitespace-pre-wrap leading-relaxed shadow-inner">
                {curlSnippet}
              </pre>
            </div>

            <div className="flex justify-end pt-2">
              <button 
                onClick={execute}
                disabled={loading}
                className="bg-primary text-primary-foreground px-5 py-2.5 rounded-md font-bold text-sm hover:bg-primary/90 transition-all flex items-center gap-2 shadow-sm disabled:opacity-50"
              >
                {loading ? 'Executing...' : 'Fire Request'}
                <Play className="w-4 h-4 fill-current" />
              </button>
            </div>

            {response && (
              <div className="mt-4 pt-4 border-t border-dashed space-y-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex items-center gap-3">
                   <h4 className="text-sm font-bold tracking-tight">Execution Response</h4>
                   <Badge variant="secondary" className={`${status && status < 300 ? 'bg-emerald-100 text-emerald-800 border bg-emerald-200/50' : 'bg-red-100 text-red-800 border border-red-200'}`}>
                     HTTP {status}
                   </Badge>
                   <Badge variant="outline" className="text-muted-foreground shadow-none">{latency}ms</Badge>
                </div>
                <pre className="bg-zinc-950 text-emerald-400 p-4 rounded-xl border font-mono text-sm overflow-auto max-h-96 custom-scrollbar shadow-inner">
                  {JSON.stringify(response, null, 2)}
                </pre>
              </div>
            )}
         </div>
      )}
    </div>
  )
}

export function DeveloperApiPage() {
  const { data: models, isLoading: schemaLoading, isError: schemaError } = useSchemaModels();
  const { data: roles } = useRoles();
  const { token: realToken } = useAuth();

  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  
  // Chaos Engineering State Maps
  const [imposterToken, setImposterToken] = useState<string | null>(null);
  const [imposterRoleName, setImposterRoleName] = useState<string | null>(null);
  const [simLatency, setSimLatency] = useState<string>('');
  const [simFailure, setSimFailure] = useState<string>('');
  const [minting, setMinting] = useState(false);

  const handleSpoofRole = async (roleId: string, roleName: string) => {
    if (!roleId) {
      setImposterToken(null);
      setImposterRoleName(null);
      return;
    }
    setMinting(true);
    try {
      const res = await fetch('/api/admin/system/simulate-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${realToken}` },
        body: JSON.stringify({ roleId })
      });
      const data = await res.json();
      if (data.success) {
        setImposterToken(data.token);
        setImposterRoleName(roleName);
      }
    } finally {
      setMinting(false);
    }
  };

  const activeToken = imposterToken || realToken;
  const chaosHeaders = {
    ...(simLatency ? { 'X-Simulate-Latency': simLatency } : {}),
    ...(simFailure ? { 'X-Simulate-Failure': simFailure } : {})
  };

  if (schemaLoading) return <div className="p-8 animate-pulse text-muted-foreground font-medium">Reconciling internal DMMF schemas...</div>;
  if (schemaError || !models) return <div className="p-8 text-destructive">Failed to map backend routing vectors.</div>;

  const activeModel = models.find(m => m.name === selectedModel) || models[0];

  return (
    <div className="flex flex-col h-full h-min-[calc(100vh-8rem)]">
      <div className="flex flex-col gap-2 mb-6">
        <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-xl text-primary">
            <TerminalSquare className="w-7 h-7" />
          </div>
          Developer API Studio
        </h2>
        <p className="text-muted-foreground text-lg max-w-3xl">
          Automated REST documentation reflecting the live Prisma engine. Because you are authenticated, all interactive endpoints will seamlessly utilize your active Bearer token.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 flex-1">
        {/* Model Navigation Sidebar */}
        <Card className="p-4 w-full lg:w-64 shrink-0 flex flex-col gap-1 border shadow-sm max-h-[800px] overflow-y-auto custom-scrollbar">
          <div className="px-3 py-2 border-b mb-2 flex items-center justify-between">
            <span className="font-semibold text-sm tracking-tight text-foreground">Data Models</span>
            <Badge variant="secondary" className="px-1.5 rounded-sm">{models.length}</Badge>
          </div>
          {models.map(model => (
            <button
              key={model.name}
              onClick={() => setSelectedModel(model.name)}
              className={`text-left px-3 py-2 rounded-md text-sm font-medium transition-all ${
                activeModel.name === model.name 
                  ? "bg-primary text-primary-foreground shadow-sm" 
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {model.name}
            </button>
          ))}
        </Card>

        {/* REST Canvas */}
        <div className="flex-1 flex flex-col gap-6 max-w-4xl max-h-[800px] overflow-y-auto custom-scrollbar pr-2 mb-8">
          <Card className="p-6 border bg-card shadow-sm space-y-4 relative overflow-hidden">
            <div className="absolute right-0 top-0 p-6 opacity-5 pointer-events-none">
              <Braces className="w-48 h-48" />
            </div>
            
            <h3 className="text-2xl font-bold tracking-tight border-b pb-2">{activeModel.name} Interface</h3>
            
            {/* CHAOS SIMULATION TOOLBAR */}
            <div className="flex flex-col lg:flex-row items-center gap-4 bg-zinc-950 p-4 rounded-xl border border-zinc-900 shadow-inner">
               <div className="flex-1 flex gap-4 w-full overflow-x-auto custom-scrollbar pb-1">
                  <div className="flex flex-col gap-1.5 min-w-[200px]">
                     <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Simulate Persona</label>
                     <div className="relative">
                       <select 
                         className="w-full text-xs font-medium border border-zinc-800 rounded bg-zinc-900 text-zinc-200 outline-none focus:border-emerald-500 appearance-none pl-3 pr-8 py-2 disabled:opacity-50"
                         disabled={minting}
                         onChange={e => {
                           const opt = e.target.selectedOptions[0];
                           handleSpoofRole(e.target.value, opt.text);
                         }}
                       >
                         <option value="">System Root (Admin)</option>
                         {roles?.map((r: any) => <option key={r.id} value={r.id}>Spoof: {r.name}</option>)}
                       </select>
                       <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-zinc-500">
                         {minting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                       </div>
                     </div>
                  </div>
                  <div className="flex flex-col gap-1.5 min-w-[170px]">
                     <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Inject Latency</label>
                     <select 
                       className="w-full text-xs border border-zinc-800 rounded bg-zinc-900 text-zinc-200 outline-none focus:border-amber-500 appearance-none px-3 py-2"
                       value={simLatency} 
                       onChange={e => setSimLatency(e.target.value)}
                     >
                        <option value="">Zero Latency (Native)</option>
                        <option value="500">500ms (Slow)</option>
                        <option value="2000">2000ms (Degraded)</option>
                        <option value="8000">8000ms (Timeout Risk)</option>
                     </select>
                  </div>
                  <div className="flex flex-col gap-1.5 min-w-[170px]">
                     <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Force Exception</label>
                     <select 
                       className="w-full text-xs border border-zinc-800 rounded bg-zinc-900 text-zinc-200 outline-none focus:border-red-500 appearance-none px-3 py-2"
                       value={simFailure} 
                       onChange={e => setSimFailure(e.target.value)}
                     >
                        <option value="">No Override (HTTP 200)</option>
                        <option value="400">400 Bad Request</option>
                        <option value="403">403 Forbidden</option>
                        <option value="404">404 Not Found</option>
                        <option value="500">500 Server Error</option>
                     </select>
                  </div>
               </div>
            </div>

            <div className="pt-2 space-y-4">
              {['GET', 'POST', 'PATCH', 'DELETE'].map(method => (
                <EndpointExecutor 
                  key={`${activeModel.name}-${method}`} 
                  method={method as any} 
                  model={activeModel} 
                  activeToken={activeToken as string}
                  chaosHeaders={chaosHeaders}
                  imposterRoleName={imposterRoleName}
                />
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
