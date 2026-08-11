import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
} from "@tanstack/react-table";
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  DataTablePagination,
  DataTableColumnHeader,
  Badge,
  Skeleton,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Switch,
  Button,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@appsimple/ui";
import { Search, TerminalSquare, Activity, Settings, Plus, Trash2, ShieldAlert } from "lucide-react";
import { useSystemLogs, useLoggingRules, useToggleRule, useDeleteRule, useSystemSettings, useUpdateSetting } from "../api/logs";
import type { SystemLog, SystemSetting } from "../api/logs";
import { useRealtime, WS_EVENTS } from '../../../core/realtime/use-realtime';
import { CreateRuleDialog } from "../components/create-rule-dialog";
import { toast } from "sonner";
import { useTenants } from '../../../tenants/api/tenants';

export const columns: ColumnDef<SystemLog>[] = [
  {
    accessorKey: "createdAt",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Timestamp" />,
    cell: ({ row }) => {
      const date = new Date(row.getValue("createdAt"));
      return <div className="text-muted-foreground whitespace-nowrap">{date.toLocaleString()}</div>;
    },
  },
  {
    accessorKey: "severity",
    header: "Severity",
    cell: ({ row }) => {
      const severity = row.getValue("severity") as string;
      const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
        INFO: "secondary",
        WARN: "default", // or warning equivalent
        ERROR: "destructive",
        FATAL: "destructive",
      };
      return (
        <Badge variant={variants[severity]} className="w-16 justify-center text-xs">
          {severity}
        </Badge>
      );
    },
    filterFn: (row, id, value) => {
      if (value === "ALL") return true;
      return row.getValue(id) === value;
    },
  },
  {
    accessorKey: "source",
    header: "Source",
    cell: ({ row }) => <div className="font-mono text-xs">{row.getValue("source")}</div>,
    filterFn: (row, id, value) => {
      if (value === "ALL") return true;
      return row.getValue(id) === value;
    },
  },
  {
    accessorKey: "entity",
    header: "Entity",
    cell: ({ row }) => <div className="text-xs">{row.getValue("entity") || '-'}</div>,
  },
  {
    accessorKey: "user",
    header: "Actor",
    cell: ({ row }) => {
      const user = row.getValue("user") as SystemLog["user"];
      if (!user) return <div className="text-xs text-muted-foreground italic">System</div>;
      
      const displayName = user.firstName 
        ? `${user.firstName} ${user.lastName || ''}`.trim() 
        : user.email.split('@')[0];
        
      return (
        <div className="flex flex-col">
          <span className="text-xs font-medium">{displayName}</span>
          <span className="text-[10px] text-muted-foreground">{user.email}</span>
        </div>
      );
    },
  },
  {
    accessorKey: "action",
    header: "Action",
    cell: ({ row }) => <div className="text-xs font-semibold">{row.getValue("action") || '-'}</div>,
  },
  {
    accessorKey: "message",
    header: "Message",
    cell: ({ row }) => <div className="max-w-[500px] truncate" title={row.getValue("message")}>{row.getValue("message")}</div>,
  },
];

