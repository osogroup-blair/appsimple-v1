import { useState } from 'react';
import { Card, Badge } from '@appsimple/ui';
import { BellRing, Mail, LayoutTemplate, Activity, Send, History, Plus } from 'lucide-react';
import { useTemplates, useTelemetryLogs } from '../api';
import { TemplateEditor } from '../components/template-editor';

export function NotificationsPage() {
  const [activeTab, setActiveTab] = useState<'TEMPLATES' | 'LOGS'>('TEMPLATES');
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  
  const { data: templates, isLoading: tempLoading } = useTemplates();
  const { data: logs, isLoading: logsLoading } = useTelemetryLogs();

  return (
    <div className="flex flex-col h-full min-h-[calc(100vh-8rem)]">
      <div className="flex flex-col gap-2 mb-6">
        <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <div className="p-2 bg-indigo-500/10 rounded-xl text-indigo-500">
            <BellRing className="w-7 h-7" />
          </div>
          Notification Engine
        </h2>
        <p className="text-muted-foreground text-lg max-w-3xl">
          Visual multi-channel communications gateway. Author system templates and monitor absolute outbound telemetry logs.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-4 border-b pb-4 mb-6">
        <button 
          onClick={() => setActiveTab('TEMPLATES')}
          className={`px-4 py-2 font-bold text-sm rounded-md transition-all flex items-center gap-2 ${activeTab === 'TEMPLATES' ? 'bg-indigo-500 text-white shadow-sm' : 'text-muted-foreground hover:bg-muted'}`}
        >
          <LayoutTemplate className="w-4 h-4" /> Templates
        </button>
        <button 
          onClick={() => setActiveTab('LOGS')}
          className={`px-4 py-2 font-bold text-sm rounded-md transition-all flex items-center gap-2 ${activeTab === 'LOGS' ? 'bg-zinc-800 text-white shadow-sm' : 'text-muted-foreground hover:bg-muted'}`}
        >
          <Activity className="w-4 h-4" /> Telemetry Logs
        </button>
      </div>

      <div className="flex-1">
        {isEditing && (
          <TemplateEditor 
            template={selectedTemplate} 
            onClose={() => {
              setIsEditing(false);
              setSelectedTemplate(null);
            }} 
          />
        )}

        {!isEditing && activeTab === 'TEMPLATES' && (
          <div className="space-y-4">
             <div className="flex justify-between items-center bg-card border shadow-sm p-4 rounded-xl">
                <div>
                   <h3 className="font-bold">Active Blueprints</h3>
                   <p className="text-sm text-muted-foreground">Manage your Email and Push templates.</p>
                </div>
                <button 
                  onClick={() => setIsEditing(true)}
                  className="bg-primary text-primary-foreground px-4 py-2 rounded-md font-bold text-sm hover:bg-primary/90 flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Create Blueprint
                </button>
             </div>
             {tempLoading ? (
               <div className="animate-pulse p-8 text-center text-muted-foreground">Loading Blueprints...</div>
             ) : (
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                 {templates?.map((t: any) => (
                   <Card 
                     key={t.id} 
                     onClick={() => { setSelectedTemplate(t); setIsEditing(true); }}
                     className="p-5 flex flex-col gap-3 hover:shadow-md transition-shadow cursor-pointer border-indigo-100 hover:border-indigo-300"
                   >
                     <div className="flex justify-between items-start">
                       <Badge variant="outline" className={t.channel === 'EMAIL' ? 'text-blue-600 bg-blue-50 border-blue-200' : 'text-purple-600 bg-purple-50 border-purple-200'}>
                         {t.channel === 'EMAIL' ? <Mail className="w-3 h-3 mr-1 inline" /> : <Send className="w-3 h-3 mr-1 inline" />}
                         {t.channel}
                       </Badge>
                       <Badge variant={t.isActive ? "default" : "secondary"}>
                         {t.isActive ? 'Active' : 'Draft'}
                       </Badge>
                     </div>
                     <h3 className="font-bold text-lg">{t.name}</h3>
                     <p className="text-sm text-muted-foreground line-clamp-2 min-h-[40px] border-l-2 pl-2">
                       {t.subject || 'No Subject Defined'}
                     </p>
                     <div className="pt-2 flex flex-wrap gap-1 mt-auto">
                        {t.variables.map((v: string) => (
                          <span key={v} className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded text-muted-foreground">
                            {`{{${v}}}`}
                          </span>
                        ))}
                     </div>
                   </Card>
                 ))}
               </div>
             )}
          </div>
        )}

        {!isEditing && activeTab === 'LOGS' && (
          <Card className="overflow-hidden border shadow-sm">
             <div className="bg-muted/30 p-4 border-b flex items-center justify-between">
               <h3 className="font-bold flex items-center gap-2"><History className="w-4 h-4" /> Outbound History</h3>
             </div>
             <div className="overflow-x-auto">
               <table className="w-full text-sm text-left">
                 <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b">
                   <tr>
                     <th className="px-4 py-3">Timestamp</th>
                     <th className="px-4 py-3">Template</th>
                     <th className="px-4 py-3">Recipient</th>
                     <th className="px-4 py-3">Status</th>
                     <th className="px-4 py-3">Trace</th>
                   </tr>
                 </thead>
                 <tbody>
                   {logsLoading && <tr><td colSpan={5} className="p-4 text-center text-muted-foreground animate-pulse">Scanning telemetry...</td></tr>}
                   {logs?.map((l: any) => (
                     <tr key={l.id} className="border-b last:border-0 hover:bg-muted/20">
                       <td className="px-4 py-3 font-mono text-xs">{new Date(l.createdAt).toLocaleString()}</td>
                       <td className="px-4 py-3 font-medium">{l.templateName}</td>
                       <td className="px-4 py-3 text-muted-foreground">{l.recipient}</td>
                       <td className="px-4 py-3">
                          <Badge variant={l.status === 'SENT' ? 'default' : l.status === 'FAILED' ? 'destructive' : 'secondary'} className="text-[10px]">
                            {l.status}
                          </Badge>
                       </td>
                       <td className="px-4 py-3">
                          {l.payload?._metadata?.previewUrl ? (
                             <a href={l.payload._metadata.previewUrl} target="_blank" rel="noreferrer" className="text-indigo-500 hover:underline inline-flex items-center gap-1 font-medium">
                               <Mail className="w-3 h-3" /> Ethereal Preview
                             </a>
                          ) : (
                             <span className="text-muted-foreground font-mono text-[10px] truncate max-w-[150px] inline-block">{l.error || 'N/A'}</span>
                          )}
                       </td>
                     </tr>
                   ))}
                  {logs?.length === 0 && (
                    <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No outbound history recorded.</td></tr>
                  )}
                 </tbody>
               </table>
             </div>
          </Card>
        )}
      </div>
    </div>
  );
}
