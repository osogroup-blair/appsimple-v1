import * as React from "react";
import { useState } from "react";
import { Button } from "./button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "./dialog";
import { Input } from "./input";
import { Textarea } from "./textarea";
import { MessageCircle, Send, CheckCircle2, AlertCircle } from "lucide-react";

export interface SupportWidgetProps {
  apiEndpoint?: string;
  tenantId?: string;
  token?: string;
}

export function SupportWidget({ 
  apiEndpoint = "/api/public/support/tickets", 
  tenantId,
  token 
}: SupportWidgetProps) {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Auto-assemble the diagnostic payload
    const metadata = {
      url: window.location.href,
      userAgent: navigator.userAgent,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      timestamp: new Date().toISOString()
    };

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (tenantId) headers["X-App-ID"] = tenantId;
    
    const activeToken = token || localStorage.getItem('auth_token') || localStorage.getItem('admin-token');
    if (activeToken) headers["Authorization"] = `Bearer ${activeToken}`;

    try {
      const res = await fetch(apiEndpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({ subject, description, metadata })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit ticket");

      setSuccess(true);
      setTimeout(() => {
        setOpen(false);
        setSuccess(false);
        setSubject("");
        setDescription("");
      }, 2500);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          size="icon" 
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-2xl hover:scale-105 transition-transform z-50 bg-primary text-primary-foreground"
          aria-label="Get Support"
        >
          <MessageCircle className="h-6 w-6" />
        </Button>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Report an Issue</DialogTitle>
          <DialogDescription>
            Need help? Let us know what's happening. We automatically capture your browser environment to help debug faster.
          </DialogDescription>
        </DialogHeader>

        {success ? (
          <div className="flex flex-col items-center justify-center py-6 text-center space-y-3">
            <CheckCircle2 className="h-12 w-12 text-green-500 animate-in zoom-in" />
            <h3 className="font-medium text-lg">Ticket Submitted!</h3>
            <p className="text-muted-foreground text-sm">Our support team will investigate this shortly.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            {error && (
              <div className="bg-destructive/15 text-destructive text-sm font-medium p-3 rounded-md flex items-center space-x-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <div className="space-y-2">
              <Input 
                placeholder="Brief subject..." 
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Textarea 
                placeholder="What exactly went wrong or what do you need help with?" 
                className="min-h-[120px] resize-none"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                disabled={loading}
              />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? "Transmitting..." : "Submit Ticket"}
                <Send className="ml-2 h-4 w-4" />
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
