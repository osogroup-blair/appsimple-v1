import { useState } from 'react';
import { useModelData } from '../../../data-objects/api/data';
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
  Button, Textarea
} from '@appsimple/ui';
import { Copy, TerminalSquare, CheckCircle2 } from 'lucide-react';

interface TicketData {
  id: string;
  subject: string;
  description: string;
  affectedRoute?: string;
  fixTrack?: string;
}

interface GeneratePromptModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticket: TicketData | null;
}

export function GeneratePromptModal({ open, onOpenChange, ticket }: GeneratePromptModalProps) {
  const { data: agents } = useModelData("aiAgent");
  const [copied, setCopied] = useState(false);

  if (!ticket) return null;

  const ideAgent = agents?.find((a: any) => a.id === 'support-ide-handoff');

  let generatedPrompt = ideAgent?.systemPrompt || `// TURBO-ALL
I am acting as the autonomous IDE Agent. I need your environment to fix an issue reported by the App Simple bug tracking system.

**Objective: Solve Ticket #{{ticket.id}}**
- **Issue Summary:** {{ticket.subject}}
- **Route Affected:** {{ticket.affectedRoute}}

**Original Bug Report:**
\`\`\`
{{ticket.description}}
\`\`\`

**Your Execution Mandate:**
1. Thoroughly investigate the codebase and identify the root cause of this regression. Use browser testing if necessary via \`browser_subagent\`.
2. Implement the structural code patch using your File editing tools.
3. Validate your fix compiles correctly and passes any regression checks.

**Final Closing Procedure (REQUIRED):**
Once the code patching is complete, you MUST autonomously interact with the Platform REST API to physically log your fix into the Command Center. 
Execute a native \`curl\` or \`node\` fetch request from the terminal targeting the backend:

1. Request an auth token using your explicitly seeded system user:
   Endpoint: \`POST http://localhost:11400/auth/login\`
   Payload: \`{ "email": "ide-agent@system.local", "password": "idepassword123" }\`

2. Submit your resolution log using the JWT token:
   Endpoint: \`POST http://localhost:11400/admin/support/tickets/{{ticket.id}}/comments\`
   Headers: \`Authorization: Bearer <TOKEN>\`
   Payload: \`{ "content": "I have completed the code patch... [Detailed Markdown summary of changes]", "isAiAgent": true }\`

3. Resolve the ticket natively:
   Endpoint: \`PATCH http://localhost:11400/admin/support/tickets/{{ticket.id}}/status\`
   Headers: \`Authorization: Bearer <TOKEN>\`
   Payload: \`{ "status": "RESOLVED" }\``;

  generatedPrompt = generatedPrompt
    .replace(/\{\{ticket\.id\}\}/g, ticket.id)
    .replace(/\{\{ticket\.subject\}\}/g, ticket.subject)
    .replace(/\{\{ticket\.description\}\}/g, ticket.description)
    .replace(/\{\{ticket\.affectedRoute\}\}/g, ticket.affectedRoute || 'N/A');

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TerminalSquare className="w-5 h-5 text-blue-500" />
            Agent Provisioning Prompt
          </DialogTitle>
          <DialogDescription>
            Copy the structured orchestration prompt below and paste it directly into your AppSimple Agent chat window. The system has automatically encoded your strict API verification procedures.
          </DialogDescription>
        </DialogHeader>

        <div className="my-4">
          <Textarea
            readOnly
            className="font-mono text-xs min-h-[350px] bg-muted/30 focus-visible:ring-0 resize-none leading-relaxed"
            value={generatedPrompt}
          />
        </div>

        <DialogFooter className="sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleCopy} className="gap-2 min-w-[140px]">
             {copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
             {copied ? "Copied!" : "Copy Payload"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