function LogSettingsTab() {
  const { data: rules, isLoading: rulesLoading, isError, error } = useLoggingRules();
  const { data: settings, isLoading: settingsLoading } = useSystemSettings();
  const toggleRule = useToggleRule();
  const deleteRule = useDeleteRule();
  const updateSetting = useUpdateSetting();
  
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const queryClient = useQueryClient();
  useRealtime({
    [WS_EVENTS.RULES_UPDATED]: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-logging-rules"] });
      queryClient.invalidateQueries({ queryKey: ["admin-system-settings"] });
    }
  });

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteRule.mutateAsync(deleteId);
      toast.success("Rule deleted");
    } catch (err: any) {
      toast.error(err.message || "Failed to delete");
    } finally {
      setDeleteId(null);
    }
  };

  const isLoading = rulesLoading || settingsLoading;
  if (isLoading) return <div className="p-8"><Skeleton className="h-[400px] w-full" /></div>;
  
  if (isError) {
    return (
      <div className="bg-card p-6 border rounded-xl shadow-sm flex-1 flex flex-col min-h-0 justify-center">
        <div className="p-4 m-2 xl:mx-24 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg flex flex-col items-center text-center gap-2">
          <ShieldAlert className="w-6 h-6 text-amber-600 mb-1" />
          <span className="font-semibold text-amber-900">Access Denied</span>
          {(error as Error).message}
        </div>
      </div>
    );
  }

  const telemetryMode = settings?.find((s: SystemSetting) => s.key === 'TELEMETRY_MODE')?.value || 'PRODUCTION';

  return (
    <div className="bg-card p-6 border rounded-xl shadow-sm flex-1 flex flex-col min-h-0">
      <div className="flex justify-between items-center mb-6 pb-6 border-b">
        <div>
          <h2 className="text-xl font-semibold mb-2 text-foreground/90">Global Telemetry Mode</h2>
          <p className="text-sm text-muted-foreground">
            {telemetryMode === 'DEBUG' 
              ? "Debug Mode is ON. All incoming gateway traffic is currently being logged, bypassing individual rules."
              : "Production Mode is ON. Only matching, enabled Logging Rules below will generate activity logs."}
          </p>
        </div>
        <div className="flex items-center gap-3 bg-muted/30 p-2 px-4 rounded-lg border">
          <span className={`text-sm font-semibold transition-colors ${telemetryMode === 'PRODUCTION' ? 'text-primary' : 'text-muted-foreground'}`}>Production</span>
          <Switch 
            checked={telemetryMode === 'DEBUG'}
            onCheckedChange={(val) => updateSetting.mutate({ key: 'TELEMETRY_MODE', value: val ? 'DEBUG' : 'PRODUCTION' })}
            disabled={updateSetting.isPending}
          />
          <span className={`text-sm font-semibold transition-colors ${telemetryMode === 'DEBUG' ? 'text-destructive' : 'text-muted-foreground'}`}>Debug</span>
        </div>
      </div>

      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-xl font-semibold mb-2 text-foreground/90">Activity Logging Rules</h2>
          <p className="text-sm text-muted-foreground w-3/4">Enable or disable automatic activity logging for specific modules. Errors from disabled models will still be captured as WARN/ERROR.</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          Create Rule
        </Button>
      </div>
      
      <div className="rounded-md border bg-background flex-1 overflow-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted text-muted-foreground border-b text-left sticky top-0 z-10">
            <tr>
              <th className="p-3 font-medium">App Origin</th>
              <th className="p-3 font-medium">Route Group</th>
              <th className="p-3 font-medium">Method</th>
              <th className="p-3 font-medium">Path Pattern</th>
              <th className="p-3 font-medium">Entity</th>
              <th className="p-3 font-medium">Action</th>
              <th className="p-3 font-medium text-right">Enabled</th>
              <th className="p-3 font-medium w-12 border-l"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rules?.map((rule) => (
              <tr key={rule.id} className="hover:bg-muted/50 transition-colors">
                <td className="p-3 font-semibold text-xs text-primary">{rule.sourceApp}</td>
                <td className="p-3 font-mono text-xs">{rule.routeGroup}</td>
                <td className="p-3"><Badge variant="outline" className="text-[10px]">{rule.method}</Badge></td>
                <td className="p-3 font-mono text-xs text-muted-foreground max-w-[200px] truncate" title={rule.pathPattern}>{rule.pathPattern}</td>
                <td className="p-3">{rule.entity}</td>
                <td className="p-3 font-semibold">{rule.action}</td>
                <td className="p-3 text-right">
                  <Switch 
                    checked={rule.enabled} 
                    onCheckedChange={(val) => toggleRule.mutate({ id: rule.id, enabled: val })}
                    disabled={toggleRule.isPending}
                  />
                </td>
                <td className="p-3 text-center border-l w-12">
                   <Button 
                     variant="ghost" 
                     size="icon" 
                     className="h-7 w-7 text-muted-foreground hover:text-destructive"
                     onClick={() => setDeleteId(rule.id)}
                   >
                     <Trash2 className="w-4 h-4" />
                   </Button>
                </td>
              </tr>
            ))}
            {(!rules || rules.length === 0) && (
              <tr><td colSpan={8} className="p-6 text-center text-muted-foreground">No custom rules configured.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <CreateRuleDialog open={createOpen} onClose={() => setCreateOpen(false)} />

      <AlertDialog open={!!deleteId} onOpenChange={(o) => { if (!o) setDeleteId(null); }}>
         <AlertDialogContent>
           <AlertDialogHeader>
             <AlertDialogTitle>Delete Rule</AlertDialogTitle>
             <AlertDialogDescription>Are you sure you want to permanently delete this telemetry logging rule?</AlertDialogDescription>
           </AlertDialogHeader>
           <AlertDialogFooter>
             <AlertDialogCancel>Cancel</AlertDialogCancel>
             <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
               {deleteRule.isPending ? "Deleting..." : "Delete"}
             </AlertDialogAction>
           </AlertDialogFooter>
         </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function LogsDashboardPage() {
  const queryClient = useQueryClient();
  const { data: logs, isLoading, isError, error } = useSystemLogs();
  const { data: tenants } = useTenants();

  // Real-time: when a new log is ingested, instantly refresh the table
  useRealtime({
    [WS_EVENTS.LOG_CREATED]: () => queryClient.invalidateQueries({ queryKey: ['admin-system-logs'] }),
  });

  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [globalFilter, setGlobalFilter] = useState("");

  const table = useReactTable({
    data: logs || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      globalFilter
    },
    onGlobalFilterChange: setGlobalFilter,
  });

  return (
    <Tabs defaultValue="logs" className="space-y-4 h-full flex flex-col">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Activity className="w-7 h-7 text-primary" />
            Activity & Logs
          </h1>
          <p className="text-muted-foreground mt-2">Centralized telemetry from the API Gateway and frontend apps.</p>
        </div>
        <TabsList>
          <TabsTrigger value="logs" className="flex gap-2"><TerminalSquare className="w-4 h-4" /> Dashboard</TabsTrigger>
          <TabsTrigger value="settings" className="flex gap-2"><Settings className="w-4 h-4" /> Rules Setup</TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="logs" className="flex-1 flex flex-col h-full m-0 p-0 border-0 outline-none">
        <div className="bg-card p-6 border rounded-xl shadow-sm flex-1 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="relative w-72">
               <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
               <Input
                 className="pl-8"
                 placeholder="Search metadata or messages..."
                 value={globalFilter ?? ""}
                 onChange={(e) => setGlobalFilter(e.target.value)}
               />
            </div>
            <div className="flex gap-4">
              <div className="w-40 flex items-center gap-2 text-sm text-muted-foreground">
                 <span>Source: </span>
                 <Select 
                   value={(table.getColumn("source")?.getFilterValue() as string) ?? "ALL"}
                   onValueChange={(val) => table.getColumn("source")?.setFilterValue(val === "ALL" ? undefined : val)}
                 >
                    <SelectTrigger>
                      <SelectValue placeholder="All" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Apps</SelectItem>
                      {tenants?.map((tenant: any) => (
                        <SelectItem key={tenant.id} value={tenant.name}>{tenant.name}</SelectItem>
                      ))}
                      <SelectItem value="unknown">unknown</SelectItem>
                    </SelectContent>
                 </Select>
              </div>
              <div className="w-40 flex items-center gap-2 text-sm text-muted-foreground">
                 <span>Severity: </span>
                 <Select 
                   value={(table.getColumn("severity")?.getFilterValue() as string) ?? "ALL"}
                   onValueChange={(val) => table.getColumn("severity")?.setFilterValue(val === "ALL" ? undefined : val)}
                 >
                    <SelectTrigger>
                      <SelectValue placeholder="All" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All</SelectItem>
                      <SelectItem value="INFO">INFO</SelectItem>
                      <SelectItem value="WARN">WARN</SelectItem>
                      <SelectItem value="ERROR">ERROR</SelectItem>
                      <SelectItem value="FATAL">FATAL</SelectItem>
                    </SelectContent>
                 </Select>
              </div>
            </div>
          </div>

        <div className="rounded-md border bg-background flex-1 overflow-auto">
          <table className="w-full caption-bottom text-sm relative">
            <thead className="[&_tr]:border-b sticky top-0 bg-background shadow-sm z-10">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="h-10 px-4 text-left align-middle font-medium text-muted-foreground whitespace-nowrap">
                      {header.isPlaceholder ? null : (
                        typeof header.column.columnDef.header === 'function' ?
                          header.column.columnDef.header({ column: header.column, header, table }) :
                          header.column.columnDef.header
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="[&_tr:last-child]:border-0 bg-card">
              {isLoading ? (
                 <tr>
                  <td colSpan={columns.length} className="p-4">
                    <div className="space-y-3">
                      <Skeleton className="h-8 w-full" />
                      <Skeleton className="h-8 w-full" />
                      <Skeleton className="h-8 w-full" />
                    </div>
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td colSpan={columns.length} className="p-8">
                     <div className="p-4 m-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg flex flex-col items-center text-center gap-2">
                       <ShieldAlert className="w-6 h-6 text-amber-600 mb-1" />
                       <span className="font-semibold text-amber-900">Access Denied</span>
                       {(error as Error).message}
                     </div>
                  </td>
                </tr>
              ) : table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <React.Fragment key={row.id}>
                    <tr
                      className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted hover:cursor-pointer"
                      onClick={() => setExpandedRowId(expandedRowId === row.id ? null : row.id)}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="p-2 px-4 align-middle">
                          {typeof cell.column.columnDef.cell === 'function' ? 
                            cell.column.columnDef.cell({ row, column: cell.column, cell, getValue: cell.getValue, renderValue: cell.renderValue, table }) :
                            null
                          }
                        </td>
                      ))}
                    </tr>
                    {expandedRowId === row.id && row.original.metadata && (
                      <tr className="bg-muted/20">
                        <td colSpan={columns.length} className="p-4 border-b shadow-inner">
                          <pre className="text-xs overflow-auto max-h-64 rounded-md bg-background p-4 border text-foreground/80 font-mono">
                            {JSON.stringify(row.original.metadata, null, 2)}
                          </pre>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                    No logs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        <div className="mt-4 border-t pt-4">
          <DataTablePagination table={table} />
        </div>
        </div>
      </TabsContent>

      <TabsContent value="settings" className="flex-1 flex flex-col h-full m-0 p-0 border-0 outline-none">
        <LogSettingsTab />
      </TabsContent>
    </Tabs>
  );
}
