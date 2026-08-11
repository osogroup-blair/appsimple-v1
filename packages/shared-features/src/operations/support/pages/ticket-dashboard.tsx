import { useState } from "react";
import { Link } from "react-router-dom";
import { 
  Card, CardHeader, 
  Button, Badge, Skeleton, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Tabs, TabsList, TabsTrigger
} from "@appsimple/ui";
import { useTickets, useUpdateTicketStatus, useReviewFixAttempt, useTicketMetrics, useDeleteTicket, type SupportTicket } from "../api/tickets";
import { useTenants } from '../../../tenants/api/tenants';
import { useApplications } from '../../../settings/api/applications';
import { ExternalLink, Filter, Search, CheckCircle2, RotateCcw, Building2, LayoutGrid, BrainCircuit, Wrench, ShieldAlert, Trash2, AlertTriangle } from "lucide-react";
import { GeneratePromptModal } from "../components/generate-prompt-modal";

const getStatusColor = (status: string) => {
  switch (status) {
    case 'OPEN': return 'border-blue-500 text-blue-500';
    case 'TRIAGING': return 'border-purple-500 text-purple-500 bg-purple-500/10 animate-pulse';
    case 'ASSIGNED': return 'border-indigo-500 text-indigo-500';
    case 'FIX_IN_PROGRESS': return 'border-amber-500 text-amber-500 bg-amber-500/10';
    case 'NEEDS_REVIEW': return 'border-red-500 text-red-500 bg-red-500/10';
    case 'VERIFIED': return 'border-emerald-500 text-emerald-500';
    case 'RESOLVED': return 'border-emerald-700 text-emerald-700';
    case 'CLOSED': return 'border-muted-foreground text-muted-foreground';
    default: return 'border-primary text-primary';
  }
};

const getSeverityColor = (severity: string) => {
  switch (severity) {
    case 'BLOCKING': return 'bg-destructive/10 text-destructive border-destructive/20';
    case 'BROKEN': return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
    case 'DEGRADED': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
    case 'COSMETIC': return 'bg-muted text-muted-foreground border-border';
    default: return 'bg-primary/10 text-primary border-primary/20';
  }
};

