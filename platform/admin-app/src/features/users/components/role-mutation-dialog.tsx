import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@appsimple/ui";
import { useRoles, useUpdateUserRole } from "../api/users";
import { toast } from "sonner";

interface RoleMutationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  user: { id: string; email: string; role: { id: string; name: string } } | null;
}

export function RoleMutationDialog({ isOpen, onClose, user }: RoleMutationDialogProps) {
  const { data: roles, isLoading: rolesLoading } = useRoles();
  const { mutateAsync: updateRole, isPending } = useUpdateUserRole();
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");

  useEffect(() => {
    if (user) {
      setSelectedRoleId(user.role.id);
    }
  }, [user]);

  const handleSave = async () => {
    if (!user || !selectedRoleId) return;
    try {
      await updateRole({ userId: user.id, roleId: selectedRoleId });
      toast.success("User role updated successfully");
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to update role");
    }
  };

  if (!user) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit User Role</DialogTitle>
          <DialogDescription>
            Change the permission level for {user.email}.
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4">
          <Select
            value={selectedRoleId}
            onValueChange={setSelectedRoleId}
            disabled={rolesLoading || isPending}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select a role..." />
            </SelectTrigger>
            <SelectContent>
              {roles?.map((role: { id: string; name: string }) => (
                <SelectItem key={role.id} value={role.id}>
                  {role.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isPending || selectedRoleId === user.role.id}>
            {isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
