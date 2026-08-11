import { useState, useEffect, useRef, useContext } from 'react';
import { Button, Input, Badge, ScrollArea, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@appsimple/ui';
import { useModelData } from '../../data-objects/api/data';
import { RealtimeContext } from '@appsimple/shared-features';
import { Bot, Send, Wrench, Lock, Unlock, KeyRound, Cpu, Loader2, Sparkles, CircleDot, ThumbsUp, ThumbsDown } from 'lucide-react';
import { toast } from 'sonner';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'tool';
  content: string;
  toolName?: string;
  toolArgs?: any;
  messageId?: string;
  rating?: number;
  timestamp: Date;
}

const providerLabels: Record<string, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  gemini: 'Google Gemini',
};

export function ChatbotStudioPage() {
  const { data: agents } = useModelData("aiAgent");
  const ctx = useContext(RealtimeContext);
  const emit = ctx?.emit;
  const on = ctx?.on;

  const [selectedAgentId, setSelectedAgentId] = useState<string>("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedAgent = agents?.find((a: any) => a.id === selectedAgentId);

  // Listen for chat responses
  useEffect(() => {
    if (!on) return;

    const unsub1 = on('CHAT_RESPONSE', (data: any) => {
      setIsThinking(false);
      if (data.sessionId) setSessionId(data.sessionId);
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        messageId: data.messageId, // <--- Relies on Real DB message ID for Voting
        role: 'assistant',
        content: data.text,
        timestamp: new Date()
      }]);
    });

    const unsub2 = on('CHAT_ERROR', (data: any) => {
      setIsThinking(false);
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: `⚠️ Error: ${data.error}`,
        timestamp: new Date()
      }]);
    });

    const unsub3 = on('CHAT_UI_ACTION', (data: any) => {
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: 'tool',
        content: `Tool executed successfully`,
        toolName: data.action,
        toolArgs: data.payload,
        timestamp: new Date()
      }]);
    });

    const unsub4 = on('CHAT_AGENT_TRANSFERRED' as any, (data: any) => {
      setIsThinking(false);
      setSelectedAgentId(data.agentId);
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: `*🔄 System: You have been temporarily transferred to **${data.agentName}**. Reason: ${data.reason}*`,
        timestamp: new Date()
      }]);
    });

    return () => { unsub1(); unsub2(); unsub3(); unsub4(); };
  }, [on]);

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking]);

  // Welcome message on agent switch
  useEffect(() => {
    if (selectedAgent) {
      setSessionId(null);
      setMessages([{
        id: 'welcome',
        role: 'assistant',
        content: `Hello! I'm **${selectedAgent.name}**.\n\n${selectedAgent.description || 'How can I help you today?'}\n\nI'm powered by **${providerLabels[selectedAgent.provider] || selectedAgent.provider}** (${selectedAgent.model}). ${selectedAgent.readOnly ? '🔒 I operate in **read-only** mode.' : '🔓 I have **full access** to read and modify data.'}`,
        timestamp: new Date()
      }]);
    } else {
      setSessionId(null);
      setMessages([]);
    }
  }, [selectedAgentId]);

  const handleSend = () => {
    if (!input.trim() || !selectedAgentId || !emit) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setIsThinking(true);

    emit('CHAT_MESSAGE', {
      message: input,
      agentId: selectedAgentId,
      sessionId: sessionId || undefined
    });

    setInput("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFeedback = async (msgObj: ChatMessage, rating: number) => {
    if (!msgObj.messageId) {
      toast.error('Cannot rate this message yet. Please try again later.');
      return;
    }
    
    // Optimistic UI updates
    setMessages(prev => prev.map(m => m.id === msgObj.id ? { ...m, rating } : m));
    
    try {
      const res = await fetch('/api/ai/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messageId: msgObj.messageId,
          agentId: selectedAgentId,
          rating
        })
      });
      if (!res.ok) throw new Error();
      toast.success(rating === 1 ? 'Positive feedback logged!' : 'Negative feedback logged.');
    } catch (e) {
      toast.error('Failed to submit feedback.');
      // Revert explicit optimism
      setMessages(prev => prev.map(m => m.id === msgObj.id ? { ...m, rating: undefined } : m));
    }
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* ─── LEFT SIDEBAR: Agent Config Summary ─── */}
      <div className="w-72 border-r flex flex-col bg-card/50 shrink-0">
        <div className="p-4 border-b">
          <h2 className="text-sm font-semibold mb-3 flex items-center gap-2"><Sparkles className="w-4 h-4 text-indigo-400" /> Chatbot Studio</h2>
          <Select value={selectedAgentId} onValueChange={setSelectedAgentId}>
            <SelectTrigger className="h-9">
              <SelectValue placeholder="Select an Agent..." />
            </SelectTrigger>
            <SelectContent>
              {agents?.filter((a: any) => a.isActive).map((a: any) => (
                <SelectItem key={a.id} value={a.id}>
                  <span className="flex items-center gap-2">
                    <Bot className="w-3.5 h-3.5" /> {a.name}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedAgent ? (
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-5">
              {/* Provider */}
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">Provider</p>
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-indigo-400" />
                  <span className="text-sm font-medium">{providerLabels[selectedAgent.provider] || selectedAgent.provider}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{selectedAgent.model}</p>
              </div>

              {/* Access Level */}
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">Access Level</p>
                <Badge variant={selectedAgent.readOnly ? "secondary" : "default"} className="text-xs gap-1.5">
                  {selectedAgent.readOnly ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                  {selectedAgent.readOnly ? "Read-Only" : "Full Access"}
                </Badge>
              </div>

              {/* BYOK Status */}
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">API Keys</p>
                <Badge variant="outline" className={`text-xs gap-1.5 ${selectedAgent.customApiKeys && Object.keys(selectedAgent.customApiKeys).length > 0 ? 'text-emerald-600 border-emerald-200 bg-emerald-50' : ''}`}>
                  <KeyRound className="w-3 h-3" />
                  {selectedAgent.customApiKeys && Object.keys(selectedAgent.customApiKeys).length > 0 ? "BYOK Active" : "Gateway Pool"}
                </Badge>
              </div>

              {/* Tools */}
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">Available Tools</p>
                <div className="space-y-1.5">
                  {['read_record', 'list_records', 'update_record', 'builder_write_code', 'builder_add_query', 'builder_update_styles', 'update_ui_state'].map(tool => {
                    const isWrite = tool === 'update_record';
                    const disabled = selectedAgent.readOnly && isWrite;
                    return (
                      <div key={tool} className={`flex items-center gap-2 text-xs px-2 py-1.5 rounded-md ${disabled ? 'opacity-30 line-through bg-muted/20' : 'bg-muted/40'}`}>
                        <Wrench className="w-3 h-3 text-muted-foreground shrink-0" />
                        <span className="font-mono">{tool}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* System Prompt Preview */}
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">System Prompt</p>
                <div className="bg-muted/30 rounded-md p-2 border border-dashed">
                  <p className="text-[10px] text-muted-foreground font-mono whitespace-pre-wrap line-clamp-6">{selectedAgent.systemPrompt}</p>
                </div>
              </div>
            </div>
          </ScrollArea>
        ) : (
          <div className="flex-1 flex items-center justify-center p-6">
            <p className="text-sm text-muted-foreground text-center">Select an agent from the dropdown to begin a conversation.</p>
          </div>
        )}
      </div>

      {/* ─── RIGHT PANEL: Chat Interface ─── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="h-14 border-b flex items-center px-6 bg-card/30 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center">
              <Bot className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <p className="text-sm font-semibold">{selectedAgent?.name || "No Agent Selected"}</p>
              <p className="text-[10px] text-muted-foreground">{selectedAgent ? `${selectedAgent.provider} · ${selectedAgent.model}` : "Select an agent to start chatting"}</p>
            </div>
          </div>
          {ctx?.status && (
            <div className="ml-auto flex items-center gap-3">
              {sessionId && (
                <Button variant="ghost" size="sm" onClick={() => { setSessionId(null); setMessages([]); }} className="text-xs h-7 text-muted-foreground hover:text-foreground">Clear Session</Button>
              )}
              <Badge variant="outline" className="text-[10px] gap-1.5">
                <CircleDot className={`w-2.5 h-2.5 ${ctx.status === 'connected' ? 'text-emerald-500' : 'text-amber-500'}`} />
                {ctx.status}
              </Badge>
            </div>
          )}
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4" data-testid="chat-messages-container" data-state={isThinking ? 'thinking' : 'idle'}>
          {messages.map(msg => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`} data-testid={`chat-message-${msg.role}`} data-role={msg.role}>
              {msg.role === 'tool' ? (
                /* Tool execution card */
                <div className="max-w-[80%] bg-amber-500/5 border border-amber-500/20 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Wrench className="w-3.5 h-3.5 text-amber-500" />
                    <span className="text-xs font-semibold text-amber-600">Tool Executed: {msg.toolName}</span>
                  </div>
                  {msg.toolArgs && (
                    <pre className="text-[10px] font-mono text-muted-foreground bg-muted/30 rounded p-2 overflow-x-auto">{JSON.stringify(msg.toolArgs, null, 2)}</pre>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">{msg.content}</p>
                </div>
              ) : (
                <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-br-md'
                    : 'bg-muted/50 border rounded-bl-md'
                }`}>
                  <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  
                  <div className={`flex items-center mt-1.5 ${msg.role === 'assistant' ? 'justify-between' : 'justify-end'}`}>
                    <p className={`text-[9px] ${msg.role === 'user' ? 'text-indigo-200' : 'text-muted-foreground'}`}>
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    
                    {msg.role === 'assistant' && msg.messageId && (
                      <div className="flex gap-1.5 opacity-50 hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => handleFeedback(msg, 1)}
                          className={`p-1 hover:bg-muted rounded text-muted-foreground hover:text-emerald-500 transition-colors ${msg.rating === 1 ? 'text-emerald-500 bg-emerald-500/10 opacity-100' : ''}`}
                          title="Helpful"
                        >
                          <ThumbsUp className="w-3 h-3" />
                        </button>
                        <button 
                          onClick={() => handleFeedback(msg, -1)}
                          className={`p-1 hover:bg-muted rounded text-muted-foreground hover:text-rose-500 transition-colors ${msg.rating === -1 ? 'text-rose-500 bg-rose-500/10 opacity-100' : ''}`}
                          title="Not Helpful"
                        >
                          <ThumbsDown className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Typing indicator */}
          {isThinking && (
            <div className="flex justify-start">
              <div className="bg-muted/50 border rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                <span className="text-sm text-muted-foreground">Thinking...</span>
              </div>
            </div>
          )}

          {/* Empty state */}
          {messages.length === 0 && !selectedAgentId && (
            <div className="h-full flex flex-col items-center justify-center text-center px-10">
              <Bot className="w-16 h-16 text-indigo-500/20 mb-4" />
              <h3 className="text-xl font-semibold mb-2">Chatbot Studio</h3>
              <p className="text-sm text-muted-foreground max-w-md">Select a Gateway Agent from the sidebar to start a conversation. The AI will use that agent's provider, model, system prompt and tool permissions.</p>
            </div>
          )}
        </div>

        {/* Input bar */}
        <div className="border-t p-4 bg-card/30 shrink-0">
          <div className="flex items-center gap-3 max-w-4xl mx-auto">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={selectedAgentId ? "Type a message..." : "Select an agent first..."}
              disabled={!selectedAgentId || isThinking}
              className="flex-1 h-11"
              data-testid="chatbot-studio-input"
            />
            <Button
              size="icon"
              onClick={handleSend}
              disabled={!selectedAgentId || !input.trim() || isThinking}
              className="h-11 w-11 bg-indigo-600 hover:bg-indigo-700 text-white shrink-0"
              data-testid="chatbot-studio-submit"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-[9px] text-muted-foreground text-center mt-2">Conversations are persisted using Threaded Session Memory. You can clear the session to start fresh.</p>
        </div>
      </div>
    </div>
  );
}
