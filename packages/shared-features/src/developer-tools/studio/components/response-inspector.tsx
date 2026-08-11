import { useStudioStore } from "../store/studio-store";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@appsimple/ui";
import { Clock, HardDrive, CheckCircle2, XCircle } from "lucide-react";

export function ResponseInspector() {
  const store = useStudioStore();

  if (!store.metrics && !store.responsePayload && !store.error && !store.isExecuting) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-muted/20 flex items-center justify-center">
          <HardDrive className="w-8 h-8 opacity-20" />
        </div>
        <div>
          <h3 className="font-semibold text-lg text-foreground">Awaiting Execution</h3>
          <p className="text-sm max-w-xs mt-1">Hit 'Execute' to dispatch the payload and visualize telemetry natively.</p>
        </div>
      </div>
    );
  }

  if (store.isExecuting) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8 space-y-4">
        <div className="w-8 h-8 rounded-full border-4 border-muted-foreground/20 border-t-blue-500 animate-spin" />
        <p className="text-sm font-medium animate-pulse">Awaiting Gateway Resolution...</p>
      </div>
    );
  }

  const isSuccess = store.metrics?.status ? store.metrics.status >= 200 && store.metrics.status < 300 : false;
  
  return (
    <div className="flex-1 flex flex-col h-full bg-background min-h-0 min-w-0">
      <div className="p-4 border-b flex items-center justify-between bg-card shadow-sm z-10">
        <h2 className="font-bold tracking-tight text-sm uppercase text-muted-foreground">Response Context</h2>
        
        {store.metrics && (
           <div className="flex items-center gap-4 text-xs font-mono">
             <span className={`font-bold flex items-center gap-1.5 ${isSuccess ? 'text-green-500' : 'text-red-500'}`}>
               {isSuccess ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
               Status: {store.metrics.status}
             </span>
             <span className="text-muted-foreground flex items-center gap-1.5">
               <Clock className="w-3.5 h-3.5" /> {store.metrics.timeMs}ms
             </span>
             <span className="text-muted-foreground flex items-center gap-1.5">
               <HardDrive className="w-3.5 h-3.5" /> {store.metrics.sizeMb} MB
             </span>
           </div>
        )}
      </div>

      {store.error && !store.responsePayload ? (
         <div className="p-4 bg-destructive/10 text-destructive text-sm font-mono whitespace-pre-wrap overflow-auto m-4 rounded border border-destructive/20">
           {store.error}
         </div>
      ) : (
        <div className="flex-1 overflow-hidden flex flex-col p-4 bg-muted/10">
          <Tabs defaultValue="body" className="flex flex-col h-full">
            <TabsList className="w-fit mb-4 bg-muted/50 border shadow-sm">
              <TabsTrigger value="body" className="data-[state=active]:bg-background">Body</TabsTrigger>
              <TabsTrigger value="headers" className="data-[state=active]:bg-background">Headers</TabsTrigger>
              <TabsTrigger value="raw" className="data-[state=active]:bg-background">Raw</TabsTrigger>
            </TabsList>

            <div className="flex-1 overflow-hidden bg-card border rounded-lg shadow-sm">
              <TabsContent value="body" className="h-full m-0 p-4 overflow-auto">
                <pre className="text-[13px] font-mono text-foreground leading-relaxed whitespace-pre-wrap">
                  {typeof store.responsePayload === 'object' ? JSON.stringify(store.responsePayload, null, 2) : store.responsePayload}
                </pre>
              </TabsContent>
              <TabsContent value="headers" className="h-full m-0 p-4 overflow-auto">
                <div className="space-y-1">
                  {Object.entries(store.responseHeaders || {}).map(([k, v]) => (
                    <div key={k} className="flex gap-4 text-[13px] font-mono border-b border-border/50 py-1.5 last:border-0 hover:bg-muted/30 px-2 rounded">
                      <span className="font-semibold text-muted-foreground w-1/3 truncate">{k}</span>
                      <span className="text-foreground w-2/3 break-all">{v as React.ReactNode}</span>
                    </div>
                  ))}
                </div>
              </TabsContent>
              <TabsContent value="raw" className="h-full m-0 p-4 overflow-auto">
                <pre className="text-[13px] font-mono text-muted-foreground whitespace-pre-wrap">
                  {typeof store.responsePayload === 'object' ? JSON.stringify(store.responsePayload) : store.responsePayload}
                </pre>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      )}
    </div>
  );
}
