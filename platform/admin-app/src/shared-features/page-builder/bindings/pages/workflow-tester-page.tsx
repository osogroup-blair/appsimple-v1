import { useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@appsimple/ui";
import { Button, Input, Label } from "@appsimple/ui";
import { WorkflowResultBlock, useAiWorkflowTrigger } from "@appsimple/ui";
import { Play } from "lucide-react";

export function WorkflowTesterPage() {
  const [workflowId, setWorkflowId] = useState("");
  const [payloadText, setPayloadText] = useState('{"message": "Hello AI"}');
  const { execute, status, result, error, isExecuting } = useAiWorkflowTrigger(workflowId);

  const handleExecute = () => {
    if (!workflowId.trim()) return;
    
    let parsedPayload = {};
    try {
      if (payloadText.trim()) {
        parsedPayload = JSON.parse(payloadText);
      }
    } catch (e) {
      alert("Invalid JSON payload");
      return;
    }

    execute(parsedPayload);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">AI Workflow Tester (PoC)</h1>
        <p className="text-muted-foreground">Test the end-to-end execution of a deployed Gateway workflow natively.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Trigger Configuration</CardTitle>
          <CardDescription>Enter a deployed Workflow ID and a JSON payload to simulate an asynchronous trigger.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Target Workflow ID</Label>
            <Input 
              placeholder="e.g. wf_clx123..." 
              value={workflowId} 
              onChange={(e) => setWorkflowId(e.target.value)} 
            />
          </div>
          <div className="space-y-2">
            <Label>Trigger Payload (JSON)</Label>
            <textarea 
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              value={payloadText}
              onChange={(e) => setPayloadText(e.target.value)}
              placeholder="{}"
            />
          </div>
        </CardContent>
        <CardFooter className="border-t pt-6 bg-muted/20 justify-end">
          <Button onClick={handleExecute} disabled={isExecuting || !workflowId}>
            <Play className="w-4 h-4 mr-2" />
            {isExecuting ? "Executing..." : "Run Workflow"}
          </Button>
        </CardFooter>
      </Card>

      <WorkflowResultBlock 
        status={status}
        result={result}
        error={error}
        title="Execution Trace & Response"
      />
    </div>
  );
}
