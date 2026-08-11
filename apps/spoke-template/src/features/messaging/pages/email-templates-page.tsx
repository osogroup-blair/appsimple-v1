import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@appsimple/ui";
import { Button } from "@appsimple/ui";
import { Input } from "@appsimple/ui";
import { Textarea } from "@appsimple/ui";
import { Mail, Expand } from "lucide-react";

export function EmailTemplatesPage() {
  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6" data-testid="page-email-templates">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Email Templates</h1>
          <p className="text-muted-foreground">Design the layouts and copy for automated system emails.</p>
        </div>
        <Button variant="outline">Load Prebuilt Template</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5 text-primary" />
              Editor: Welcome Email
            </CardTitle>
            <CardDescription>Use simple HTML or Markdown. Pre-processing will inject your Brand CSS tokens.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 space-y-4">
            <div className="space-y-2">
              <span className="text-sm font-semibold">Subject Line</span>
              <Input data-testid="input-email-subject" defaultValue="Welcome to {{app.name}}, {{user.firstName}}!" />
            </div>
            <div className="space-y-2 flex-1 flex flex-col min-h-[300px]">
              <span className="text-sm font-semibold flex justify-between">
                <span>Body Content</span>
                <span className="text-xs text-muted-foreground font-normal">WYSIWYG Mode (Mock)</span>
              </span>
              <Textarea 
                data-testid="textarea-email-body"
                className="flex-1 font-mono text-sm resize-none"
                defaultValue={`<h1>Welcome!</h1>\n\n<p>Hi {{user.firstName}},</p>\n<p>Thanks for joining us.</p>\n\n<a href="{{app.url}}/login" class="btn-primary">Get Started</a>`} 
              />
            </div>
          </CardContent>
          <CardFooter className="border-t pt-6 justify-between">
            <Button variant="ghost" data-testid="btn-send-test-email">Send Test Email</Button>
            <Button data-testid="btn-save-email-template">Save to Gateway</Button>
          </CardFooter>
        </Card>

        <Card className="flex flex-col bg-muted/20">
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-sm">
              <span>Live Preview</span>
              <Expand className="w-4 h-4 text-muted-foreground cursor-pointer hover:text-foreground" />
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex items-center justify-center">
             <div className="w-[400px] h-[500px] bg-white border rounded shadow-md p-8 text-black overflow-y-auto">
               {/* Mock Render */}
               <h1 className="text-2xl font-bold mb-4">Welcome!</h1>
               <p className="mb-2">Hi John,</p>
               <p className="mb-6">Thanks for joining us.</p>
               <div className="inline-block bg-primary text-primary-foreground px-4 py-2 text-sm font-medium rounded cursor-pointer">
                 Get Started
               </div>
             </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
