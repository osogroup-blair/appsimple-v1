import { useMemo, useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { toast } from "sonner";
import { Trash2, PlusCircle } from "lucide-react";
import { useModelData, useDeleteRecord } from "../api/data";
import { useRealtime, WS_EVENTS } from '../../core/realtime/use-realtime';
import {
  DataTablePagination,
  DataTableColumnHeader,
  Skeleton,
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
import { CreateRecordDialog } from "../components/create-record-dialog";
import { UpdateRecordDialog } from "../components/update-record-dialog";
import { Pencil, Download, RefreshCw } from "lucide-react";
import { useHasPermission } from '../../core/providers/auth-provider';
import { FilterToolbar } from "../components/filter-toolbar";

function DeleteRecordButton({ modelName, id }: { modelName: string; id: string }) {
  const [open, setOpen] = useState(false);
  const deleteRecord = useDeleteRecord(modelName);

  const handleDelete = async () => {
    try {
      await deleteRecord.mutateAsync(id);
      toast.success("Record deleted");
    } catch (err: any) {
      toast.error(err.message || "Failed to delete record");
    }
  };

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 text-muted-foreground hover:text-destructive"
        onClick={() => setOpen(true)}
        data-testid={`btn-delete-record-${id}`}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Record</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete record <code className="text-sm bg-muted px-1 rounded">{id}</code>?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="btn-confirm-delete"
            >
              {deleteRecord.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function DataGridPage() {
  const { modelName } = useParams<{ modelName: string }>();
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error } = useModelData(modelName || "");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [updateOpen, setUpdateOpen] = useState(false);
  const [updateRecord, setUpdateRecord] = useState<Record<string, any> | null>(null);

  const hasWritePermission = useHasPermission(`write:data:${modelName || ""}`);
  const hasDeletePermission = useHasPermission(`delete:data:${modelName || ""}`);

  // Real-time: auto-refresh when any data changes on the server
  useRealtime({
    [WS_EVENTS.DATA_CHANGED]: (payload: any) => {
      if (!payload?.model || payload.model === modelName) {
        queryClient.invalidateQueries({ queryKey: ["admin-model-data", modelName] });
      }
    },
  });

  useEffect(() => {}, []);

  const columnKeys: string[] = useMemo(() => {
    if (!data || data.length === 0) return [];
    return Object.keys(data[0]);
  }, [data]);

  const columns = useMemo<ColumnDef<any>[]>(() => {
    if (!data || data.length === 0) return [];

    const rawKeys = Object.keys(data[0]);
    // Filter out 'UUID' column if 'id' is already present to fix BUG-003 duplicate column issue
    const filteredKeys = rawKeys.includes('id') ? rawKeys.filter(k => k.toLowerCase() !== 'uuid') : rawKeys;

    const dataCols: ColumnDef<any>[] = filteredKeys.map((key) => ({
      accessorKey: key,
      header: ({ column }: any) => <DataTableColumnHeader column={column} title={key} />,
      cell: ({ row }: any) => {
        const val = row.getValue(key);
        if (val === null || val === undefined) return <span className="text-muted-foreground italic">null</span>;
        if (typeof val === "boolean") return (
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${val ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30' : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-900/30'}`}>
            {val ? 'TRUE' : 'FALSE'}
          </span>
        );
        if (typeof val === "object") return <span className="text-xs font-mono">{JSON.stringify(val)}</span>;
        
        // Mock visual progress bars for numeric values
        if (typeof val === "number") {
          const percentage = Math.min(100, Math.max(0, (val / 1000) * 100)); // arbitrary scale for demo
          return (
             <div className="flex items-center gap-3 max-w-[120px]">
               <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                 <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${percentage}%` }} />
               </div>
               <span className="font-mono text-xs">{val}</span>
             </div>
          );
        }

        // Truncate long strings automatically
        const strVal = String(val);
        if (strVal.length > 50) {
          return <div className="max-w-[300px] truncate" title={strVal}>{strVal.substring(0, 50)}...</div>;
        }

        return <div className="max-w-[300px] truncate">{strVal}</div>;
      },
    }));

    // Add action columns if records have an id field, and user has write or delete access
    const hasId = Object.keys(data[0]).includes("id");
    if (hasId && modelName && (hasWritePermission || hasDeletePermission)) {
      dataCols.push({
        id: "actions",
        header: "",
        cell: ({ row }: any) => (
          <div className="flex items-center gap-1">
            {hasWritePermission && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-primary"
                onClick={() => {
                  setUpdateRecord(row.original);
                  setUpdateOpen(true);
                }}
                data-testid={`btn-edit-record-${row.original.id}`}
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            )}
            {hasDeletePermission && (
              <DeleteRecordButton modelName={modelName} id={row.original.id} />
            )}
          </div>
        ),
        enableSorting: false,
        enableHiding: false,
        size: 80,
      });
    }

    return dataCols;
  }, [data, modelName]);

  const table = useReactTable({
    data: data || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: setSorting,
    state: { sorting, globalFilter },
    onGlobalFilterChange: setGlobalFilter,
  });

  const handleExportCSV = () => {
    if (!data || data.length === 0) return;
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map((row: any) => headers.map(h => `"${String(row[h]).replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${modelName}_export.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!modelName) {
    return (
      <div className="flex items-center justify-center p-8 h-full text-muted-foreground">
        Select a model from the sidebar to view its data.
      </div>
    );
  }

  const actionNode = (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm" className="gap-2 bg-background shadow-sm h-9" onClick={handleExportCSV}>
        <Download className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Export CSV</span>
      </Button>
      <Button variant="secondary" size="sm" className="gap-2 shadow-sm h-9 hover:bg-indigo-900 hover:text-white dark:bg-indigo-900 dark:text-white dark:hover:bg-indigo-800 transition-colors"
         onClick={() => queryClient.invalidateQueries({ queryKey: ["admin-model-data", modelName] })}
      >
        <RefreshCw className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Refetch</span>
      </Button>
      {hasWritePermission && (
        <Button className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white min-w-[120px] shadow-sm ml-2 h-9" onClick={() => setCreateOpen(true)} data-testid="btn-add-record">
          <PlusCircle className="h-4 w-4" />
          Add Record
        </Button>
      )}
    </div>
  );

  return (
    <>
    <div className="flex flex-col h-full bg-card" data-testid="page-data-grid" data-state={isLoading ? "loading" : "ready"}>
      <div className="flex-1 p-4 flex flex-col min-h-0 bg-muted/5 overflow-y-auto w-full">
        <div className="flex flex-row flex-nowrap items-center justify-between gap-4 mb-4 w-full">
          <div className="flex-1 w-full max-w-3xl min-w-[200px]">
            <FilterToolbar searchQuery={globalFilter} setSearchQuery={setGlobalFilter} />
          </div>
          <div className="shrink-0 flex items-center">
            {actionNode}
          </div>
        </div>

        <div className="rounded-xl border bg-card flex-1 overflow-auto relative shadow-sm mb-6">
          <table className="w-full caption-bottom text-sm table-fixed min-w-[800px]">
            <thead className="[&_tr]:border-b sticky top-0 bg-background shadow-sm z-10">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="h-10 px-4 text-left align-middle font-medium text-muted-foreground whitespace-nowrap">
                      {header.isPlaceholder ? null : (
                        typeof header.column.columnDef.header === 'function'
                          ? header.column.columnDef.header({ column: header.column, header, table })
                          : header.column.columnDef.header
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="[&_tr:last-child]:border-0 bg-card">
              {isLoading ? (
                <tr>
                  <td colSpan={columns.length || 5} className="h-24 p-4">
                    <div className="space-y-3">
                      <Skeleton className="h-8 w-full" />
                      <Skeleton className="h-8 w-full" />
                      <Skeleton className="h-8 w-full" />
                    </div>
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td colSpan={columns.length || 5} className="h-24 text-center text-destructive">
                    Error loading data: {(error as Error).message}
                  </td>
                </tr>
              ) : table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    data-testid={`row-record-${row.original.id}`}
                    data-state={row.getIsSelected() && "selected"}
                    className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="p-3 align-middle">
                        {typeof cell.column.columnDef.cell === 'function'
                          ? cell.column.columnDef.cell({ row, column: cell.column, cell, getValue: cell.getValue, renderValue: cell.renderValue, table })
                          : null}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length || 5} className="h-24 text-center text-muted-foreground w-full">
                    No records found for this model.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="p-4 border-t bg-card sticky bottom-0 z-20">
        <DataTablePagination table={table} />
      </div>

      <CreateRecordDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        modelName={modelName}
        columns={columnKeys}
      />

      <UpdateRecordDialog
        open={updateOpen}
        onClose={() => { setUpdateOpen(false); setUpdateRecord(null); }}
        modelName={modelName}
        columns={columnKeys}
        record={updateRecord}
      />
    </div>
    </>
  );
}
