import { useState, useMemo } from 'react';
import { ArrowLeft, Save, Play, Mail, Activity } from 'lucide-react';
import { useSaveTemplate, useSendTest } from '../api';

export function TemplateEditor({ 
  template, 
  onClose 
}: { 
  template?: any; 
  onClose: () => void;
}) {
  const [name, setName] = useState(template?.name || '');
  const [channel, setChannel] = useState(template?.channel || 'EMAIL');
  const [subject, setSubject] = useState(template?.subject || '');
  const [body, setBody] = useState(template?.body || '');
  const [isActive] = useState(template?.isActive ?? true);
  
  // Test State
  const [testRecipient, setTestRecipient] = useState('');
  const [testResponse, setTestResponse] = useState<any>(null);

  const saveMutation = useSaveTemplate();
  const testMutation = useSendTest();

  // Dynamically extract variables using Handlebars syntax {{key}}
  const variables = useMemo(() => {
    const regex = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;
    const matches = Array.from(body.matchAll(regex)).map((m: any) => m[1]);
    return Array.from(new Set(matches)); // Unique
  }, [body]);

  const [testVars, setTestVars] = useState<Record<string, string>>({});

  const handleSave = () => {
    saveMutation.mutate({
      id: template?.id,
      payload: { name, channel, subject, body, variables, isActive }
    }, {
      onSuccess: onClose
    });
  };

  const handleTest = () => {
    setTestResponse(null);
    testMutation.mutate({
      templateName: name,
      recipient: testRecipient,
      variables: testVars
    }, {
      onSuccess: (res) => setTestResponse(res),
      onError: (err: any) => setTestResponse({ error: err.message })
    });
  };

  return (
    <div className="flex flex-col h-full animate-in slide-in-from-right-8 duration-300">
      <div className="flex items-center justify-between border-b pb-4 mb-4">
        <button onClick={onClose} className="flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-4 h-4" /> Back to Blueprints
        </button>
        <div className="flex items-center gap-3">
          <button 
            onClick={handleSave} 
            disabled={saveMutation.isPending || !name || !body}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-md font-bold text-sm flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" /> {template ? 'Update Template' : 'Create Template'}
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Editor Left */}
        <div className="flex-1 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Template Identifier</label>
              <input 
                type="text" 
                value={name} 
                onChange={e => setName(e.target.value)} 
                disabled={!!template}
                placeholder="e.g. USER_WELCOME"
                className="w-full border rounded-md px-3 py-2 bg-background font-mono text-sm disabled:opacity-50" 
              />
            </div>
            <div className="space-y-1.5">
               <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Delivery Channel</label>
               <select 
                 value={channel} 
                 onChange={e => setChannel(e.target.value)}
                 className="w-full border rounded-md px-3 py-2 bg-background font-bold text-sm"
               >
                 <option value="EMAIL">Email Network (SMTP)</option>
                 <option value="PUSH">Web/Mobile Push Notification</option>
               </select>
            </div>
          </div>

          <div className="space-y-1.5">
             <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Subject Line / Push Title</label>
             <input 
               type="text" 
               value={subject} 
               onChange={e => setSubject(e.target.value)} 
               placeholder="Optional subject string..."
               className="w-full border rounded-md px-3 py-2 bg-background text-sm" 
             />
          </div>

          <div className="space-y-1.5 flex-1 flex flex-col min-h-[300px]">
             <div className="flex items-center justify-between">
               <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Payload Body (HTML/Markdown)</label>
               <span className="text-[10px] text-muted-foreground border px-2 py-0.5 rounded-full bg-muted/20">
                 Wrap keys in {`{{key}}`}
               </span>
             </div>
             <textarea 
               value={body} 
               onChange={e => setBody(e.target.value)} 
               placeholder="Welcome {{userName}}! Click {{link}} to continue."
               className="flex-1 w-full border rounded-md p-4 bg-zinc-950 text-emerald-400 font-mono text-sm leading-relaxed custom-scrollbar shadow-inner" 
               spellCheck={false}
             />
          </div>
        </div>

        {/* Sidebar Right (Testing & Variables) */}
        <div className="w-full lg:w-80 flex flex-col gap-6">
           <div className="border bg-card rounded-xl shadow-sm p-4">
             <h4 className="font-bold text-sm border-b pb-2 mb-3 flex items-center gap-2">
               <Braces className="w-4 h-4 text-indigo-500" /> Extracted Variables
             </h4>
             {variables.length === 0 ? (
               <p className="text-xs text-muted-foreground text-center py-4">No variables detected in body.</p>
             ) : (
               <div className="space-y-2">
                 {variables.map(v => (
                   <div key={v} className="flex items-center justify-between text-xs bg-muted/50 p-2 rounded border">
                     <span className="font-mono font-bold text-muted-foreground">{v}</span>
                     <span className="text-[10px] uppercase text-emerald-600 bg-emerald-50 px-1 border border-emerald-100 rounded">String</span>
                   </div>
                 ))}
               </div>
             )}
           </div>

           <div className="border bg-zinc-950 text-zinc-300 rounded-xl shadow-sm overflow-hidden">
             <div className="bg-zinc-900 border-b border-zinc-800 p-3 flex items-center gap-2">
               <Activity className="w-4 h-4 text-emerald-400" />
               <h4 className="font-bold text-sm text-white">Sandbox Emulator</h4>
             </div>
             <div className="p-4 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Test Recipient</label>
                  <input 
                    type="text" 
                    value={testRecipient} 
                    onChange={e => setTestRecipient(e.target.value)}
                    placeholder="dev@sandbox.local"
                    className="w-full border border-zinc-800 rounded bg-zinc-900 px-3 py-2 text-xs font-mono outline-none focus:border-indigo-500 text-white" 
                  />
                </div>
                
                {variables.length > 0 && (
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Inject Variables</label>
                    {variables.map(v => (
                      <input 
                        key={v}
                        type="text" 
                        value={testVars[v] || ''} 
                        onChange={e => setTestVars({...testVars, [v]: e.target.value})}
                        placeholder={`Value for ${v}...`}
                        className="w-full border border-zinc-800 rounded bg-zinc-900 px-3 py-1.5 text-xs font-mono outline-none focus:border-indigo-500 text-white" 
                      />
                    ))}
                  </div>
                )}

                <button 
                  onClick={handleTest}
                  disabled={testMutation.isPending || !name || !testRecipient}
                  className="w-full bg-indigo-500 hover:bg-indigo-400 text-white rounded py-2 font-bold text-[11px] uppercase tracking-wider transition-colors shadow flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Play className="w-3 h-3 fill-current" /> Fire Simulation
                </button>

                {testResponse && (
                  <div className={`mt-4 p-3 border rounded text-xs space-y-2 ${testResponse.success ? 'bg-emerald-950/30 border-emerald-900/50 text-emerald-400' : 'bg-red-950/30 border-red-900/50 text-red-400'}`}>
                    <div className="font-bold border-b border-current/20 pb-1 mb-1">Execution Trace</div>
                    {testResponse.success ? (
                      <>
                        <div className="flex items-center gap-1.5"><Mail className="w-3 h-3" /> Ethereal SMTP Successful</div>
                        {testResponse.log?.payload?._metadata?.previewUrl && (
                          <a href={testResponse.log.payload._metadata.previewUrl} target="_blank" rel="noreferrer" className="text-white hover:underline truncate block">
                            View Browser Preview →
                          </a>
                        )}
                      </>
                    ) : (
                      <div className="font-mono">{testResponse.error}</div>
                    )}
                  </div>
                )}
             </div>
           </div>
        </div>
      </div>
    </div>
  );
}

// Ensure Braces is imported at top
import { Braces } from 'lucide-react';
