import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from '../../../core/providers/auth-provider';
import { 
  Card, CardHeader, CardContent, CardTitle, CardDescription,
  Button, Badge, Skeleton, Textarea, Avatar, AvatarFallback
} from "@appsimple/ui";
import { useTicket, useUpdateTicketStatus, useAssignTicket, useAddComment } from "../api/tickets";
import { useModelData } from '../../../data-objects/api/data';
import { ArrowLeft, CheckCircle2, RotateCcw, Building2, LayoutGrid, BrainCircuit, User as UserIcon, Send, MessageSquare, ExternalLink, TerminalSquare } from "lucide-react";
import { GeneratePromptModal } from "../components/generate-prompt-modal";
import { CommentRenderer } from "../components/comment-renderer";
import { ExecutionCard } from "../components/execution-card";
import { StatusTimeline } from "../components/status-timeline";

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

export function TicketDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  
  const { data: ticket, isLoading } = useTicket(id);
  const { data: agents } = useModelData("aiAgent");
  const ideAgent = agents?.find((a: any) => a.id === 'support-ide-handoff') || { id: 'support-ide-handoff', name: 'IDE Handoff Agent' };
  
  const { mutate: updateStatus, isPending: isUpdating } = useUpdateTicketStatus();
  const { mutate: assignTicket, isPending: isAssigning } = useAssignTicket();
  const { mutate: addComment, isPending: isCommenting } = useAddComment();
  
  const [commentText, setCommentText] = useState("");
  const [promptModalOpen, setPromptModalOpen] = useState(false);

  const handleResolve = () => {
    if (id) updateStatus({ id, status: 'RESOLVED' });
  };
  
  const handleReopen = () => {
    if (id) updateStatus({ id, status: 'OPEN' });
  };

  const handleSelfAssign = () => {
    if (id && user) {
      assignTicket({ ticketId: id, assignedUserId: user.id, assignedAgentId: undefined });
    }
  };

  const handleSendToAi = () => {
    if (id) {
       // Clear user, assign back to a known AI IDE agent ID
       assignTicket({ ticketId: id, assignedAgentId: ideAgent.id, assignedUserId: undefined });
       updateStatus({ id, status: 'ASSIGNED' });
       setPromptModalOpen(true);
    }
  }

  const handlePostComment = () => {
    if (!commentText.trim() || !id) return;
    addComment({ ticketId: id, content: commentText.trim(), isAiAgent: false });
    setCommentText("");
  };

  if (isLoading) {
    return <div className="p-8 space-y-4"><Skeleton className="h-10 w-48" /><Skeleton className="h-64 w-full" /></div>;
  }

  if (!ticket) {
    return <div className="p-8">Ticket not found.</div>;
  }

  const isAssignedToHuman = !!ticket.assignedUserId;
  const isAssignedToAi = !!ticket.assignedAgentId;

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center gap-4">
        <Link to="/admin/support" className="text-muted-foreground hover:text-foreground transition-colors">
          <Button variant="ghost" size="icon"><ArrowLeft className="w-5 h-5" /></Button>
        </Link>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{ticket.subject}</h1>
            <Badge variant="outline" className={getStatusColor(ticket.status)}>
              {ticket.status}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
             Ticket ID: {ticket.id} • Submitted by {ticket.reporter?.email}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-card shadow-sm border-muted/60">
            <CardHeader className="border-b bg-muted/20 pb-4">
               <CardTitle className="text-lg">Bug Description</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
               <div className="prose prose-sm dark:prose-invert max-w-none">
                 <p className="whitespace-pre-wrap leading-relaxed">{ticket.description}</p>
               </div>
            </CardContent>
          </Card>

          {ticket.triageResult && (
            <Card className="bg-card shadow-sm border-muted/60 overflow-hidden">
              <div className="h-1 w-full bg-gradient-to-r from-purple-500 to-indigo-500" />
              <CardHeader className="border-b bg-muted/10 pb-4">
                 <CardTitle className="text-lg flex items-center gap-2">
                   <BrainCircuit className="w-5 h-5 text-purple-500" /> 
                   AI Triage Diagnostics
                 </CardTitle>
                 <CardDescription>Automated root cause analysis and classification</CardDescription>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                 <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm bg-muted/30 p-4 rounded-md border">
                    <div>
                        <span className="block text-muted-foreground mb-1 text-xs uppercase tracking-wider">Classification</span>
                        <span className="font-semibold text-foreground">{ticket.triageResult.fixTrack}</span>
                    </div>
                    <div>
                        <span className="block text-muted-foreground mb-1 text-xs uppercase tracking-wider">Risk Level</span>
                        <span className="font-semibold text-foreground">{ticket.triageResult.riskLevel}</span>
                    </div>
                    <div>
                        <span className="block text-muted-foreground mb-1 text-xs uppercase tracking-wider">Category</span>
                        <span className="font-semibold text-foreground">{ticket.triageResult.suggestedCategory}</span>
                    </div>
                    <div>
                        <span className="block text-muted-foreground mb-1 text-xs uppercase tracking-wider">Confidence</span>
                        <span className="font-semibold text-foreground">{(ticket.triageResult.confidenceScore * 100).toFixed(0)}%</span>
                    </div>
                 </div>
                 {ticket.triageResult.reasoning && (
                   <div className="p-4 border rounded-md border-l-4 border-l-purple-500 bg-purple-500/5">
                     <p className="text-sm font-medium text-foreground mb-1">Algorithmic Reasoning</p>
                     <p className="text-sm text-muted-foreground">{ticket.triageResult.reasoning}</p>
                   </div>
                 )}
              </CardContent>
            </Card>
          )}

          {/* Execution Log */}
          {(ticket.fixAttempts && ticket.fixAttempts.length > 0) && (
            <Card className="bg-card shadow-sm border-muted/60 overflow-visible">
              <CardHeader className="border-b bg-muted/20 pb-4">
                 <CardTitle className="text-lg flex items-center gap-2">
                   <TerminalSquare className="w-5 h-5 text-muted-foreground" />
                   Execution Log
                 </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                 <div className="space-y-4">
                   {ticket.fixAttempts.map((attempt: any, index: number) => (
                      <ExecutionCard key={attempt.id} attempt={attempt} index={index} />
                   ))}
                 </div>
              </CardContent>
            </Card>
          )}

          {/* Activity / Comments Thread */}
          <Card className="bg-card shadow-sm border-muted/60 overflow-visible">
            <CardHeader className="border-b bg-muted/20 pb-4">
               <CardTitle className="text-lg flex items-center gap-2">
                 <MessageSquare className="w-5 h-5 text-muted-foreground" />
                 Activity Thread
               </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
               <div className="space-y-4">
                 {(!ticket.comments || ticket.comments.length === 0) ? (
                   <div className="text-center py-6 text-muted-foreground border border-dashed rounded-md bg-muted/10">
                      No comments yet. Start the conversation below.
                   </div>
                 ) : (
                   ticket.comments.map((comment: any) => (
                     <CommentRenderer key={comment.id} comment={comment} />
                   ))
                 )}
               </div>

               <div className="mt-8 border-t pt-6">
                 <div className="flex gap-4">
                   <Avatar className="w-8 h-8">
                     <AvatarFallback>{user?.firstName?.charAt(0) || 'Me'}</AvatarFallback>
                   </Avatar>
                   <div className="flex-1 space-y-3">
                     <Textarea 
                        placeholder="Leave a comment or note..." 
                        className="min-h-[100px] resize-none"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                     />
                     <div className="flex justify-end">
                       <Button onClick={handlePostComment} disabled={!commentText.trim() || isCommenting}>
                         <Send className="w-4 h-4 mr-2" /> Post Comment
                       </Button>
                     </div>
                   </div>
                 </div>
               </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          <Card className="bg-card shadow-sm border-muted/60">
            <CardHeader className="border-b bg-muted/20 pb-4">
               <CardTitle className="text-md">Assignment & Status</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              
              <div className="space-y-3">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Current Owner</span>
                
                {isAssignedToHuman ? (
                  <div className="flex items-center gap-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-md">
                    <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
                       <UserIcon className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{ticket.assignedUser?.firstName} {ticket.assignedUser?.lastName}</p>
                      <p className="text-xs text-muted-foreground">Human Triager</p>
                    </div>
                  </div>
                ) : isAssignedToAi ? (
                  <Link to={isAssignedToAi ? `/admin/ai-agents` : '#'} className="flex items-center gap-3 p-3 bg-purple-500/10 border border-purple-500/20 rounded-md hover:bg-purple-500/20 transition-colors">
                    <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center shrink-0">
                       <BrainCircuit className="w-4 h-4 text-purple-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{ticket.assignedAgent?.name || ideAgent.name || "AI Agent"}</p>
                      <p className="text-xs text-muted-foreground">AI Fix Track</p>
                    </div>
                    {isAssignedToAi && <ExternalLink className="w-3 h-3 text-muted-foreground shrink-0" />}
                  </Link>
                ) : (
                  <div className="text-sm text-muted-foreground border border-dashed rounded-md p-3 text-center">
                    Unassigned
                  </div>
                )}
              </div>

              <div className="pt-2 border-t">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Lifecycle Timeline</span>
                <StatusTimeline ticket={ticket} />
              </div>

              <div className="space-y-2 pt-2 border-t">
                {ticket.status !== 'RESOLVED' && ticket.status !== 'CLOSED' && (
                  <>
                    <Button variant="default" className="w-full justify-start" onClick={handleResolve} disabled={isUpdating}>
                      <CheckCircle2 className="w-4 h-4 mr-2" /> Mark as Resolved
                    </Button>
                    <div className="grid grid-cols-2 gap-2">
                       <Button variant="outline" className="w-full text-xs" onClick={handleSelfAssign} disabled={isAssigning || isAssignedToHuman}>
                         <UserIcon className="w-3 h-3 mr-1" /> Self Assign
                       </Button>
                       <Button variant="outline" className="w-full text-xs box-border" onClick={handleSendToAi} disabled={isAssigning || isAssignedToAi}>
                         <BrainCircuit className="w-3 h-3 mr-1" /> Hand to AI
                       </Button>
                    </div>
                  </>
                )}

                {(ticket.status === 'RESOLVED' || ticket.status === 'CLOSED') && (
                  <Button variant="outline" className="w-full justify-start" onClick={handleReopen} disabled={isUpdating}>
                    <RotateCcw className="w-4 h-4 mr-2" /> Reopen Issue
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card shadow-sm border-muted/60">
            <CardHeader className="border-b bg-muted/20 pb-4">
               <CardTitle className="text-md">Context Metadata</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4 text-sm">
              <div className="flex justify-between items-center py-2 border-b">
                 <span className="text-muted-foreground flex items-center gap-2"><LayoutGrid className="w-4 h-4" /> Application</span>
                 <Link to="/admin/settings/applications" className="font-medium hover:underline flexItems-center gap-1">
                   {ticket.app?.name || 'Global'} <ExternalLink className="w-3 h-3 inline" />
                 </Link>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                 <span className="text-muted-foreground flex items-center gap-2"><Building2 className="w-4 h-4" /> Tenant</span>
                 <Link to="/admin/tenants" className="font-medium hover:underline flex items-center gap-1">
                   {ticket.tenant?.name || 'Local'} <ExternalLink className="w-3 h-3 inline" />
                 </Link>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                 <span className="text-muted-foreground flex items-center gap-2"><ExternalLink className="w-4 h-4" /> Route Path</span>
                 {ticket.affectedRoute ? (
                   <a 
                     href={`${ticket.app?.baseDomain || 'http://localhost:11404'}${ticket.affectedRoute.startsWith('/') ? '' : '/'}${ticket.affectedRoute}`} 
                     target="_blank" 
                     rel="noreferrer" 
                     className="font-medium hover:underline flex items-center gap-1 truncate max-w-[150px] text-primary"
                   >
                     {ticket.affectedRoute} <ExternalLink className="w-3 h-3 shrink-0" />
                   </a>
                 ) : (
                   <span className="font-medium text-muted-foreground">N/A</span>
                 )}
              </div>
              
            </CardContent>
          </Card>

        </div>
      </div>

      <GeneratePromptModal 
        open={promptModalOpen}
        onOpenChange={setPromptModalOpen}
        ticket={ticket}
      />
    </div>
  );
}
