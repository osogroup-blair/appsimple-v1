import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Button,
  Input,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@appsimple/ui";
import { toast } from "sonner";
import { useInviteUser, useRoles } from "../api/users";

const inviteUserSchema = z.object({
  email: z.string().email("Invalid email address"),
  roleId: z.string().min(1, "Please select a role"),
});

type InviteUserFormValues = z.infer<typeof inviteUserSchema>;

interface InviteUserDialogProps {
  open: boolean;
  onClose: () => void;
  defaultTenantId?: string;
}

export function InviteUserDialog({ open, onClose, defaultTenantId }: InviteUserDialogProps) {
  const { data: roles, isLoading: rolesLoading } = useRoles();
  const inviteUser = useInviteUser();

  const form = useForm<InviteUserFormValues>({
    resolver: zodResolver(inviteUserSchema),
    defaultValues: { email: "", roleId: "" },
  });

  async function onSubmit(values: InviteUserFormValues) {
    try {
      await inviteUser.mutateAsync({ ...values, tenantId: defaultTenantId });
      toast.success(`Invitation sent rapidly to ${values.email}`);
      form.reset();
      onClose();
    } catch (error: any) {
      toast.error(error.message || "Failed to invite user");
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Invite User</DialogTitle>
          <DialogDescription>
            Send a secure Verification Token allowing an Administrator or Teammate to claim their account.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2" data-testid="form-invite-user">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Address</FormLabel>
                  <FormControl>
                    <Input placeholder="associate@example.com" data-testid="input-invite-user-email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="roleId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assign Role</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    disabled={rolesLoading}
                  >
                    <FormControl>
                      <SelectTrigger data-testid="select-invite-user-role">
                        <SelectValue placeholder={rolesLoading ? "Loading capabilities…" : "Select a system capability map"} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {roles?.map((role: { id: string; name: string }) => (
                        <SelectItem key={role.id} value={role.id}>
                          {role.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={inviteUser.isPending} data-testid="btn-invite-user-submit" data-state={inviteUser.isPending ? "loading" : "idle"}>
                {inviteUser.isPending ? "Dispatching…" : "Dispatch Invite"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
