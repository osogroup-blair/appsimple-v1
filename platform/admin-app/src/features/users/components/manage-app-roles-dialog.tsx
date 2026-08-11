import { useState } from "react";
import { useRoles, useAssignAppRole, useRevokeAppRole } from "../api/users";
import { useApplications } from '../../../shared-features/settings/api/applications';
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
  Button, Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
  Badge
} from "@appsimple/ui";
import { Trash2, Plus, Shield } from "lucide-react";
import { toast } from "sonner";

interface ManageAppRolesDialogProps {
  user: any | null;
  onClose: () => void;
}

export function ManageAppRolesDialog({ user, onClose }: ManageAppRolesDialogProps) {
  const [selectedApp, setSelectedApp] = useState<string>("");
  const [selectedRole, setSelectedRole] = useState<string>("");

  const { data: roles } = useRoles();
  const { data: applications } = useApplications();
  const assignRole = useAssignAppRole();
  const revokeRole = useRevokeAppRole();

  if (!user) return null;

  const handleAssign = async () => {
    if (!selectedApp || !selectedRole) {
      toast.error("Please select both an application and a role.");
      return;
    }
    try {
      await assignRole.mutateAsync({ userId: user.id, applicationId: selectedApp, roleId: selectedRole });
      toast.success("Application role assigned successfully.");
      setSelectedApp("");
      setSelectedRole("");
    } catch (err: any) {
      toast.error(err.message || "Failed to assign role");
    }
  };

  const handleRevoke = async (applicationId: string, roleId: string) => {
    try {
      await revokeRole.mutateAsync({ userId: user.id, applicationId, roleId });
      toast.success("Application role revoked successfully.");
    } catch (err: any) {
      toast.error(err.message || "Failed to revoke role");
    }
  };

  return (
    <Dialog open={!!user} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-500" />
            Application Separation Boundaries
          </DialogTitle>
          <DialogDescription>
            Manage isolated permissions for <b>{user.email}</b> across individual physical Applications. App roles completely override the user's global role for that specific application domain.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="flex items-end gap-4 p-4 bg-muted/30 border rounded-lg">
            <div className="flex-1 space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Target Application</label>
              <Select value={selectedApp} onValueChange={setSelectedApp}>
                <SelectTrigger className="bg-background">
                  <SelectValue placeholder="Select Application" />
                </SelectTrigger>
                <SelectContent>
                  {applications?.map((a: any) => (
                    <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1 space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Isolation Role</label>
              <Select value={selectedRole} onValueChange={setSelectedRole}>
                <SelectTrigger className="bg-background">
                  <SelectValue placeholder="Select Role" />
                </SelectTrigger>
                <SelectContent>
                  {roles?.map((r: any) => (
                    <SelectItem key={r.id} value={r.id}>{r.name} {r.applicationName ? `(Scoped: ${r.applicationName})` : '(Global Template)'}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button className="shrink-0 gap-2 h-10" onClick={handleAssign} disabled={assignRole.isPending || !selectedApp || !selectedRole}>
              <Plus className="w-4 h-4" /> Binding
            </Button>
          </div>

          <div className="space-y-3">
            <h4 className="font-semibold text-sm">Active Bindings</h4>
            {user.applicationRoles?.length > 0 ? (
              <div className="border rounded-md divide-y divide-border/50">
                {user.applicationRoles.map((ar: any) => (
                  <div key={`${ar.applicationId}-${ar.roleId}`} className="flex items-center justify-between p-3 hover:bg-muted/30">
                    <div>
                      <div className="font-medium text-sm flex items-center gap-2">
                        {ar.application?.name || 'Unknown App'}
                        <Badge variant="outline" className="text-[10px] font-mono border-indigo-500/30 text-indigo-600 bg-indigo-500/10">
                          {ar.role?.name || 'Unknown Role'}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">App ID: {ar.applicationId}</div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => handleRevoke(ar.applicationId, ar.roleId)}
                      disabled={revokeRole.isPending}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground italic p-4 text-center border rounded-md border-dashed">
                This user has no explicit application isolation bindings. They will rely purely on their Global Role.
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