export function TicketDashboardPage() {
  const [activeTab, setActiveTab] = useState("all");
  const [tenantFilter, setTenantFilter] = useState<string>("ALL");
  const [appFilter, setAppFilter] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [promptTicket, setPromptTicket] = useState<any>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  
  const { data: tenants } = useTenants();
  const { data: applications } = useApplications();
  
  const { data: tickets, isLoading } = useTickets("ALL", appFilter, tenantFilter);
  const { data: metrics } = useTicketMetrics();
  const { mutate: updateTicket, isPending } = useUpdateTicketStatus();
  const { mutate: reviewFix, isPending: isReviewing } = useReviewFixAttempt();
  const { mutate: deleteTicket, isPending: isDeleting } = useDeleteTicket();

  const handleResolve = (id: string) => {
    updateTicket({ id, status: 'RESOLVED' });
  };

  const handleFixReview = (ticketId: string, attemptId: string, action: 'approve' | 'reject') => {
    reviewFix({ attemptId, action, ticketId, note: action === 'reject' ? 'Manual rejection by admin' : undefined });
  };

  const handleDelete = (id: string) => {
    deleteTicket(id, { onSuccess: () => setDeleteConfirmId(null) });
  };

  const filteredTickets = tickets?.filter((t: SupportTicket) => {
    const matchesSearch = t.subject.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          t.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (!matchesSearch) return false;

    if (activeTab === "all") return t.status !== "RESOLVED" && t.status !== "CLOSED";
    if (activeTab === "review") return t.status === "NEEDS_REVIEW";
    if (activeTab === "config") return t.fixTrack === "CONFIG_AUTO" && t.status !== "RESOLVED" && t.status !== "CLOSED";
    if (activeTab === "code") return t.fixTrack === "CODE_MANUAL" && t.status !== "RESOLVED" && t.status !== "CLOSED";
    if (activeTab === "resolved") return t.status === "RESOLVED" || t.status === "CLOSED";
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Bug Triage</h1>
          <p className="text-muted-foreground">Manage automated incoming tickets and AI-driven resolution tasks.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-card cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => setActiveTab("all")}>
          <CardHeader className="p-4 pb-2">
            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2"><ShieldAlert className="w-4 h-4 text-red-500" /> Active Issues</p>
            <h3 className="text-2xl font-bold">{metrics?.totalActive || 0}</h3>
          </CardHeader>
        </Card>
        <Card className="bg-card">
          <CardHeader className="p-4 pb-2">
            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> 7d Velocity</p>
            <h3 className="text-2xl font-bold">{metrics?.weeklyVelocity || 0} Resolved</h3>
          </CardHeader>
        </Card>
        <Card className="bg-card cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => setActiveTab("config")}>
          <CardHeader className="p-4 pb-2">
            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2"><Wrench className="w-4 h-4 text-blue-500" /> Config AI Queue</p>
            <h3 className="text-2xl font-bold">{metrics?.configAiActive || 0}</h3>
          </CardHeader>
        </Card>
        <Card className="bg-card cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => setActiveTab("code")}>
          <CardHeader className="p-4 pb-2">
            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2"><BrainCircuit className="w-4 h-4 text-purple-500" /> Code AI Queue</p>
            <h3 className="text-2xl font-bold">{metrics?.codeAiActive || 0}</h3>
          </CardHeader>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            type="search" 
            placeholder="Search tickets by subject or description..." 
            className="pl-9 bg-card" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Filter className="h-4 w-4 text-muted-foreground hidden sm:block" />
          
          <Select value={tenantFilter} onValueChange={setTenantFilter}>
            <SelectTrigger className="w-full sm:w-[150px] bg-card">
              <div className="flex items-center gap-2 truncate">
                 <Building2 className="w-4 h-4 text-muted-foreground shrink-0" />
                 <span className="truncate"><SelectValue placeholder="All Tenants" /></span>
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Tenants</SelectItem>
              {tenants?.map((t: any) => (
                <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={appFilter} onValueChange={setAppFilter}>
            <SelectTrigger className="w-full sm:w-[160px] bg-card">
              <div className="flex items-center gap-2 truncate">
                 <LayoutGrid className="w-4 h-4 text-muted-foreground shrink-0" />
                 <span className="truncate"><SelectValue placeholder="All Applications" /></span>
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Applications</SelectItem>
              {applications?.map((a: any) => (
                <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="mb-4 bg-transparent border-b rounded-none px-0 gap-6 w-full justify-start h-auto">
          <TabsTrigger value="all" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-2 py-3">All Active</TabsTrigger>
          <TabsTrigger value="review" className="rounded-none border-b-2 border-transparent data-[state=active]:border-destructive data-[state=active]:bg-transparent px-2 py-3 text-destructive data-[state=active]:text-destructive">
             Needs Review
             <Badge className="ml-2 bg-destructive text-white">{tickets?.filter((t: SupportTicket) => t.status === 'NEEDS_REVIEW').length || 0}</Badge>
          </TabsTrigger>
          <TabsTrigger value="config" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-2 py-3">Track: Config AI</TabsTrigger>
          <TabsTrigger value="code" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-2 py-3">Track: Code AI</TabsTrigger>
          <TabsTrigger value="resolved" className="rounded-none border-b-2 border-transparent data-[state=active]:border-emerald-500 data-[state=active]:bg-transparent px-2 py-3 text-emerald-600 data-[state=active]:text-emerald-500">
             Resolved
             <Badge className="ml-2 bg-emerald-600 text-white">{tickets?.filter((t: SupportTicket) => t.status === 'RESOLVED' || t.status === 'CLOSED').length || 0}</Badge>
          </TabsTrigger>
        </TabsList>

        <div className="grid grid-cols-1 gap-6">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader className="pb-4">
                  <Skeleton className="h-5 w-1/3 mb-2" />
                  <Skeleton className="h-4 w-1/4" />
                </CardHeader>
              </Card>
            ))
          ) : filteredTickets?.length === 0 ? (
            <div className="text-center py-20 border rounded-lg bg-card/50 border-dashed">
              <CheckCircle2 className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium">No tickets found</h3>
              <p className="text-muted-foreground">The AI inbox is clear.</p>
            </div>
          ) : (
            filteredTickets?.map((ticket: SupportTicket) => (
              <Card key={ticket.id} className="group overflow-hidden relative transition-all hover:shadow-md border-muted/60 flex flex-col md:flex-row">
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-primary/50 to-primary/10"></div>
                
                {/* Left Content */}
                <div className="flex-1 p-6 space-y-4">
                   <div className="flex items-start justify-between">
                     <div className="space-y-1">
                        <div className="flex items-center gap-3 mb-2">
                           <h3 className="font-semibold text-lg">{ticket.subject}</h3>
                           <Badge variant="outline" className={getStatusColor(ticket.status)}>
                             {ticket.status}
                           </Badge>
                           <Badge variant="outline" className={getSeverityColor(ticket.severity || 'DEGRADED')}>
                             {ticket.severity || 'DEGRADED'}
                           </Badge>
                           {ticket.type === 'BUG' && <Badge variant="secondary">BUG</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground">
                           Submitted by {ticket.reporter.firstName} {ticket.reporter.lastName || ''} ({ticket.reporter.email})
                           <span> • </span>
                           {new Date(ticket.createdAt).toLocaleString()}
                           <span> • </span>
                           Source: {ticket.source}
                        </p>
                     </div>
                   </div>

                   <p className="text-sm text-foreground leading-relaxed mt-2 line-clamp-2">
                      {ticket.description}
                   </p>

                   {/* Triage Insight Block */}
                   {ticket.triageResult && (
                      <div className="mt-4 bg-muted/30 border rounded-md p-4 space-y-3">
                         <div className="flex items-center gap-2 font-medium text-sm text-primary">
                            <BrainCircuit className="w-4 h-4" /> AI Triage Intelligence
                         </div>
                         <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                            <div>
                               <span className="block text-muted-foreground mb-1">Assigned Track</span>
                               <span className="font-semibold">{ticket.triageResult.fixTrack}</span>
                            </div>
                            <div>
                               <span className="block text-muted-foreground mb-1">Category</span>
                               <span className="font-semibold">{ticket.triageResult.suggestedCategory}</span>
                            </div>
                            <div>
                               <span className="block text-muted-foreground mb-1">Risk Level</span>
                               <span className="font-semibold">{ticket.triageResult.riskLevel}</span>
                            </div>
                            <div>
                               <span className="block text-muted-foreground mb-1">Confidence</span>
                               <span className="font-semibold">{(ticket.triageResult.confidenceScore * 100).toFixed(0)}%</span>
                            </div>
                         </div>
                         {ticket.triageResult.reasoning && (
                            <p className="text-xs text-muted-foreground border-l-2 pl-3 ml-1 mt-2">
                               {ticket.triageResult.reasoning}
                            </p>
                         )}
                      </div>
                   )}
                </div>

                {/* Right Sidebar */}
                <div className="w-full md:w-72 bg-card border-t md:border-t-0 md:border-l p-6 flex flex-col justify-between">
                   <div className="space-y-4">
                      {/* Approvals and Action requests */}
                      {ticket.status === 'NEEDS_REVIEW' && ticket.triageResult?.fixTrack === 'CONFIG_AUTO' && (
                         <div className="bg-destructive/10 text-destructive border-none rounded-md p-4">
                            <h4 className="flex items-center gap-2 text-sm font-bold">
                              <ShieldAlert className="w-4 h-4" />
                              Review Required
                            </h4>
                            <p className="text-xs mt-1 text-destructive/80">
                               AI auto-fix requires admin authorization due to Medium/High Risk.
                            </p>
                            <div className="mt-3 flex gap-2">
                               <Button size="sm" variant="default" className="w-full text-xs" onClick={() => handleFixReview(ticket.id, 'mock-attempt-id', 'approve')} disabled={isReviewing}>
                                 Approve Fix
                               </Button>
                               <Button size="sm" variant="outline" className="w-full text-xs text-foreground" onClick={() => handleFixReview(ticket.id, 'mock-attempt-id', 'reject')} disabled={isReviewing}>
                                 Reject
                               </Button>
                            </div>
                         </div>
                      )}

                      {/* IDE Agent Handoff */}
                      {ticket.status !== 'RESOLVED' && ticket.status !== 'CLOSED' && (
                         <div className="bg-blue-500/10 border-blue-500/20 border rounded-md p-3">
                            <h4 className="text-sm font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-2">
                               <Wrench className="w-4 h-4" /> Send to IDE Agent
                            </h4>
                            <p className="text-xs text-muted-foreground mt-1 mb-3">
                               Review problem brief and dispatch agent payload.
                            </p>
                            <Button size="sm" variant="secondary" className="w-full text-xs" onClick={() => setPromptTicket(ticket)}>
                               Generate Prompt (IDE Handoff)
                            </Button>
                         </div>
                      )}

                      <div className="text-xs space-y-2 text-muted-foreground">
                         <div className="flex items-center gap-2">
                            <LayoutGrid className="w-4 h-4 shrink-0" />
                            <span className="truncate">App: {ticket.app?.name || 'Global'}</span>
                         </div>
                         <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 shrink-0" />
                            <span className="truncate">Tenant: {ticket.tenant?.name || 'Local'}</span>
                         </div>
                         <div className="flex items-center gap-2">
                            <ExternalLink className="w-4 h-4 shrink-0" />
                            <span className="truncate" title={ticket.affectedRoute}>{ticket.affectedRoute || 'Unknown Route'}</span>
                         </div>
                      </div>
                   </div>

                   <div className="mt-6 flex flex-col gap-2">
                      <Link to={`/admin/support/${ticket.id}`} className="block w-full">
                        <Button variant="outline" className="w-full justify-start text-muted-foreground border-dashed">
                           <ExternalLink className="mr-2 w-4 h-4" /> View full detailed report
                        </Button>
                      </Link>
                      {ticket.status !== 'RESOLVED' && ticket.status !== 'CLOSED' ? (
                        <Button 
                          className="w-full" 
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() => handleResolve(ticket.id)}
                        >
                          <CheckCircle2 className="mr-2 h-4 w-4" />
                          Mark Resolved
                        </Button>
                      ) : (
                        <Button 
                          className="w-full" 
                          variant="secondary"
                          size="sm"
                          disabled={isPending}
                          onClick={() => updateTicket({ id: ticket.id, status: 'OPEN' })}
                        >
                          <RotateCcw className="mr-2 h-4 w-4" />
                          Reopen Ticket
                        </Button>
                      )}
                      <Button 
                        className="w-full text-destructive hover:text-destructive hover:bg-destructive/10" 
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteConfirmId(ticket.id)}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete Ticket
                      </Button>
                   </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </Tabs>
      <GeneratePromptModal 
        open={!!promptTicket} 
        onOpenChange={(open) => !open && setPromptTicket(null)} 
        ticket={promptTicket} 
      />

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-card border rounded-xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-destructive/10">
                <AlertTriangle className="w-6 h-6 text-destructive" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">Delete Ticket</h3>
                <p className="text-sm text-muted-foreground">This will permanently remove the ticket, all comments, triage data, and fix attempts.</p>
              </div>
            </div>
            <div className="flex gap-3 justify-end pt-2">
              <Button variant="outline" onClick={() => setDeleteConfirmId(null)} disabled={isDeleting}>Cancel</Button>
              <Button variant="destructive" onClick={() => handleDelete(deleteConfirmId)} disabled={isDeleting}>
                {isDeleting ? 'Deleting...' : 'Delete Permanently'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
