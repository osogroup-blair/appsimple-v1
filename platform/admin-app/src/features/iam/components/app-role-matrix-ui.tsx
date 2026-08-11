import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../../app/providers/auth-provider";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Badge, Button, Select, SelectTrigger, SelectValue, SelectContent, SelectItem, Input } from "@appsimple/ui";
import { KeyRound, Search } from "lucide-react";

export function AppRoleMatrixUI() {
  const [searchQuery, setSearchQuery] = useState("");
  const queryClient = useQueryClient();
  const { token } = useAuth();
  
  const getHeaders = () => ({
    "Content-Type": "application/json",
    "x-app-source": "admin-app",
    "Authorization": `Bearer ${token}`
  });

  // 1. Fetch Users
  const { data: usersData, isLoading: loadingUsers } = useQuery({
    queryKey: ["iam-users"],
    queryFn: async () => {
      const res = await fetch("/api/admin/users", { headers: getHeaders() });
      if (!res.ok) throw new Error("Failed to fetch users");
      return res.json();
    },
    enabled: !!token
  });

  // 2. Fetch Global Roles
  const { data: rolesData, isLoading: loadingRoles } = useQuery({
    queryKey: ["iam-roles"],
    queryFn: async () => {
      const res = await fetch("/api/rbac/roles", { headers: getHeaders() });
      if (!res.ok) throw new Error("Failed to fetch roles");
      return res.json();
    },
    enabled: !!token
  });

  // 3. Fetch Connected Apps
  const { data: appsData, isLoading: loadingApps } = useQuery({
    queryKey: ["iam-apps"],
    queryFn: async () => {
      const res = await fetch("/api/admin/applications", { headers: getHeaders() });
      if (!res.ok) throw new Error("Failed to fetch applications");
      return res.json();
    },
    enabled: !!token
  });

  const assignRoleMutation = useMutation({
    mutationFn: async ({ userId, applicationId, roleId }: any) => {
      const res = await fetch(`/api/admin/users/${userId}/app-roles`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ applicationId, roleId })
      });
      if (!res.ok) throw new Error("Failed to assign role");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["iam-users"] })
  });

  const revokeRoleMutation = useMutation({
    mutationFn: async ({ userId, applicationId, roleId }: any) => {
      const res = await fetch(`/api/admin/users/${userId}/app-roles/${applicationId}/${roleId}`, {
        method: "DELETE",
        headers: getHeaders()
      });
      if (!res.ok) throw new Error("Failed to revoke role");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["iam-users"] })
  });

  const isLoading = loadingUsers || loadingRoles || loadingApps;

  if (isLoading) {
    return <div className="p-12 text-center text-muted-foreground animate-pulse">Computing Entity Matrix...</div>;
  }

  const users = usersData?.data || [];
  const roles = rolesData?.data || [];
  const applications = appsData?.applications || [];

  const filteredUsers = users.filter((u: any) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const name = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
    return u.email.toLowerCase().includes(query) || name.includes(query);
  });

  return (
    <div className="flex flex-col h-full bg-background border rounded-md" data-testid="page-app-role-matrix">
      <div className="p-4 border-b bg-card/50 flex items-center justify-between">
         <div>
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-primary" />
              Application Role Assignments
            </h3>
            <p className="text-sm text-foreground/70">Toggle explicit permissions scoping Identity bindings uniquely per Application target.</p>
         </div>
         <div className="flex items-center gap-3">
             <div className="relative w-[280px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                   data-testid="input-search-matrix"
                   placeholder="Search identity or email..." 
                   className="pl-9 h-9 bg-background focus-visible:ring-1"
                   value={searchQuery}
                   onChange={e => setSearchQuery(e.target.value)}
                />
             </div>
             <Button variant="outline" size="sm" className="h-9 shrink-0" onClick={() => queryClient.invalidateQueries({ queryKey: ["iam-users"] })} data-testid="btn-refresh-matrix">
               Refresh Topology
             </Button>
         </div>
      </div>

      <div className="flex-1 overflow-auto custom-scrollbar">
        <Table data-testid="table-app-role-matrix" data-state={isLoading ? "loading" : "ready"}>
          <TableHeader className="bg-muted/50 sticky top-0 z-10">
            <TableRow>
              <TableHead className="w-[300px]">Identity (User)</TableHead>
              <TableHead className="w-[150px]">Global Identity Role</TableHead>
              {applications.map((app: any) => (
                <TableHead key={app.id} className="text-center min-w-[200px]">
                  {app.name}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.length === 0 ? (
               <TableRow>
                 <TableCell colSpan={applications.length + 2} className="h-32 text-center text-muted-foreground">
                    No matrix identities found matching your search.
                 </TableCell>
                </TableRow>
             ) : filteredUsers.map((user: any) => (
              <TableRow key={user.id} className="group transition-colors hover:bg-muted/30" data-testid={`row-matrix-user-${user.id}`}>
                <TableCell>
                  <div className="font-medium">{user.firstName ? `${user.firstName} ${user.lastName || ''}` : user.email}</div>
                  <div className="text-xs text-muted-foreground">{user.email}</div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5">
                    {user.role?.name || "None"}
                  </Badge>
                </TableCell>
                
                {applications.map((app: any) => {
                   // Search to see if user has a targeted UserApplicationRole for this app
                   const activeAppRole = user.applicationRoles?.find((ar: any) => ar.applicationId === app.id);
                   
                   return (
                     <TableCell key={app.id} className="text-center border-l bg-card/10 align-top">
                        {activeAppRole ? (
                           <div className="flex flex-col items-center gap-2">
                              <Badge className="bg-indigo-500 hover:bg-indigo-600">
                                {activeAppRole.role?.name || "Granted"}
                              </Badge>
                              <Button 
                                data-testid={`btn-revoke-role-${user.id}-${app.id}`}
                                variant="ghost" 
                                size="sm" 
                                className="h-6 text-[10px] text-destructive hover:bg-destructive/10"
                                disabled={revokeRoleMutation.isPending}
                                onClick={() => revokeRoleMutation.mutate({ userId: user.id, applicationId: app.id, roleId: activeAppRole.roleId })}
                              >
                                Revoke
                              </Button>
                           </div>
                        ) : (
                           <div className="flex flex-col items-center gap-2">
                              {user.role?.name === "Super Admin" ? (
                                <Badge variant="outline" className="text-muted-foreground border-dashed">
                                  Global Admin
                                </Badge>
                              ) : (
                                <Select 
                                  disabled={assignRoleMutation.isPending}
                                  onValueChange={(val) => assignRoleMutation.mutate({ userId: user.id, applicationId: app.id, roleId: val })}
                                >
                                  <SelectTrigger className="h-7 text-xs w-[120px] bg-background" data-testid={`select-assign-role-${user.id}-${app.id}`}>
                                    <SelectValue placeholder="Excluded" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {roles.map((sr: any) => (
                                      <SelectItem key={sr.id} value={sr.id} className="text-xs">{sr.name}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                           </div>
                        )}
                     </TableCell>
                   );
                })}

              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
