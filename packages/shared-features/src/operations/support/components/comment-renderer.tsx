import React from "react";
import { Avatar, AvatarFallback } from "@appsimple/ui";
import { BrainCircuit, TerminalSquare, AlertTriangle, Cog } from "lucide-react";

export interface CommentProps {
  comment: {
    id: string;
    content: string;
    authorName?: string;
    isAiAgent: boolean;
    commentType: "HUMAN" | "AI_TRIAGE" | "AI_EXECUTION" | "SYSTEM_ERROR" | "SYSTEM_EVENT" | "IDE_HANDOFF";
    createdAt: string;
  };
}

export function CommentRenderer({ comment }: CommentProps) {
  const [expanded, setExpanded] = React.useState(false);

  switch (comment.commentType) {
    case "SYSTEM_EVENT":
    case "SYSTEM_ERROR":
      return (
        <div className="flex gap-3 bg-muted/20 items-start p-3 border rounded-md">
          <div className="mt-0.5">
            {comment.commentType === "SYSTEM_ERROR" ? (
              <AlertTriangle className="w-5 h-5 text-destructive" />
            ) : (
              <Cog className="w-5 h-5 text-muted-foreground" />
            )}
          </div>
          <div className="flex-1 w-full overflow-hidden">
            <div 
              className="flex items-center justify-between cursor-pointer"
              onClick={() => setExpanded(!expanded)}
            >
              <span className="text-sm font-medium">{comment.authorName || 'System'}</span>
              <span className="text-xs text-muted-foreground">{new Date(comment.createdAt).toLocaleString()}</span>
            </div>
            {expanded ? (
              <div className="mt-2 text-xs font-mono text-muted-foreground whitespace-pre-wrap overflow-x-auto bg-black border rounded p-2">
                {comment.content}
              </div>
            ) : (
              <div className="text-xs text-muted-foreground line-clamp-1 mt-1 cursor-pointer" onClick={() => setExpanded(!expanded)}>
                {comment.content.split('\n')[0]}
              </div>
            )}
          </div>
        </div>
      );

    case "AI_TRIAGE":
      return (
        <div className="flex gap-3 items-start border-l-4 border-l-purple-500 bg-purple-500/5 p-4 rounded-md">
          <Avatar className="w-8 h-8 rounded-full">
            <AvatarFallback className="bg-purple-100 text-purple-700">
              <BrainCircuit className="w-4 h-4" />
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-purple-700">{comment.authorName}</span>
              <span className="text-xs text-muted-foreground">{new Date(comment.createdAt).toLocaleString()}</span>
            </div>
            <div className="text-sm whitespace-pre-wrap text-foreground">
              {comment.content}
            </div>
          </div>
        </div>
      );

    case "AI_EXECUTION":
      return (
        <div className="flex gap-3 items-start border-l-4 border-l-blue-500 bg-blue-500/5 p-4 rounded-md">
          <Avatar className="w-8 h-8 rounded-full">
            <AvatarFallback className="bg-blue-100 text-blue-700">
              <TerminalSquare className="w-4 h-4" />
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-blue-700">{comment.authorName}</span>
              <span className="text-xs text-muted-foreground">{new Date(comment.createdAt).toLocaleString()}</span>
            </div>
            <div className="text-sm whitespace-pre-wrap text-foreground">
              {comment.content}
            </div>
          </div>
        </div>
      );

    case "IDE_HANDOFF":
      return (
        <div className="flex gap-3 items-start border-l-4 border-l-amber-500 bg-amber-500/5 p-4 rounded-md">
          <Avatar className="w-8 h-8 rounded-full">
            <AvatarFallback className="bg-amber-100 text-amber-700">
              <BrainCircuit className="w-4 h-4" />
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-amber-700">{comment.authorName}</span>
              <span className="text-xs text-muted-foreground">{new Date(comment.createdAt).toLocaleString()}</span>
            </div>
            <div className="text-sm whitespace-pre-wrap font-mono text-muted-foreground bg-muted/40 p-3 rounded">
              {comment.content}
            </div>
          </div>
        </div>
      );

    default:
      // HUMAN or unknown
      return (
        <div className="flex gap-4">
          <Avatar className="w-8 h-8 mt-1">
            <AvatarFallback className={comment.isAiAgent ? "bg-muted text-muted-foreground" : "bg-blue-100 text-blue-700"}>
              {comment.authorName?.charAt(0) || 'U'}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{comment.authorName}</span>
              <span className="text-xs text-muted-foreground">{new Date(comment.createdAt).toLocaleString()}</span>
            </div>
            <div className="text-sm text-foreground bg-muted/20 border-l-2 border-l-blue-400 border rounded-md rounded-l-none p-3 whitespace-pre-wrap">
              {comment.content}
            </div>
          </div>
        </div>
      );
  }
}
