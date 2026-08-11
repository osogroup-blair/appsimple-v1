import { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useTenants, useUpdateTenant, useDeleteTenant, useToggleTenantSubscription, useBulkAssignTenantAppAccess } from '../api/tenants';
import { useApplications } from '../../settings/api/applications';
import { useRoles } from '../../core/api/roles';
import { useUsers, useAssignUserTenant } from '../../core/api/users';
import { CreateUserDialog } from '../../core/components/create-user-dialog';
import { InviteUserDialog } from '../../core/components/invite-user-dialog';
import { 
  Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Badge, 
  Tabs, TabsList, TabsTrigger, TabsContent, Input, Label, Dialog, DialogContent, 
  DialogHeader, DialogTitle, DialogDescription, DialogFooter, Select, SelectTrigger, 
  SelectValue, SelectContent, SelectItem, Table, TableHeader, TableRow, TableHead, TableBody, TableCell, Checkbox
} from '@appsimple/ui';
import { ShieldCheck, ArrowLeft, Loader2, DatabaseZap, TerminalSquare, Trash2, Users, Shield, UserPlus, Mail, Link2, UserMinus } from 'lucide-react';
import { toast } from 'sonner';
import { flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table';

export function TenantDashboardPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const { data: tenants, isLoading: tenantsLoading } = useTenants();
  const { data: applications, isLoading: appsLoading } = useApplications();
  const { data: roles, isLoading: rolesLoading } = useRoles();
  const updateTenant = useUpdateTenant();
  const deleteTenant = useDeleteTenant();
  const toggleSubscription = useToggleTenantSubscription();

  const [saving, setSaving] = useState<string | null>(null);

  const tenant = tenants?.find((t: any) => t.id === id);

  if (tenantsLoading || rolesLoading || appsLoading) {
    return <div className="p-8 flex items-center gap-2"><Loader2 className="animate-spin shrink-0" /> Restoring isolation workspace...</div>;
  }

  if (!tenant) {
    return <div className="p-8 text-destructive">Ecosystem node unlinked or completely disconnected.</div>;
  }

  const handleRoleChange = async (roleId: string) => {
    setSaving("role");
    try {
      await updateTenant.mutateAsync({ id: tenant.id, defaultRoleId: roleId });
      toast.success('Tenant identity bounds successfully updated!');
    } catch {
      toast.error('Failed to orchestrate role bindings.');
    } finally {
      setSaving(null);
    }
  };

  const handleDescriptionChange = async (desc: string) => {
    setSaving("desc");
    try {
      await updateTenant.mutateAsync({ id: tenant.id, description: desc });
      toast.success('Footprint metadata updated');
    } catch {
      toast.error('Failed to sync metadata.');
    } finally {
      setSaving(null);
    }
  };

  const handleDeleteTenant = async () => {
    if (confirm(`Are you absolutely sure you wish to delete the tenant boundary for ${tenant.name}? This will sever all front-end integrations.`)) {
      try {
        await deleteTenant.mutateAsync(tenant.id);
        toast.success('Successfully destroyed tenant boundary.');
        navigate('/admin/tenants');
      } catch (e: any) {
        toast.error(e.message || 'Failed to destroy tenant.');
      }
    }
  };

  const handleToggleSubscription = async (applicationId: string, isConnected: boolean) => {
    setSaving(`app_${applicationId}`);
    try {
      await toggleSubscription.mutateAsync({ id: tenant.id, applicationId, action: isConnected ? 'DISCONNECT' : 'CONNECT' });
      toast.success(`Application structurally ${isConnected ? 'detached' : 'bound'} successfully.`);
    } catch (e: any) {
      toast.error(e.message || 'Failed to sync application subscriptions.');
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="max-w-6xl space-y-6 pb-24" data-testid="page-tenant-dashboard">
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="icon" asChild className="mt-1">
          <Link to="/admin/tenants"><ArrowLeft className="w-5 h-5" /></Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold tracking-tight font-mono text-indigo-500">
             {tenant.name}
          </h1>
          <div className="flex items-center gap-2 mt-2">
             <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-mono tracking-widest text-[10px]">
               CONNECTED
             </Badge>
             <Badge variant="secondary" className="font-mono text-xs text-indigo-500 bg-indigo-50 dark:bg-indigo-500/10">
               @{tenant.name.toLowerCase().replace(/\s+/g, '-')}
             </Badge>
          </div>
        </div>
        <div className="ml-auto">
           <Button variant="ghost" onClick={handleDeleteTenant} className="text-destructive/50 hover:text-destructive hover:bg-destructive/10" data-testid="btn-delete-tenant">
              <Trash2 className="w-4 h-4 mr-2" /> Unmount Node
           </Button>
        </div>
      </div>

      <Tabs defaultValue="settings" className="w-full">
        <TabsList className="bg-muted/50 p-1 w-full justify-start rounded-lg h-12 border">
          <TabsTrigger value="settings" className="data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md px-6" data-testid="tab-trigger-settings">Gateway Rules</TabsTrigger>
          <TabsTrigger value="entitlements" className="data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md px-6" data-testid="tab-trigger-entitlements">Physical Modules</TabsTrigger>
          <TabsTrigger value="users" className="data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md px-6" data-testid="tab-trigger-users">Users</TabsTrigger>
        </TabsList>

        <TabsContent value="settings" className="mt-6 space-y-6">
           <div className="grid md:grid-cols-2 gap-6">
              <Card>
                 <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> Structural Metadata</CardTitle>
                 </CardHeader>
                 <CardContent className="space-y-4">
                    <div className="space-y-2">
                       <Label>Workspace Description</Label>
                       <Input 
                          data-testid="input-tenant-description"
                          defaultValue={tenant.description || ""}
                          onBlur={(e) => handleDescriptionChange(e.target.value)}
                          disabled={saving === "desc"}
                       />
                    </div>
                 </CardContent>
              </Card>

              <Card>
                 <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2"><DatabaseZap className="w-4 h-4" /> Default Role Bridging (Auto-Hook)</CardTitle>
                    <CardDescription>All organically provisioned identities globally bound to this ecosystem automatically inherit this structural array.</CardDescription>
                 </CardHeader>
                 <CardContent>
                    <div className="bg-background border rounded-lg p-2.5 flex items-center gap-3 shadow-inner">
                       <select 
                          data-testid="select-tenant-role"
                          className="bg-transparent text-sm w-full outline-none font-mono"
                          value={tenant.defaultRoleId || ''}
                          onChange={(e) => handleRoleChange(e.target.value)}
                          disabled={saving === "role"}
                       >
                          <option value="" disabled>Select Role Hook...</option>
                          {roles?.map((role: any) => (
                             <option key={role.id} value={role.id}>{role.name}</option>
                          ))}
                       </select>
                       {saving === "role" && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground shrink-0" />}
                    </div>
                 </CardContent>
              </Card>
           </div>
        </TabsContent>

        <TabsContent value="entitlements" className="mt-6">
           <Card>
              <CardHeader>
                 <CardTitle>Physical Application Entitlements</CardTitle>
                 <CardDescription>Explicitly route backend physical nodes logically into this isolated tenant array.</CardDescription>
              </CardHeader>
              <CardContent>
                 <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                   {applications?.map((app: any) => {
                     const isConnected = tenant.subscriptions?.some((sub: any) => sub.applicationId === app.id && sub.status === 'ACTIVE');
                     const isProcessing = saving === `app_${app.id}`;
                     
                     return (
                       <div key={app.id} className="flex flex-col bg-background p-4 rounded-xl border border-border shadow-sm group">
                         <div className="flex items-center gap-2 mb-4">
                           <TerminalSquare className={`w-5 h-5 ${isConnected ? 'text-emerald-500' : 'text-muted-foreground opacity-50'}`} />
                           <span className="font-bold text-sm">{app.name}</span>
                         </div>
                         <div className="mt-auto">
                            <Button 
                               data-testid={`btn-toggle-app-${app.id}`}
                               variant={isConnected ? "outline" : "secondary"} 
                               className={`w-full text-xs font-semibold ${isConnected ? 'hover:bg-destructive hover:text-destructive-foreground border-emerald-500/20 shadow-[0_0_15px_-3px_rgba(16,185,129,0.1)]' : ''}`}
                               onClick={() => handleToggleSubscription(app.id, isConnected)}
                               disabled={isProcessing}
                            >
                               {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : (isConnected ? 'Detach Structural Link' : 'Mount Application Block')}
                            </Button>
                         </div>
                       </div>
                     );
                   })}
                 </div>
              </CardContent>
           </Card>
        </TabsContent>

        <TabsContent value="users" className="mt-6">
           {/* Embedding the exact User Management workspace we scaffolded previously locally inside the tab */}
           <TenantUsersTab tenantId={tenant.id} applications={applications || []} roles={roles || []} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function TenantUsersTab({ tenantId, applications, roles }: { tenantId: string, applications: any[], roles: any[] }) {
  const { data: usersData, isLoading: usersLoading } = useUsers({ tenantId });
  const bulkAssign = useBulkAssignTenantAppAccess();
  const assignTenant = useAssignUserTenant();

  const [rowSelection, setRowSelection] = useState({});
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [selectedAppId, setSelectedAppId] = useState("");
  const [selectedRoleId, setSelectedRoleId] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [bindOpen, setBindOpen] = useState(false);

  const handleRemoveUser = async (userId: string) => {
    try {
      await assignTenant.mutateAsync({ userId, tenantId: null });
      toast.success("User successfully removed from this tenant.");
    } catch {
      toast.error("Failed to remove user.");
    }
  };

  const usersTableData = useMemo(() => usersData || [], [usersData]);

  const columns = useMemo(() => [
    {
      id: "select",
      header: ({ table }: any) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
          className="translate-y-[2px]"
        />
      ),
      cell: ({ row }: any) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
          className="translate-y-[2px]"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "email",
      header: "Identity Profile",
      cell: ({ row }: any) => <div className="font-medium text-sm">{row.getValue("email")}</div>,
    },
    {
      accessorKey: "role",
      header: "Underlying Global Role",
      cell: ({ row }: any) => <Badge variant="outline">{row.original.role?.name || "None"}</Badge>,
    },
    {
      accessorKey: "applications",
      header: "Physically Bound Sub-Nodes",
      cell: ({ row }: any) => {
        const appRoles = row.original.applicationRoles || [];
        if (appRoles.length === 0) return <span className="text-xs text-muted-foreground italic">-</span>;
        return (
          <div className="flex flex-wrap gap-1">
            {appRoles.map((ar: any) => (
              <Badge key={ar.application?.id || ar.id} variant="secondary" className="text-[10px] px-1.5 py-0 h-4 shadow-sm border-border">
                {ar.application?.name || 'Unknown'}: <span className="text-muted-foreground ml-1">{ar.role?.name}</span>
              </Badge>
            ))}
          </div>
        );
      },
    },
    {
      id: "actions",
      cell: ({ row }: any) => (
        <Button 
          data-testid={`btn-remove-user-${row.original.id}`}
          variant="ghost" 
          size="icon" 
          onClick={() => handleRemoveUser(row.original.id)} 
          className="text-destructive hover:bg-destructive/10 hover:text-destructive h-8 w-8 ml-auto flex"
          title="Remove from tenant"
        >
          <UserMinus className="w-4 h-4" />
        </Button>
      ),
    }
  ], []);

  const table = useReactTable({
    data: usersTableData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    onRowSelectionChange: setRowSelection,
    state: { rowSelection },
  });

  const selectedRows = table.getFilteredSelectedRowModel().rows;
  const selectedCount = selectedRows.length;

  const handleBulkSubmit = async () => {
    if (!tenantId || !selectedAppId || !selectedRoleId || selectedCount === 0) return;
    try {
      const userIds = selectedRows.map((r: any) => r.original.id);
      await bulkAssign.mutateAsync({ id: tenantId, userIds, applicationId: selectedAppId, roleId: selectedRoleId });
      toast.success(`Broadcasting constraints to ${selectedCount} native arrays!`);
      setBulkDialogOpen(false);
      setRowSelection({});
    } catch (err: any) {
      toast.error(err.message || "Failed to execute global bulk transaction.");
    }
  };

  if (usersLoading && !usersTableData.length) {
    return <div className="p-12 text-center text-muted-foreground flex flex-col items-center gap-3 border rounded-xl bg-card"><Loader2 className="animate-spin w-6 h-6" /> Fetching memory footprints...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h3 className="text-lg font-medium text-indigo-500 font-mono tracking-tight">Tenant Users</h3>
          <p className="text-sm text-muted-foreground">Manage the users assigned to this tenant workspace.</p>
        </div>
        <div className="flex gap-2">
           <Button variant="outline" size="sm" onClick={() => setBindOpen(true)} className="gap-2 font-semibold" data-testid="btn-bind-existing">
              <Link2 className="w-4 h-4" /> Bind Existing
           </Button>
           <Button variant="outline" size="sm" onClick={() => setInviteOpen(true)} className="gap-2 font-semibold" data-testid="btn-dispatch-invite">
              <Mail className="w-4 h-4" /> Dispatch Invite
           </Button>
           <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-2 font-semibold bg-indigo-600 hover:bg-indigo-700" data-testid="btn-provision-fresh">
              <UserPlus className="w-4 h-4" /> Provision Fresh
           </Button>
        </div>
      </div>

      <div className="bg-card border rounded-xl shadow-sm overflow-hidden border-border/70">
        <Table>
          <TableHeader className="bg-muted/30">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} className="h-10 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} data-testid={`row-tenant-user-${row.original.id}`} data-state={row.getIsSelected() && "selected"} className="hover:bg-muted/10 transition-colors">
                  {row.getVisibleCells().map((cell) => (
                     <TableCell key={cell.id} className="py-2.5">
                       {flexRender(cell.column.columnDef.cell, cell.getContext())}
                     </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-48 text-center bg-muted/5 flex-col flex items-center justify-center gap-2">
                   <Users className="w-8 h-8 text-muted-foreground" />
                   <p className="text-sm font-medium">No users assigned to this tenant.</p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {selectedCount > 0 && (
        <div className="fixed bottom-6 inset-x-0 mx-auto w-fit z-50 animate-in slide-in-from-bottom-5 fade-in duration-300">
          <div className="bg-indigo-950 text-indigo-50 border-indigo-500/30 shadow-2xl border rounded-full pl-6 pr-2 py-2 flex items-center gap-6">
             <div className="flex items-center gap-2 text-sm font-medium tracking-wide">
                <Badge variant="secondary" className="px-2.5 py-1 bg-indigo-500/20 text-indigo-300 border-none font-bold text-sm rounded-full">{selectedCount}</Badge> Rows Identified
             </div>
             <div className="w-px h-6 bg-indigo-500/20" />
             <Button size="sm" className="bg-indigo-500 text-white hover:bg-indigo-600 shadow-md h-9 px-5 gap-2 rounded-full font-bold tracking-wide" onClick={() => setBulkDialogOpen(true)} data-testid="btn-bulk-mutate">
               <TerminalSquare className="w-4 h-4" /> Mutate Access Constraints
             </Button>
          </div>
        </div>
      )}

      {/* Bulk Operation Root Terminal */}
      <Dialog open={bulkDialogOpen} onOpenChange={setBulkDialogOpen}>
        <DialogContent className="border-border">
          <DialogHeader>
             <DialogTitle className="flex items-center gap-2 font-mono text-lg text-indigo-500">
                <Shield className="w-5 h-5" />
                EXECUTE BULK ARRAY MAPPING
             </DialogTitle>
             <DialogDescription>
                Overwriting downstream API structural access arrays for ALL {selectedCount} isolated entities dynamically.
             </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-4 px-1">
             <div className="space-y-2.5">
               <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2"><DatabaseZap className="w-3 h-3" /> Target Application Node</label>
               <Select value={selectedAppId} onValueChange={setSelectedAppId}>
                 <SelectTrigger className="h-11 shadow-sm font-medium">
                   <SelectValue placeholder="Await Physical Node Binding..." />
                 </SelectTrigger>
                 <SelectContent>
                   {applications?.map((app: any) => (
                     <SelectItem key={app.id} value={app.id}>{app.name}</SelectItem>
                   ))}
                 </SelectContent>
               </Select>
             </div>

             <div className="space-y-2.5">
               <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2"><ShieldCheck className="w-3 h-3" /> Inherited Deep Logic Role</label>
               <Select value={selectedRoleId} onValueChange={setSelectedRoleId}>
                 <SelectTrigger className="h-11 shadow-sm font-medium">
                   <SelectValue placeholder="Await Nested Inheritance Array..." />
                 </SelectTrigger>
                 <SelectContent>
                   {roles?.map((role: any) => (
                     <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>
                   ))}
                 </SelectContent>
               </Select>
             </div>
          </div>

          <DialogFooter className="border-t pt-4">
             <Button variant="outline" onClick={() => setBulkDialogOpen(false)}>Abort Sequence</Button>
             <Button onClick={handleBulkSubmit} disabled={bulkAssign.isPending || !selectedAppId || !selectedRoleId} className="bg-indigo-600 hover:bg-indigo-700 shadow-md" data-testid="btn-execute-bulk-assign">
               {bulkAssign.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <TerminalSquare className="w-4 h-4 mr-2" />} 
               Dispatch Transaction
             </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CreateUserDialog open={createOpen} onClose={() => setCreateOpen(false)} defaultTenantId={tenantId} />
      <InviteUserDialog open={inviteOpen} onClose={() => setInviteOpen(false)} defaultTenantId={tenantId} />
      <BindExistingUserDialog open={bindOpen} onClose={() => setBindOpen(false)} tenantId={tenantId} />
    </div>
  );
}

function BindExistingUserDialog({ open, onClose, tenantId }: { open: boolean, onClose: () => void, tenantId: string }) {
  const { data: allUsers, isLoading } = useUsers(); 
  const assignTenant = useAssignUserTenant();
  const [selectedUserId, setSelectedUserId] = useState("");

  const handleBind = async () => {
    if (!selectedUserId) return;
    try {
       await assignTenant.mutateAsync({ userId: selectedUserId, tenantId });
       toast.success("Identity boundary successfully mapped!");
       onClose();
    } catch (e: any) {
       toast.error(e.message || "Failed to tether identity scope.");
    }
  };

  const availableUsers = allUsers?.filter((u: any) => u.tenant?.id !== tenantId) || [];

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Bind Existing Global Identity</DialogTitle>
          <DialogDescription>
            Instantly teleport a functionally orphaned or global user into this isolated Tenant boundary constraint.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-4">
           {isLoading ? (
             <div className="flex items-center gap-2 text-sm text-muted-foreground">
               <Loader2 className="w-4 h-4 animate-spin" /> Surveying global identities...
             </div>
           ) : (
             <div className="space-y-2">
               <Label>Select Identity Signature</Label>
               <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                 <SelectTrigger>
                   <SelectValue placeholder="Select target model..." />
                 </SelectTrigger>
                 <SelectContent>
                   {availableUsers.map((u: any) => (
                     <SelectItem key={u.id} value={u.id}>
                        <div className="flex items-center gap-2">
                           <span className="font-medium text-sm">{u.email}</span>
                           {u.tenant && <span className="text-[10px] text-muted-foreground border px-1 rounded bg-muted/30">Currently: {u.tenant.name}</span>}
                        </div>
                     </SelectItem>
                   ))}
                   {availableUsers.length === 0 && (
                     <SelectItem value="null" disabled>No unbound identities found.</SelectItem>
                   )}
                 </SelectContent>
               </Select>
             </div>
           )}
        </div>

        <DialogFooter className="pt-2">
           <Button variant="outline" onClick={onClose}>Abort</Button>
           <Button 
              onClick={handleBind} 
              disabled={!selectedUserId || assignTenant.isPending}
              className="bg-indigo-600 hover:bg-indigo-700"
           >
              {assignTenant.isPending ? "Executing Loop..." : "Bind Identity Footprint"}
           </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
