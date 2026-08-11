// @ts-nocheck
import { MessageCircle, X } from "lucide-react";
import { useChatContext } from "./chat-context";

export function ChatTrigger() {
  const { isPanelOpen, setIsPanelOpen } = useChatContext();
  return (
    <button
      onClick={() => setIsPanelOpen(!isPanelOpen)}
      className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 w-9"
      title={isPanelOpen ? "Close Assistant" : "Open Assistant"}
      aria-label="Toggle AI Assistant"
    >
      {isPanelOpen ? <X className="w-4 h-4 text-primary" /> : <MessageCircle className="w-4 h-4 text-primary" />}
    </button>
  );
}
