import React from "react";
import { Badge, Button } from "@appsimple/ui";
import { CheckCircle2, XCircle, Clock, ShieldAlert, TerminalSquare, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";
import { Link } from "react-router-dom";

export interface FixAttempt {
  id: string;
  track: string;
  status: string;
  toolInvoked?: string;
  actionTaken?: any;
  testResult?: string;
  riskLevel?: string;
  fixSummary?: string;
  startedAt: string;
  completedAt?: string;
}

export function ExecutionCard({ attempt, index }: { attempt: FixAttempt; index: number }) {
  const [expanded, setExpanded] = React.useState(false);

  const durationMs = attempt.completedAt 
    ? new Date(attempt.completedAt).getTime() - new Date(attempt.startedAt).getTime()
    : null;
  
  const statusColor = attempt.status === 'PASSED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' 
                    : attempt.status === 'FAILED' ? 'bg-destructive/10 text-destructive border-destructive/20'
                    : 'bg-amber-500/10 text-amber-600 border-amber-500/20';
                    
  const isPassed = attempt.status === 'PASSED';
  
  // Try to parse out modified records from actionTaken
  let modifiedRecordModel = null;
  let modifiedRecordId = null;
  if (attempt.actionTaken && typeof attempt.actionTaken === 'object') {
    if (attempt.toolInvoked === 'manage_platform_record') {
       modifiedRecordModel = attempt.actionTaken.model;
       // We'd need to parse the fixSummary or assume ID if it was an update/create
       if (attempt.actionTaken.action === 'update' && attempt.actionTaken.where?.id) {
           modifiedRecordId = attempt.actionTaken.where.id;
       }
    }
  }

  return (
    <div className={`border rounded-lg overflow-hidden ${isPassed ? 'border-emerald-500/30' : attempt.status === 'FAILED' ? 'border-destructive/30' : 'border-amber-500/30'}`}>
      <div className={`p-3 flex items-center justify-between border-b ${statusColor}`}>
        <div className="flex items-center gap-2 font-medium">
          {isPassed ? <CheckCircle2 className="w-5 h-5" /> : attempt.status === 'FAILED' ? <XCircle className="w-5 h-5" /> : <Clock className="w-5 h-5 animate-pulse" />}
          <span>Fix Attempt #{index + 1}</span>
        </div>
        <Badge variant="outline" className={statusColor}>{attempt.status}</Badge>
      </div>
      
      <div className="p-4 space-y-4 bg-card">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
           <div>
             <span className="block text-muted-foreground text-xs uppercase tracking-wider mb-1">Tool Invoked</span>
             <code className="bg-muted px-1.5 py-0.5 rounded text-xs text-foreground font-mono">{attempt.toolInvoked || 'N/A'}</code>
           </div>
           <div>
             <span className="block text-muted-foreground text-xs uppercase tracking-wider mb-1">Risk</span>
             <span className="flex items-center gap-1 font-medium"><ShieldAlert className="w-3 h-3 text-muted-foreground"/> {attempt.riskLevel || 'UNKNOWN'}</span>
           </div>
           <div>
             <span className="block text-muted-foreground text-xs uppercase tracking-wider mb-1">Test Result</span>
             <span className="font-medium">{attempt.testResult || 'PENDING'}</span>
           </div>
           <div>
             <span className="block text-muted-foreground text-xs uppercase tracking-wider mb-1">Duration</span>
             <span className="font-medium">{durationMs ? `${(durationMs / 1000).toFixed(1)}s` : '...'}</span>
           </div>
        </div>

        <div className="border rounded-md bg-muted/20">
          <div 
             className="flex items-center justify-between p-2 cursor-pointer hover:bg-muted/30 transition-colors"
             onClick={() => setExpanded(!expanded)}
          >
             <span className="text-xs font-medium uppercase tracking-wider flex items-center gap-2">
                <TerminalSquare className="w-4 h-4 text-muted-foreground" /> Execution Payload & Output
             </span>
             <Button variant="ghost" size="icon" className="h-6 w-6">
               {expanded ? <ChevronUp className="w-4 h-4"/> : <ChevronDown className="w-4 h-4"/>}
             </Button>
          </div>
          
          {expanded && (
             <div className="p-3 border-t grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                   <span className="block text-xs font-medium mb-1 text-muted-foreground">Action Payload</span>
                   <pre className="text-[10px] font-mono bg-black text-gray-300 p-2 rounded overflow-x-auto max-h-48">
                     {JSON.stringify(attempt.actionTaken, null, 2)}
                   </pre>
                </div>
                <div>
                   <span className="block text-xs font-medium mb-1 text-muted-foreground">Execution Result</span>
                   <pre className="text-[10px] font-mono bg-black text-emerald-400 p-2 rounded overflow-x-auto max-h-48">
                     {attempt.fixSummary || 'No output'}
                   </pre>
                </div>
             </div>
          )}
        </div>

        {/* Action Links */}
        {(modifiedRecordModel && modifiedRecordId) && (
          <div className="flex gap-2 pt-2 border-t">
            <Link to={`/admin/data/models/${modifiedRecordModel}/records/${modifiedRecordId}`}>
              <Button variant="outline" size="sm" className="h-7 text-xs">
                 <ExternalLink className="w-3 h-3 mr-2" /> View Modified Record
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
