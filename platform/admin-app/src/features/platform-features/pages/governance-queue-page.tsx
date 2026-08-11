import { useState, useEffect } from "react";
import { Badge, Button } from "@appsimple/ui";
import { Workflow, CheckCircle, XCircle, Clock } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../../app/providers/auth-provider";

type ChangeRequest = {
  id: string;
  title: string;
  description: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  requestor: { firstName: string; lastName: string; email: string };
  application: { name: string };
};

export function GovernanceQueuePage() {
  const [requests, setRequests] = useState<ChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { token } = useAuth();

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/governance/tasks", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to fetch governance queue");
      const data = await res.json();
      setRequests(data);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleAction = async (id: string, action: 'approve' | 'reject') => {
    try {
      const res = await fetch(`/api/admin/governance/tasks/${id}/${action}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || `Failed to ${action} request`);
      }
      toast.success(`Request ${action}d successfully`);
      fetchRequests();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Workflow className="w-6 h-6 text-primary" />
            Governance Queue
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Review and approve schema and configuration changes requested by spoke applications.
          </p>
        </div>
      </div>

      <div className="bg-card border rounded-lg shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Loading queue...</div>
        ) : requests.length === 0 ? (
          <div className="p-12 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-emerald-500" />
            </div>
            <h3 className="font-semibold text-lg">All caught up!</h3>
            <p className="text-muted-foreground text-sm max-w-sm">There are no pending change requests in the governance queue.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {requests.map(req => (
              <div key={req.id} className="p-6 flex flex-col md:flex-row gap-6 md:items-center">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-3">
                    <h3 className="font-semibold text-lg">{req.title}</h3>
                    {req.status === 'PENDING' && <Badge variant="secondary" className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20"><Clock className="w-3 h-3 mr-1"/> Pending</Badge>}
                    {req.status === 'APPROVED' && <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20"><CheckCircle className="w-3 h-3 mr-1"/> Approved</Badge>}
                    {req.status === 'REJECTED' && <Badge variant="secondary" className="bg-red-500/10 text-red-600 border-red-500/20"><XCircle className="w-3 h-3 mr-1"/> Rejected</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">{req.description}</p>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground font-medium pt-2">
                    <span className="bg-muted px-2 py-1 rounded">App: {req.application.name}</span>
                    <span>Requested by: {req.requestor.firstName || req.requestor.email}</span>
                    <span>{new Date(req.createdAt).toLocaleString()}</span>
                  </div>
                </div>
                {req.status === 'PENDING' && (
                  <div className="flex items-center gap-3 shrink-0">
                    <Button variant="outline" className="border-red-500/20 text-red-600 hover:bg-red-500/10" onClick={() => handleAction(req.id, 'reject')}>
                      Reject
                    </Button>
                    <Button variant="default" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => handleAction(req.id, 'approve')}>
                      Approve & Publish
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
