import { useState } from 'react';
import { Input, Dialog, DialogContent, DialogHeader, DialogTitle, Badge, Table, TableHeader, TableRow, TableHead, TableBody, TableCell, ScrollArea, Button } from '@appsimple/ui';
import { useModelData } from '../../data-objects/api/data';
import { Search, Activity, Code2, Clock, Cpu, Wrench } from 'lucide-react';

export function AiLogsPage() {
  const { data: logs, isLoading } = useModelData('AiInvocationLog');
  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [search, setSearch] = useState('');

  const filtered = (logs || []).filter((l: any) => 
    l.id.includes(search) || 
    (l.agentId && l.agentId.includes(search)) ||
    (l.sessionId && l.sessionId.includes(search))
  ).sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6" data-testid="page-ai-logs">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2"><Activity className="w-8 h-8 text-primary" /> Observability Logs</h1>
          <p className="text-muted-foreground mt-2">Trace AI agent prompts, sub-tool invocations, and compute performance.</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            data-testid="input-search-logs"
            placeholder="Search by Session ID or Agent ID..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="border rounded-lg bg-card" data-testid="table-ai-logs" data-state={isLoading ? "loading" : "ready"}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Timestamp</TableHead>
              <TableHead>Agent ID</TableHead>
              <TableHead>Session ID</TableHead>
              <TableHead>Tools Invoked</TableHead>
              <TableHead>Tokens (P+C)</TableHead>
              <TableHead>Latency</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8">Loading logs...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No invocation logs found.</TableCell></TableRow>
            ) : filtered.map((log: any) => (
              <TableRow key={log.id} data-testid={`row-log-${log.id}`}>
                <TableCell className="font-medium">{new Date(log.createdAt).toLocaleString()}</TableCell>
                <TableCell>
                  {log.agentId ? <Badge variant="outline" className="flex w-fit items-center gap-1"><Cpu className="w-3 h-3"/> {log.agentId.substring(0,8)}</Badge> : <span className="text-muted-foreground text-xs">Default</span>}
                </TableCell>
                <TableCell className="text-xs font-mono">{log.sessionId?.substring(0,12) || 'N/A'}</TableCell>
                <TableCell>
                  <div className="flex gap-1 flex-wrap">
                    {(log.toolsInvoked || []).map((t: string, i: number) => (
                      <Badge key={i} variant="secondary" className="text-[10px]"><Wrench className="w-3 h-3 mr-1"/>{t}</Badge>
                    ))}
                    {(!log.toolsInvoked || log.toolsInvoked.length === 0) && <span className="text-muted-foreground text-xs">None</span>}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="text-xs">
                    <span className="text-blue-500">{log.promptTokens || 0}</span> + <span className="text-green-500">{log.completionTokens || 0}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1 text-xs">
                    <Clock className="w-3 h-3 text-muted-foreground" />
                    {log.durationMs}ms
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" onClick={() => setSelectedLog(log)} data-testid={`btn-inspect-log-${log.id}`}>Inspect <Code2 className="w-4 h-4 ml-2"/></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!selectedLog} onOpenChange={(o) => !o && setSelectedLog(null)}>
        <DialogContent className="max-w-4xl h-[80vh] flex flex-col" data-testid="dialog-log-inspector">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" /> Trace Inspector
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 flex-1 overflow-hidden mt-4">
            <div className="border rounded-md flex flex-col bg-muted/10">
              <div className="p-2 border-b font-semibold text-xs bg-muted/30 uppercase tracking-wider text-muted-foreground">Raw Request (Prompt Matrix)</div>
              <ScrollArea className="flex-1 p-4">
                <pre className="text-[10px] font-mono whitespace-pre-wrap text-emerald-600 dark:text-emerald-400">
                  {JSON.stringify(selectedLog?.rawRequest || {}, null, 2)}
                </pre>
              </ScrollArea>
            </div>
            <div className="border rounded-md flex flex-col bg-muted/10">
              <div className="p-2 border-b font-semibold text-xs bg-muted/30 uppercase tracking-wider text-muted-foreground">Raw Response</div>
              <ScrollArea className="flex-1 p-4">
                <pre className="text-[10px] font-mono whitespace-pre-wrap text-indigo-600 dark:text-indigo-400">
                  {JSON.stringify(selectedLog?.rawResponse || {}, null, 2)}
                </pre>
              </ScrollArea>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
