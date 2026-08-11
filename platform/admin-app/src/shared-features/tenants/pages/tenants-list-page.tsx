import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTenants, useCreateTenant } from "../api/tenants";
import { 
  Button, Badge, Dialog, DialogContent, 
  DialogHeader, DialogTitle, DialogTrigger, Input, Label, Skeleton
} from "@appsimple/ui";
import { Plus, TerminalSquare, Loader2, DatabaseZap, Search } from "lucide-react";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { flexRender, getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";

export function TenantsListPage() {
  const navigate = useNavigate();
  const { data: tenants, isLoading, isError } = useTenants();
  const createTenant = useCreateTenant();


  const [isProvisioning, setIsProvisioning] = useState(false);
  const [newTenantName, setNewTenantName] = useState("");
  const [newTenantDesc, setNewTenantDesc] = useState("");
  const [globalFilter, setGlobalFilter] = useState("");

  const handleCreateTenant = async () => {
    if (!newTenantName.trim()) return toast.error("Tenant Name is required.");
    try {
      const created = await createTenant.mutateAsync({ name: newTenantName, description: newTenantDesc });
      toast.success("Ecosystem boundary natively provisioned!");
      setIsProvisioning(false);
      setNewTenantName("");
      setNewTenantDesc("");
      navigate(`/admin/tenants/${created.id}`);
    } catch (e: any) {
      toast.error(e.message || "Failed to provision ecosystem.");
    }
  };

  const columns = useMemo<ColumnDef<any>[]>(() => [
    {
      accessorKey: "name",
      header: "Ecosystem Logical Boundary",
      cell: ({ row }) => (
        <div className="font-bold font-mono text-indigo-500 cursor-pointer hover:underline" onClick={() => navigate(`/admin/tenants/${row.original.id}`)}>
          {row.getValue("name")}
        </div>
      ),
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => <div className="text-muted-foreground">{row.getValue("description") || "Standard workspace footprint."}</div>,
    },
    {
      id: "apps",
      header: "Bound Integrations",
      cell: ({ row }) => {
        const subs = row.original.subscriptions || [];
        const active = subs.filter((s: any) => s.status === 'ACTIVE');
        return (
          <div className="flex items-center gap-2">
            <Badge variant={active.length > 0 ? "outline" : "secondary"} className={active.length > 0 ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : ""}>
              {active.length} Applications
            </Badge>
          </div>
        );
      }
    },
    {
      accessorKey: "defaultRole",
      header: "Global Default Hooks",
      cell: ({ row }) => row.original.defaultRole ? (
         <Badge variant="default" className="text-[11px] h-5 px-1.5">{row.original.defaultRole.name}</Badge>
      ) : <span className="text-xs italic text-muted-foreground">Unbound</span>,
    },
    {
      id: "actions",
      cell: ({ row }) => (
         <Button variant="outline" size="sm" onClick={() => navigate(`/admin/tenants/${row.original.id}`)}>
           Manage Gateway
         </Button>
      ),
    }
  ], [navigate]);

  const tableData = useMemo(() => tenants || [], [tenants]);

  const table = useReactTable({
    data: tableData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: {
      globalFilter,
    },
    onGlobalFilterChange: setGlobalFilter,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
             <DatabaseZap className="w-8 h-8 text-indigo-500" />
             Tenant Gateways
          </h1>
          <p className="text-muted-foreground mt-2">Manage all the structurally separated footprints globally mapped into the monorepo.</p>
        </div>

        <div className="flex items-center gap-3">
          <Dialog open={isProvisioning} onOpenChange={setIsProvisioning}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-indigo-500 hover:bg-indigo-600">
                <Plus className="w-4 h-4" /> Provision Sub-Tenant
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Provision Logical Boundary</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Ecosystem Name</Label>
                  <Input placeholder="e.g. Acme Corp" value={newTenantName} onChange={(e) => setNewTenantName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Telemetry Descriptor</Label>
                  <Input placeholder="Client deployment workspace" value={newTenantDesc} onChange={(e) => setNewTenantDesc(e.target.value)} />
                </div>
                <Button className="w-full gap-2 bg-indigo-500 hover:bg-indigo-600" onClick={handleCreateTenant} disabled={createTenant.isPending}>
                  {createTenant.isPending ? <Loader2 className="animate-spin w-4 h-4" /> : <TerminalSquare className="w-4 h-4" />} Create Root Workspace
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="bg-card p-6 border rounded-xl shadow-sm space-y-4">
         <div className="flex items-center gap-2 max-w-sm">
            <Search className="w-4 h-4 text-muted-foreground absolute ml-3" />
            <Input 
               placeholder="Filter all ecosystems..." 
               className="pl-9"
               value={globalFilter}
               onChange={(e) => setGlobalFilter(e.target.value)} 
            />
         </div>

         <div className="overflow-hidden border rounded-lg">
            <table className="w-full caption-bottom text-sm">
              <thead className="[&_tr]:border-b bg-muted/50">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} className="h-12 px-4 text-left align-middle font-medium text-muted-foreground whitespace-nowrap">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="[&_tr:last-child]:border-0 divide-y">
                {isLoading ? (
                  <tr>
                    <td colSpan={columns.length} className="p-4">
                       <div className="space-y-2">
                          <Skeleton className="h-10 w-full" />
                          <Skeleton className="h-10 w-full" />
                       </div>
                    </td>
                  </tr>
                ) : isError ? (
                  <tr>
                    <td colSpan={columns.length} className="h-24 text-center text-destructive">Error loading ecosystems</td>
                  </tr>
                ) : table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <tr key={row.id} className="hover:bg-muted/50">
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="p-4 align-middle">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={columns.length} className="h-24 text-center">No ecosystems exist.</td>
                  </tr>
                )}
              </tbody>
            </table>
         </div>
      </div>
    </div>
  );
}
