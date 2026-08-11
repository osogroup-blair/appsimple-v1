import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@appsimple/ui";
import { toast } from "sonner";
import { useCreateRule } from "../api/logs";

interface CreateRuleDialogProps {
  open: boolean;
  onClose: () => void;
}

export function CreateRuleDialog({ open, onClose }: CreateRuleDialogProps) {
  const createRule = useCreateRule();
  const [sourceApp, setSourceApp] = useState("ALL");
  const [routeGroup, setRouteGroup] = useState("custom");
  const [method, setMethod] = useState("POST");
  const [pathPattern, setPathPattern] = useState("(.*)");
  const [entity, setEntity] = useState("");
  const [action, setAction] = useState("");

  const handleSubmit = async () => {
    if (!entity || !action) {
      toast.error("Entity and Action are required");
      return;
    }

    try {
      await createRule.mutateAsync({
        sourceApp,
        routeGroup,
        method,
        pathPattern,
        entity,
        action,
      });
      toast.success("Logging rule created successfully");
      setEntity("");
      setAction("");
      setPathPattern("(.*)");
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to create rule");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Create Logging Rule</DialogTitle>
          <DialogDescription>
            Configure a new rule to automatically capture Activity Logs when an API request occurs.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-3">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Source App Restrictions</Label>
              <Select value={sourceApp} onValueChange={setSourceApp}>
                <SelectTrigger>
                  <SelectValue placeholder="Target App" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Apps (Wildcard)</SelectItem>
                  <SelectItem value="admin-app">Admin App</SelectItem>
                  <SelectItem value="customer-app">Customer App</SelectItem>
                  <SelectItem value="unknown">Unknown Origin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Route Group ID</Label>
              <Input
                value={routeGroup}
                onChange={(e) => setRouteGroup(e.target.value)}
                placeholder="e.g. data, auth"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div className="space-y-1.5">
              <Label>HTTP Method</Label>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="POST">POST</SelectItem>
                  <SelectItem value="PATCH">PATCH</SelectItem>
                  <SelectItem value="DELETE">DELETE</SelectItem>
                  <SelectItem value="GET">GET</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-1.5">
              <Label>Path Pattern</Label>
              <Input
                value={pathPattern}
                onChange={(e) => setPathPattern(e.target.value)}
                placeholder="e.g. /api/data/(.*)"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Target Entity</Label>
              <Input
                value={entity}
                onChange={(e) => setEntity(e.target.value)}
                placeholder="e.g. User, Role"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Log Action</Label>
              <Input
                value={action}
                onChange={(e) => setAction(e.target.value)}
                placeholder="e.g. CREATE, LOGIN"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={createRule.isPending}>
            {createRule.isPending ? "Creating…" : "Create Rule"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
