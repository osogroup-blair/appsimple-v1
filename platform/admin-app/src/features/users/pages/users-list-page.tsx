import { useState, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRealtime, WS_EVENTS } from '../../../shared-features';
import { useAuth } from "../../../app/providers/auth-provider";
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
import { MoreHorizontal, UserPlus, Trash2, MailPlus } from "lucide-react";
import { toast } from "sonner";
import { Mail } from "lucide-react";

import {
  Button,
  Checkbox,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DataTablePagination,
  DataTableToolbar,
  DataTableColumnHeader,
  Badge,
  Skeleton,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@appsimple/ui";
import { useUsers, useDeleteUser, useInviteUser, useAssignUserTenant } from "../api/users";
import { useTenants } from '../../../shared-features/tenants/api/tenants';
import { useApplications } from '../../../shared-features/settings/api/applications';
import { RoleMutationDialog } from "../components/role-mutation-dialog";
import { CreateUserDialog } from "../components/create-user-dialog";
import { InviteUserDialog } from "../components/invite-user-dialog";
import { ManageAppRolesDialog } from "../components/manage-app-roles-dialog";

export type User = {
  id: string;
  email: string;
  role: { id: string; name: string };
  isVerified?: boolean;
  createdAt: string;
};

function UserRowActions({ user }: { user: User }) {
  const { user: currentUser } = useAuth();
  const deleteUser = useDeleteUser();
  const inviteUser = useInviteUser();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const isSelf = currentUser?.id === user.id;

  const handleDelete = async () => {
    try {
      await deleteUser.mutateAsync(user.id);
      toast.success(`Deleted user: ${user.email}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete user");
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Open menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Actions</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => navigator.clipboard.writeText(user.id)}>
            Copy user ID
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => {
            const event = new CustomEvent('open-role-dialog', { detail: user });
            window.dispatchEvent(event);
          }}>
            Edit global permissions
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => {
            const event = new CustomEvent('open-app-roles-dialog', { detail: user });
            window.dispatchEvent(event);
          }}>
            Manage application bindings
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => {
            const event = new CustomEvent('open-tenant-dialog', { detail: user });
            window.dispatchEvent(event);
          }}>
            Assign logical tenant
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {!user.isVerified && (
            <DropdownMenuItem 
              onClick={async () => {
                const promise = inviteUser.mutateAsync({ email: user.email, roleId: user.role.id });
                toast.promise(promise, {
                  loading: 'Dispatching invite...',
                  success: `Invitation resent to ${user.email}`,
                  error: 'Failed to resend invite'
                });
              }}
            >
              <Mail className="h-4 w-4 mr-2" />
              Resend Invite
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            disabled={isSelf}
            onClick={() => !isSelf && setDeleteOpen(true)}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            {isSelf ? "Cannot delete self" : "Delete user"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{user.email}</strong>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteUser.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export const columns: ColumnDef<User>[] = [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "email",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Email" />,
    cell: ({ row }) => <div className="font-medium">{row.getValue("email")}</div>,
  },
  {
    accessorKey: "applications",
    header: "Applications",
    cell: ({ row }) => {
      const roles = (row.original as any).applicationRoles || [];
      if (roles.length === 0) return <span className="text-xs text-muted-foreground">-</span>;
      return (
        <div className="flex flex-wrap gap-1">
          {roles.map((ar: any) => (
            <Badge key={ar.application?.id || ar.id} variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-muted/50 border-muted">
              {ar.application?.name || 'Unknown'}
            </Badge>
          ))}
        </div>
      );
    },
  },
  {
    accessorKey: "role",
    header: "Role",
    cell: ({ row }) => {
      const user = row.original;
      const roleName = user.role?.name || "UNKNOWN";
      return (
        <Badge variant={roleName.toLowerCase() === "admin" ? "default" : "secondary"} className="capitalize">
          {roleName.toLowerCase()}
        </Badge>
      );
    },
  },
  {
    accessorKey: "tenant",
    header: "Logical Tenant",
    cell: ({ row }) => {
      const tenant = (row.original as any).tenant;
      return tenant ? (
        <Badge variant="outline" className="border-indigo-500/30 text-indigo-600 bg-indigo-500/10 font-mono tracking-tight text-[11px]">
          {tenant.name}
        </Badge>
      ) : (
        <span className="text-xs text-muted-foreground italic">System Detached</span>
      );
    },
  },
  {
    accessorKey: "status",
    header: "State",
    cell: ({ row }) => {
      const user = row.original;
      return (
        <Badge variant={user.isVerified ? "outline" : "secondary"}>
          {user.isVerified ? "Verified" : "Pending Claim"}
        </Badge>
      );
    },
  },
  {
    accessorKey: "createdAt",
    header: "Joined",
    cell: ({ row }) => {
      const date = new Date(row.getValue("createdAt"));
      return <div>{date.toLocaleDateString()}</div>;
    },
  },
  {
    id: "actions",
    cell: ({ row }) => <UserRowActions user={row.original} />,
  },
];

export function UsersListPage() {
  const queryClient = useQueryClient();
  const [tenantFilter, setTenantFilter] = useState<string>('all');
  const [appFilter, setAppFilter] = useState<string>('all');

  const { data: usersData, isLoading, isError, error } = useUsers({
    tenantId: tenantFilter !== 'all' ? tenantFilter : undefined,
    applicationId: appFilter !== 'all' ? appFilter : undefined
  });
  
  const { data: tenantsData } = useTenants();
  const { data: applicationsData } = useApplications();
  
  const [createOpen, setCreateOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

  // Real-time: auto-refresh when any user data changes on the server
  useRealtime({
    [WS_EVENTS.USER_CREATED]: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
    [WS_EVENTS.USER_UPDATED]: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
    [WS_EVENTS.USER_DELETED]: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState({});
  const [globalFilter, setGlobalFilter] = useState("");
  const [mutationUser, setMutationUser] = useState<User | null>(null);
  const [mutationTenantUser, setMutationTenantUser] = useState<User | null>(null);
  const [mutationAppRoleUser, setMutationAppRoleUser] = useState<User | null>(null);

  useState(() => {
    const handleOpenRole = (e: any) => setMutationUser(e.detail);
    const handleOpenTenant = (e: any) => setMutationTenantUser(e.detail);
    const handleOpenAppRole = (e: any) => setMutationAppRoleUser(e.detail);
    window.addEventListener('open-role-dialog', handleOpenRole);
    window.addEventListener('open-tenant-dialog', handleOpenTenant);
    window.addEventListener('open-app-roles-dialog', handleOpenAppRole);
    return () => {
      window.removeEventListener('open-role-dialog', handleOpenRole);
      window.removeEventListener('open-tenant-dialog', handleOpenTenant);
      window.removeEventListener('open-app-roles-dialog', handleOpenAppRole);
    };
  });

  const tableData = useMemo(() => usersData || [], [usersData]);

  const table = useReactTable({
    data: tableData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: "includesString",
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: { sorting, columnFilters, columnVisibility, rowSelection, globalFilter },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Users</h1>
          <p className="text-muted-foreground mt-2">Manage user accounts and permissions.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={() => setInviteOpen(true)} className="gap-2" variant="outline">
            <MailPlus className="h-4 w-4" />
            Invite Member
          </Button>
          <Button onClick={() => setCreateOpen(true)} className="gap-2">
            <UserPlus className="h-4 w-4" />
            Create User
          </Button>
        </div>
      </div>

      <div className="bg-card p-6 border rounded-xl shadow-sm">
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="flex-1">
             <DataTableToolbar table={table} placeholder="Fuzzy search directory..." />
          </div>
          <div className="flex items-center gap-3 shrink-0">
             <div className="text-sm font-medium text-muted-foreground mr-1">Scope:</div>
             <select 
                className="h-9 px-3 rounded-md border border-input bg-background text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={tenantFilter} 
                onChange={e => setTenantFilter(e.target.value)}
             >
                <option value="all">All Logical Tenants</option>
                {tenantsData?.map((t: any) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
             </select>
             <select 
                className="h-9 px-3 rounded-md border border-input bg-background text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={appFilter} 
                onChange={e => setAppFilter(e.target.value)}
             >
                <option value="all">All Physical Applications</option>
                {applicationsData?.map((a: any) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
             </select>
          </div>
        </div>

        <div className="rounded-md border mt-4 mb-4">
          <div className="w-full overflow-auto">
            <table className="w-full caption-bottom text-sm">
              <thead className="[&_tr]:border-b">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id} className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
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
              <tbody className="[&_tr:last-child]:border-0">
                {isLoading ? (
                  <tr>
                    <td colSpan={columns.length} className="h-24 p-4">
                      <div className="space-y-3">
                        <Skeleton className="h-8 w-full" />
                        <Skeleton className="h-8 w-full" />
                        <Skeleton className="h-8 w-full" />
                      </div>
                    </td>
                  </tr>
                ) : isError ? (
                  <tr>
                    <td colSpan={columns.length} className="h-24 text-center text-destructive">
                      Error loading users: {(error as Error).message}
                    </td>
                  </tr>
                ) : table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <tr
                      key={row.id}
                      data-state={row.getIsSelected() && "selected"}
                      className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="p-4 align-middle [&:has([role=checkbox])]:pr-0">
                          {typeof cell.column.columnDef.cell === 'function'
                            ? cell.column.columnDef.cell({ row, column: cell.column, cell, getValue: cell.getValue, renderValue: cell.renderValue, table })
                            : null}
                        </td>
                      ))}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={columns.length} className="h-24 text-center">No results.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <DataTablePagination table={table} />
      </div>

      <CreateUserDialog open={createOpen} onClose={() => setCreateOpen(false)} />
      <InviteUserDialog open={inviteOpen} onClose={() => setInviteOpen(false)} />

      {mutationUser && (
        <RoleMutationDialog
          isOpen={!!mutationUser}
          onClose={() => setMutationUser(null)}
          user={mutationUser}
        />
      )}

      {mutationTenantUser && (
         <AssignTenantDialog 
            isOpen={!!mutationTenantUser}
            onClose={() => setMutationTenantUser(null)}
            user={mutationTenantUser}
            tenants={tenantsData || []}
         />
      )}

      <ManageAppRolesDialog 
        user={mutationAppRoleUser} 
        onClose={() => setMutationAppRoleUser(null)} 
      />
    </div>
  );
}

function AssignTenantDialog({ isOpen, onClose, user, tenants }: { isOpen: boolean, onClose: () => void, user: any, tenants: any[] }) {
  const [selectedTenant, setSelectedTenant] = useState<string>(user.tenantId || "none");
  const assignTenant = useAssignUserTenant();

  const handleSave = async () => {
    try {
      await assignTenant.mutateAsync({ userId: user.id, tenantId: selectedTenant === "none" ? null : selectedTenant });
      toast.success(`Successfully updated tenant bounds for ${user.email}`);
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to update tenant");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign Logical Tenant</DialogTitle>
          <DialogDescription>
            Migrate the architectural bounds for <strong>{user.email}</strong>. This dictates their implicit access profile.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <select 
             className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
             value={selectedTenant}
             onChange={e => setSelectedTenant(e.target.value)}
          >
             <option value="none">System Detached (No Tenant)</option>
             {tenants.map(t => (
               <option key={t.id} value={t.id}>{t.name}</option>
             ))}
          </select>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={assignTenant.isPending}>
            {assignTenant.isPending ? "Assigning..." : "Save Assignment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
