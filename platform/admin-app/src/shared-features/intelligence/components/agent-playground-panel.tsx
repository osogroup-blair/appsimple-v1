import { useState, useEffect, useRef, useContext } from 'react';
import { Button, Input, Badge, ScrollArea } from '@appsimple/ui';
import { RealtimeContext } from '@appsimple/shared-features';
import { Bot, Send, X, Loader2, Sparkles, Wrench, Eye } from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'tool';
  content: string;
  toolName?: string;
  toolArgs?: any;
  timestamp: Date;
}

export function AgentPlaygroundPanel({ agent, onClose }: { agent: any, onClose: () => void }) {
  const ctx = useContext(RealtimeContext);
  const emit = ctx?.emit;
  const on = ctx?.on;

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [telemetry, setTelemetry] = useState<any>(null);
  const [promptPreview, setPromptPreview] = useState<string | null>(null);
  const [showInspector, setShowInspector] = useState(true);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initial welcome message
    setMessages([{
      id: 'welcome',
      role: 'assistant',
      content: `Test Mode Sandbox: I'm **${agent.name}**. My actions are isolated to your test session. How can I help?`,
      timestamp: new Date()
    }]);

    // Fetch prompt preview
    fetch(`/api/ai/agents/${agent.id}/prompt-preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: "Hello", user: { id: 'admin-tester', role: 'ADMIN' } })
    })
      .then(res => res.json())
      .then(data => {
        if (data.prompt) setPromptPreview(data.prompt);
      })
      .catch(console.error);
  }, [agent]);

  useEffect(() => {
    if (!on) return;

    const unsub1 = on('CHAT_RESPONSE', (data: any) => {
      setIsThinking(false);
      if (data.sessionId) setSessionId(data.sessionId);
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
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
        content: `Tool executed`,
        toolName: data.action,
        toolArgs: data.payload,
        timestamp: new Date()
      }]);
    });

    const unsub4 = on('CHAT_TELEMETRY', (data: any) => {
      setTelemetry(data);
    });

    return () => { unsub1(); unsub2(); unsub3(); unsub4(); };
  }, [on]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking]);

  const handleSend = () => {
    if (!input.trim() || !emit) return;
    const text = input;
    setInput("");
    
    setMessages(prev => [...prev, {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      timestamp: new Date()
    }]);
    
    setIsThinking(true);
    setTelemetry(null);

    emit('CHAT_MESSAGE', {
      message: text,
      agentId: agent.id,
      sessionId: sessionId || undefined,
      isTest: true
    });
  };

  return (
    <div className="fixed inset-y-0 right-0 w-[55vw] max-w-4xl bg-background border-l shadow-2xl flex flex-col z-50 transform transition-transform duration-300">
      <div className="h-14 border-b flex items-center justify-between px-4 bg-muted/40">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-indigo-500" />
          <h2 className="font-semibold">Playground: {agent.name}</h2>
          <Badge variant="outline" className="ml-2 text-[10px] text-amber-500 border-amber-500/30">Test Mode</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setShowInspector(!showInspector)}
                  className={`text-xs ${showInspector ? 'bg-muted' : ''}`}>
            <Eye className="w-3.5 h-3.5 mr-1.5" /> Inspector
          </Button>
          <Button variant="ghost" size="icon" onClick={onClose}><X className="w-4 h-4" /></Button>
        </div>
      </div>

      <div className="flex-1 flex min-h-0">
        {/* Chat Area */}
        <div className="flex-1 flex flex-col min-w-0 border-r">
          <ScrollArea ref={scrollRef} className="flex-1 p-4">
             <div className="space-y-4">
               {messages.map(msg => (
                 <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                   {msg.role === 'tool' ? (
                     <div className="max-w-[85%] bg-amber-500/5 border border-amber-500/20 rounded-lg p-2.5">
                       <div className="flex items-center gap-1.5 mb-1.5">
                         <Wrench className="w-3 h-3 text-amber-600" />
                         <span className="text-xs font-semibold text-amber-600">Tool: {msg.toolName}</span>
                       </div>
                       {msg.toolArgs && (
                         <pre className="text-[10px] font-mono text-muted-foreground bg-muted/50 rounded p-1.5 overflow-x-auto whitespace-pre-wrap max-h-40">{JSON.stringify(msg.toolArgs, null, 2)}</pre>
                       )}
                     </div>
                   ) : (
                     <div className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-br-sm' : 'bg-muted border rounded-bl-sm'}`}>
                       <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                     </div>
                   )}
                 </div>
               ))}
               {isThinking && (
                 <div className="flex justify-start">
                   <div className="bg-muted border rounded-2xl rounded-bl-sm px-4 py-2 flex items-center gap-2">
                     <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                     <span className="text-xs text-muted-foreground">Thinking...</span>
                   </div>
                 </div>
               )}
             </div>
          </ScrollArea>
          
          <div className="p-3 border-t bg-card">
            <div className="flex items-center gap-2">
              <Input 
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
                placeholder="Message test agent..."
                disabled={isThinking}
                className="h-9 text-sm"
              />
              <Button size="icon" onClick={handleSend} disabled={isThinking || !input.trim()} className="h-9 w-9 shrink-0">
                <Send className="w-4 h-4" />
              </Button>
            </div>
            {telemetry && (
              <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
                <span>Latency: {telemetry.durationMs}ms</span>
                <span>Tokens: {telemetry.promptTokens} in / {telemetry.completionTokens} out</span>
              </div>
            )}
          </div>
        </div>

        {/* Inspector Panel */}
        {showInspector && (
          <div className="w-80 flex flex-col bg-muted/10 shrink-0">
            <div className="p-3 border-b bg-card/50">
              <h3 className="text-xs font-semibold flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Telemetry & Inspector</h3>
            </div>
            <ScrollArea className="flex-1 p-3">
              <div className="space-y-4">
                {/* Telemetry Block */}
                <div>
                  <h4 className="text-[10px] uppercase font-semibold text-muted-foreground mb-1.5">Last Request</h4>
                  {telemetry ? (
                    <div className="text-xs bg-muted/40 border rounded p-2 space-y-1 font-mono">
                      <div className="flex justify-between"><span>Duration:</span> <span>{telemetry.durationMs}ms</span></div>
                      <div className="flex justify-between"><span>Prompt:</span> <span>{telemetry.promptTokens} tk</span></div>
                      <div className="flex justify-between"><span>Completion:</span> <span>{telemetry.completionTokens} tk</span></div>
                      {telemetry.toolsInvoked?.length > 0 && (
                        <div className="pt-1 mt-1 border-t flex flex-col gap-0.5">
                          <span>Tools invoked:</span>
                          {telemetry.toolsInvoked.map((t: string, i: number) => (
                             <span key={i} className="text-[10px] text-amber-600 truncate">- {t}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : <div className="text-[10px] text-muted-foreground">No telemetry available</div>}
                </div>

                {/* Prompt Preview Block */}
                <div>
                  <h4 className="text-[10px] uppercase font-semibold text-muted-foreground mb-1.5">Expanded System Prompt</h4>
                  <div className="bg-card border rounded p-2 text-[10px] font-mono text-muted-foreground whitespace-pre-wrap break-words">
                    {promptPreview ? promptPreview : <Loader2 className="w-3 h-3 animate-spin mx-auto my-2" />}
                  </div>
                </div>
              </div>
            </ScrollArea>
          </div>
        )}
      </div>
    </div>
  );
}
