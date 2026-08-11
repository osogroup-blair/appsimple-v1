import { cn } from "../utils";
import { Card, CardContent, CardHeader, CardTitle } from "./card";
import { Skeleton } from "./skeleton";

export interface WorkflowResultBlockProps {
  status: 'IDLE' | 'INITIATING' | 'RUNNING' | 'PAUSED' | 'SUCCESS' | 'FAILED';
  result?: any;
  error?: string | null;
  className?: string;
  title?: string;
}

export function WorkflowResultBlock({ status, result, error, className, title = "Workflow Result" }: WorkflowResultBlockProps) {
  if (status === 'IDLE') return null;

  return (
    <Card className={cn("w-full mt-4", className)}>
      <CardHeader>
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {status === 'INITIATING' || status === 'RUNNING' ? (
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-sm text-muted-foreground mb-4">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
              </span>
              <span>Processing workflow...</span>
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-[80%]" />
            <Skeleton className="h-4 w-[60%]" />
          </div>
        ) : status === 'FAILED' ? (
          <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md border border-destructive/20 whitespace-pre-wrap">
             {error || "An unknown error occurred during execution."}
          </div>
        ) : status === 'PAUSED' ? (
          <div className="text-sm text-amber-600 bg-amber-50 p-3 rounded-md border border-amber-200">
             Workflow paused pending manual approval.
          </div>
        ) : (
          <div className="text-sm prose prose-sm dark:prose-invert max-w-none">
            {typeof result === 'string' ? (
              <p>{result}</p>
            ) : (
              <pre className="p-4 rounded-md bg-muted/50 overflow-x-auto text-xs border border-border">
                <code>{JSON.stringify(result, null, 2)}</code>
              </pre>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
