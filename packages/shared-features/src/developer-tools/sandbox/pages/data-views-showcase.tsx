import { useState } from "react";
import type { ColumnDef, SortingState, VisibilityState, ColumnFiltersState } from "@tanstack/react-table";
import { getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";
import { 
  Separator, 
  Badge,
  DataTablePagination,
  DataTableToolbar,
  DataTableColumnHeader
} from "@appsimple/ui";
import { ChevronRight, Database, Folder, FileText } from "lucide-react";

// --- Data Table Setup ---
type Project = {
  id: string;
  name: string;
  status: "active" | "archived" | "draft";
  budget: number;
};

const tableData: Project[] = [
  { id: "PROJ-1", name: "Website Redesign", status: "active", budget: 15000 },
  { id: "PROJ-2", name: "Mobile App V1", status: "draft", budget: 45000 },
  { id: "PROJ-3", name: "Database Migration", status: "archived", budget: 32000 },
  { id: "PROJ-4", name: "Marketing Campaign Q3", status: "active", budget: 8500 },
];

const columns: ColumnDef<Project>[] = [
  {
    accessorKey: "id",
    header: "Project ID",
    cell: ({ row }) => <div className="font-medium">{row.getValue("id")}</div>,
  },
  {
    accessorKey: "name",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Project Name" />,
    cell: ({ row }) => <div>{row.getValue("name")}</div>,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string;
      return (
        <Badge variant={status === "active" ? "default" : status === "draft" ? "secondary" : "outline"} className="capitalize">
          {status}
        </Badge>
      );
    },
  },
  {
    accessorKey: "budget",
    header: () => <div className="text-right">Budget</div>,
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue("budget"));
      const formatted = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
      return <div className="text-right font-medium">{formatted}</div>;
    },
  },
];

// --- Nested Object Data ---
const nestedData = {
  id: "org-1",
  name: "Acme Corp",
  departments: [
    {
      name: "Engineering",
      employees: [
        { name: "Alice Stewart", role: "Frontend Lead" },
        { name: "Bob Jensen", role: "Backend Engineer" }
      ]
    },
    {
      name: "Design",
      employees: [
        { name: "Diana Prince", role: "Product Designer" }
      ]
    }
  ]
};

export function DataViewsShowcase() {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

  const table = useReactTable({
    data: tableData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    state: { sorting, columnFilters, columnVisibility },
  });

  return (
    <div className="space-y-10 pb-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Data Views</h1>
        <p className="text-muted-foreground mt-2">Tables, lists, arrays, and nested object trees.</p>
      </div>

      <Separator />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">Data Table (TanStack React Table)</h2>
        <div className="bg-card p-6 border rounded-xl shadow-sm">
          <DataTableToolbar table={table} />
          <div className="rounded-md border mt-4 mb-4 overflow-hidden">
            <div className="w-full overflow-auto">
              <table className="w-full caption-bottom text-sm">
                <thead className="[&_tr]:border-b bg-muted/50">
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id} className="border-b transition-colors">
                      {headerGroup.headers.map((header) => (
                        <th key={header.id} className="h-10 px-4 text-left align-middle font-medium text-muted-foreground">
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
                <tbody className="[&_tr:last-child]:border-0">
                  {table.getRowModel().rows.map((row) => (
                    <tr key={row.id} className="border-b transition-colors hover:bg-muted/50">
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="p-4 align-middle">
                          {typeof cell.column.columnDef.cell === 'function' ? 
                            cell.column.columnDef.cell({ row, column: cell.column, cell, getValue: cell.getValue, renderValue: cell.renderValue, table }) :
                            null
                          }
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <DataTablePagination table={table} />
        </div>
      </section>

      <Separator />

      <section className="grid md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Simple List Array</h2>
          <div className="border rounded-lg bg-card overflow-hidden">
            <div className="bg-muted/50 px-4 py-3 border-b">
              <h3 className="font-medium text-sm">Recent Documents</h3>
            </div>
            <ul className="divide-y">
              {["Q3 Financial Report.pdf", "Project Scope.docx", "API Design Spec.md", "User Interviews.csv"].map((item, i) => (
                <li key={i} className="px-4 py-3 flex items-center gap-3 hover:bg-muted/50 transition-colors">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Nested Object Tree</h2>
          <div className="border rounded-lg bg-card p-4">
            <div className="flex items-center gap-2 font-semibold">
              <Database className="h-4 w-4 text-primary" />
              {nestedData.name} ({nestedData.id})
            </div>
            <div className="ml-2 mt-2 border-l pl-4 space-y-3">
              {nestedData.departments.map((dept, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Folder className="h-4 w-4" />
                    {dept.name}
                  </div>
                  <ul className="ml-2 pl-4 border-l space-y-2">
                    {dept.employees.map((emp, j) => (
                      <li key={j} className="flex flex-col text-sm">
                        <div className="flex relative shrink-0 overflow-hidden items-center gap-2">
                          <ChevronRight className="h-3 w-3 text-muted-foreground" />
                          <span className="font-medium">{emp.name}</span>
                        </div>
                        <span className="text-xs text-muted-foreground ml-5">{emp.role}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
