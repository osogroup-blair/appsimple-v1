import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@appsimple/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@appsimple/ui";
import { Badge } from "@appsimple/ui";
import { useEffect, useState } from "react";
import { getScopedLogs, type LogMock } from "../api/mock-dashboards";
import { APP_ID } from '../../../config/env';

export function LogsDashboardPage() {
  const [logs, setLogs] = useState<LogMock[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getScopedLogs(APP_ID).then(data => {
      setLogs(data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">System Logs</h1>
        <p className="text-muted-foreground">Read-only view of app-specific errors, API successes, and user activity.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Activity Log</CardTitle>
          <CardDescription>Fetched from Gateway master logs, filtered by App ID (`/api/v1/apps/{"{appId}"}/logs`)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[150px]">Timestamp</TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Message</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={4} className="text-center">Loading logs...</TableCell></TableRow>
                ) : logs.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="text-center">No logs found.</TableCell></TableRow>
                ) : (
                  logs.map(log => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono text-xs whitespace-nowrap">{log.timestamp}</TableCell>
                      <TableCell>
                        <Badge variant={log.level === 'error' ? 'destructive' : log.level === 'warn' ? 'default' : 'secondary'} className={log.level === 'warn' ? 'bg-amber-600' : ''}>
                          {log.level.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{log.source}</TableCell>
                      <TableCell className="text-sm">{log.message}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
