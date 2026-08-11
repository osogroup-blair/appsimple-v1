import { useState, useEffect, useRef, useContext, useCallback } from 'react';
import { useChatContext } from './chat-context';
import { RealtimeContext } from '../realtime/use-realtime';
import type { ConnectionStatus } from '../realtime/use-realtime';
import { scanInteractiveElements, serializeSnapshot } from './dom-scanner';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './chat-overlay.css';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'tool' | 'system';
  content: string;
  toolName?: string;
  toolArgs?: any;
  messageId?: string;
  timestamp: Date;
}

type PanelTab = 'chat' | 'context';

// ─── SVG Icons (inlined to avoid dependency) ──────────────────────────────────

function MessageCircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 21 1.9-5.7a8.5 8.5 0 1 1 3.8 3.8z"/>
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
    </svg>
  );
}

function SendIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>
    </svg>
  );
}

function BotIcon({ className, color }: { className?: string; color?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>
    </svg>
  );
}

function WrenchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
    </svg>
  );
}

function SparklesIcon({ className, color }: { className?: string; color?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={color || 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
      <path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/>
    </svg>
  );
}

function EyeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>
    </svg>
  );
}

function ChevronIcon({ className, open }: { className?: string; open: boolean }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      style={{ transform: open ? 'rotate(90deg)' : 'rotate(0)', transition: 'transform 0.2s' }}>
      <path d="m9 18 6-6-6-6"/>
    </svg>
  );
}

function CopyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
    </svg>
  );
}

// ─── Context Inspector Sub-Component ──────────────────────────────────────────

function ContextInspector() {
  const chatCtx = useChatContext();
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    route: true,
    platformObjects: true,
    dataLayout: true,
    uiState: true,
    agent: true
  });

  const platformObjects = chatCtx.getPlatformObjects();
  const uiState = chatCtx.getUiState();
  const pageId = chatCtx.getPageId();

  // Refresh on interval so data stays current
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick(v => v + 1), 2000);
    return () => clearInterval(t);
  }, []);

  const toggle = (key: string) => {
    setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const copyToClipboard = (data: any) => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2));
  };

  return (
    <div className="ctx-inspector">
      {/* Route Section */}
      <div className="ctx-section">
        <div className="ctx-section-header" role="button" tabIndex={0} onClick={() => toggle('route')}>
          <ChevronIcon className="ctx-chevron" open={expandedSections.route} />
          <span className="ctx-section-title">Route & Page</span>
          <span className="ctx-badge">active</span>
          <button className="ctx-copy-btn" onClick={(e) => { e.stopPropagation(); copyToClipboard({ route: chatCtx.route, pageId }); }} title="Copy to clipboard">
            <CopyIcon className="w-3 h-3" />
          </button>
        </div>
        {expandedSections.route && (
          <div className="ctx-section-body">
            <div className="ctx-row">
              <span className="ctx-label">Current Route</span>
              <code className="ctx-value">{chatCtx.route}</code>
            </div>
            {pageId && (
              <div className="ctx-row">
                <span className="ctx-label">Page ID</span>
                <code className="ctx-value ctx-mono">{pageId}</code>
              </div>
            )}
            <div className="ctx-row">
              <span className="ctx-label">Resolution Source</span>
              <span className="ctx-value">{chatCtx.agent?.source === 'page' ? 'CMS Page' : chatCtx.agent?.source === 'route' ? 'Route Pattern' : chatCtx.agent?.source === 'system' ? 'System Default' : 'None'}</span>
            </div>
          </div>
        )}
      </div>

      {/* Platform Objects Section */}
      <div className="ctx-section">
        <div className="ctx-section-header" role="button" tabIndex={0} onClick={() => toggle('platformObjects')}>
          <ChevronIcon className="ctx-chevron" open={expandedSections.platformObjects} />
          <span className="ctx-section-title">Platform Objects</span>
          <span className="ctx-count">{platformObjects.length}</span>
          {platformObjects.length > 0 && (
            <button className="ctx-copy-btn" onClick={(e) => { e.stopPropagation(); copyToClipboard(platformObjects); }} title="Copy to clipboard">
              <CopyIcon className="w-3 h-3" />
            </button>
          )}
        </div>
        {expandedSections.platformObjects && (
          <div className="ctx-section-body">
            {platformObjects.length === 0 ? (
              <div className="ctx-empty">No objects registered by this page</div>
            ) : (
              platformObjects.map((obj, i) => (
                <PlatformObjectCard key={obj.id || i} obj={obj} onCopy={copyToClipboard} />
              ))
            )}
          </div>
        )}
      </div>

      {/* Data Layout Section */}
      <div className="ctx-section">
        <div className="ctx-section-header" role="button" tabIndex={0} onClick={() => toggle('dataLayout')}>
          <ChevronIcon className="ctx-chevron" open={expandedSections.dataLayout} />
          <span className="ctx-section-title">Data Layout</span>
          <span className="ctx-badge" style={{ background: 'hsl(210 100% 50% / 0.1)', color: 'hsl(210 100% 40%)' }}>live</span>
        </div>
        {expandedSections.dataLayout && (
          <div className="ctx-section-body">
            {platformObjects.filter(o => o.type === 'QueryDefinitions' || o.type === 'PageViewData').length === 0 ? (
              <div className="ctx-empty">No data queries bound to this page.</div>
            ) : (
              <>
                {platformObjects.filter(o => o.type === 'QueryDefinitions').map(q => (
                  <div key={q.id} style={{ marginBottom: '8px' }}>
                    <div className="ctx-actions-header">Backend Queries</div>
                    {q.queries?.map((query: any) => (
                      <div key={query.id} className="ctx-action-item" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', padding: '6px' }}>
                        <div style={{ fontWeight: 600 }}>{query.name} <span style={{ opacity: 0.5, fontSize: '9px', fontWeight: 'normal' }}>({query.model}.{query.operation})</span></div>
                        <code style={{ fontSize: '9px', background: 'rgba(0,0,0,0.1)', padding: '2px 4px', borderRadius: '2px', marginTop: '2px' }}>bindTo: {query.bindTo}</code>
                      </div>
                    ))}
                  </div>
                ))}
                
                {platformObjects.filter(o => o.type === 'PageViewData').map(d => (
                  <div key={d.id}>
                    <div className="ctx-actions-header">Mock Payload Context</div>
                    <div className="ctx-json-block" style={{ maxHeight: '150px', overflow: 'auto' }}>
                      <pre style={{ fontSize: '9px', margin: 0, padding: '4px' }}>
                        {JSON.stringify(Object.fromEntries(Object.entries(d).filter(([k]) => k !== 'id' && k !== 'type')), null, 2)}
                      </pre>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {/* UI State Section */}
      <div className="ctx-section">
        <div className="ctx-section-header" role="button" tabIndex={0} onClick={() => toggle('uiState')}>
          <ChevronIcon className="ctx-chevron" open={expandedSections.uiState} />
          <span className="ctx-section-title">UI State</span>
          <span className="ctx-count">{Object.keys(uiState).length} keys</span>
          {Object.keys(uiState).length > 0 && (
            <button className="ctx-copy-btn" onClick={(e) => { e.stopPropagation(); copyToClipboard(uiState); }} title="Copy to clipboard">
              <CopyIcon className="w-3 h-3" />
            </button>
          )}
        </div>
        {expandedSections.uiState && (
          <div className="ctx-section-body">
            {Object.keys(uiState).length === 0 ? (
              <div className="ctx-empty">No UI state registered</div>
            ) : (
              <div className="ctx-json-block">
                {Object.entries(uiState).map(([key, val]) => (
                  <div key={key} className="ctx-row">
                    <span className="ctx-label">{key}</span>
                    <code className="ctx-value ctx-mono">
                      {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                    </code>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Agent Info Section */}
      <div className="ctx-section">
        <div className="ctx-section-header" role="button" tabIndex={0} onClick={() => toggle('agent')}>
          <ChevronIcon className="ctx-chevron" open={expandedSections.agent} />
          <span className="ctx-section-title">Agent & Capabilities</span>
          <span className="ctx-badge" style={{ background: chatCtx.agent ? 'hsl(142 76% 46% / 0.15)' : 'hsl(0 84% 60% / 0.15)', color: chatCtx.agent ? 'hsl(142 76% 36%)' : 'hsl(0 84% 50%)' }}>
            {chatCtx.agent ? 'assigned' : 'none'}
          </span>
          {chatCtx.agent && (
            <button className="ctx-copy-btn" onClick={(e) => { e.stopPropagation(); copyToClipboard(chatCtx.agent); }} title="Copy to clipboard">
              <CopyIcon className="w-3 h-3" />
            </button>
          )}
        </div>
        {expandedSections.agent && (
          <div className="ctx-section-body">
            {chatCtx.agent ? (
              <>
                <div className="ctx-row">
                  <span className="ctx-label">Agent Name</span>
                  <span className="ctx-value">{chatCtx.agent.agentName}</span>
                </div>
                <div className="ctx-row">
                  <span className="ctx-label">Provider</span>
                  <code className="ctx-value ctx-mono">{chatCtx.agent.provider}</code>
                </div>
                <div className="ctx-row">
                  <span className="ctx-label">Model</span>
                  <code className="ctx-value ctx-mono">{chatCtx.agent.model}</code>
                </div>
                
                {chatCtx.getPageAgentMeta()?.systemInstructions && (
                  <div className="ctx-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
                    <span className="ctx-label">Custom System Instructions</span>
                    <div className="ctx-value" style={{ 
                      fontSize: '10px', 
                      background: 'rgba(0,0,0,0.05)', 
                      padding: '8px', 
                      borderRadius: '4px',
                      width: '100%',
                      fontFamily: 'monospace',
                      whiteSpace: 'pre-wrap',
                      maxHeight: '150px',
                      overflowY: 'auto',
                      border: '1px solid rgba(0,0,0,0.1)'
                     }}>
                      {chatCtx.getPageAgentMeta()?.systemInstructions}
                    </div>
                  </div>
                )}
                
                <div className="ctx-actions-header">Available Actions</div>
                <div className="ctx-action-list">
                  {chatCtx.getPageActions().length > 0 ? (
                    chatCtx.getPageActions().map(action => (
                      <div key={action.id} className="ctx-action-item">
                        <WrenchIcon className="w-3 h-3" />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, overflow: 'hidden' }}>
                          <span style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{action.label}</span>
                          <span style={{ fontSize: '9px', opacity: 0.7, lineHeight: 1.3 }}>{action.description}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <>
                      <div className="ctx-action-item">
                        <WrenchIcon className="w-3 h-3" />
                        <span>Read page context data</span>
                      </div>
                      <div className="ctx-action-item">
                        <WrenchIcon className="w-3 h-3" />
                        <span>Access platform objects</span>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="ctx-empty">No agent assigned to this route</div>
            )}
          </div>
        )}
      </div>
      
      {/* Scroll Spacer to prevent bottom from cutting off */}
      <div style={{ height: '12px', flexShrink: 0 }} />
    </div>
  );
}

function PlatformObjectCard({ obj, onCopy }: { obj: any; onCopy: (d: any) => void }) {
  const [expanded, setExpanded] = useState(false);
  const { id, type, ...rest } = obj;
  const fieldCount = Object.keys(rest).length;

  return (
    <div className="ctx-object-card">
      <div className="ctx-object-header" role="button" tabIndex={0} onClick={() => setExpanded(!expanded)}>
        <ChevronIcon className="ctx-chevron-sm" open={expanded} />
        <span className="ctx-object-type">{type}</span>
        <code className="ctx-object-id">{id}</code>
        <span className="ctx-object-fields">{fieldCount} fields</span>
        <button className="ctx-copy-btn-sm" onClick={(e) => { e.stopPropagation(); onCopy(obj); }} title="Copy">
          <CopyIcon className="w-2.5 h-2.5" />
        </button>
      </div>
      {expanded && (
        <div className="ctx-object-body">
          {Object.entries(rest).map(([key, val]) => (
            <div key={key} className="ctx-row compact">
              <span className="ctx-label">{key}</span>
              <code className="ctx-value ctx-mono">
                {typeof val === 'object' ? JSON.stringify(val) : String(val)}
              </code>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── ChatOverlay Component ────────────────────────────────────────────────────

export function ChatOverlay() {
  const chatCtx = useChatContext();
  const rtCtx = useContext(RealtimeContext);
  const emit = rtCtx?.emit;
  const on = rtCtx?.on;
  const connectionStatus: ConnectionStatus = rtCtx?.status ?? 'disconnected';

  const isOpen = chatCtx.isPanelOpen;
  const setIsOpen = chatCtx.setIsPanelOpen;

  const [activeTab, setActiveTab] = useState<PanelTab>('chat');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [handoffAgent, setHandoffAgent] = useState<{ name: string; reason: string } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const prevAgentIdRef = useRef<string | null>(null);

  // ─── Resize Logic ────────────────────────────────────────────────────────
  const panelRef = useRef<HTMLDivElement>(null);
  const [panelWidth, setPanelWidth] = useState(440);
  const isResizingRef = useRef(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizingRef.current) return;
      const newWidth = window.innerWidth - e.clientX;
      if (newWidth > 300 && newWidth < 800) {
        setPanelWidth(newWidth);
      }
    };
    const handleMouseUp = () => {
      isResizingRef.current = false;
      document.body.style.cursor = '';
    };

    if (isOpen) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isOpen]);

  const handleMouseDown = () => {
    isResizingRef.current = true;
    document.body.style.cursor = 'col-resize';
  };

  // ─── WebSocket Listeners ─────────────────────────────────────────────────

  useEffect(() => {
    if (!on) return;

    const unsub1 = on('CHAT_RESPONSE', (data: any) => {
      setIsThinking(false);
      if (data.sessionId) setSessionId(data.sessionId);
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.text,
        messageId: data.messageId,
        timestamp: new Date()
      }]);
    });

    const unsub2 = on('CHAT_ERROR', (data: any) => {
      setIsThinking(false);
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: `⚠️ ${data.error}`,
        timestamp: new Date()
      }]);
    });

    const unsub3 = on('CHAT_UI_ACTION', (data: any) => {
      const { action, payload } = data;

      // ── Universal DOM Actions ────────────────────────────────────────
      if (action === 'dom_scan') {
        setTimeout(() => {
          const elements = scanInteractiveElements();
          if (emit) emit('CHAT_SCAN_RESULT', { requestId: payload?.requestId, elements });
          setMessages(prev => [...prev, {
            id: crypto.randomUUID(),
            role: 'tool',
            content: `Scanned ${elements.length} interactive elements`,
            toolName: 'Scanned Elements',
            timestamp: new Date()
          }]);
        }, 100);
        return;
      }

      if (action === 'dom_read_content') {
        setTimeout(() => {
          // Temporarily hide the chat overlay to prevent reading our own messages
          const overlay = document.querySelector('.chat-overlay-panel') as HTMLElement;
          const fab = document.querySelector('.chat-overlay-fab') as HTMLElement;
          const overlayDisplay = overlay ? overlay.style.display : '';
          const fabDisplay = fab ? fab.style.display : '';
          
          if (overlay) overlay.style.display = 'none';
          if (fab) fab.style.display = 'none';

          // Force a reflow
          void document.body.offsetHeight;

          // Prefer <main> or a known main content wrapper if available, fallback to body
          const mainNode = document.querySelector('main') || document.querySelector('.app-layout-main') || document.body;
          
          // Extract text recursively to include hidden elements (display: none, visibility: hidden)
          // while maintaining basic block formatting and stripping scripts/styles.
          const extractText = (node: Node): string => {
            if (node.nodeType === Node.TEXT_NODE) {
              return node.textContent || '';
            }
            if (node.nodeType === Node.ELEMENT_NODE) {
              const el = node as HTMLElement;
              // Skip chat overlay itself during recursive scan
              if (el.classList && (el.classList.contains('chat-overlay-panel') || el.classList.contains('chat-overlay-fab'))) return '';
              if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return '';
              
              const blockTags = new Set(['DIV', 'P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'TR', 'SECTION', 'ARTICLE', 'MAIN', 'NAV', 'HEADER', 'FOOTER']);
              let text = '';
              for (let i = 0; i < node.childNodes.length; i++) {
                text += extractText(node.childNodes[i]);
              }
              if (blockTags.has(el.tagName)) {
                text += '\n';
              }
              return text;
            }
            return '';
          };

          let content = extractText(mainNode);
          
          // Cleanup excessive whitespace
          content = content.replace(/[ \t]+/g, ' ').replace(/\n\s*\n/g, '\n').trim();

          // Truncate to reasonable token limit (e.g., 10,000 characters)
          if (content.length > 10000) {
            content = content.substring(0, 10000) + '\n...[Truncated]';
          }

          // Restore UI
          if (overlay) overlay.style.display = overlayDisplay;
          if (fab) fab.style.display = fabDisplay;

          if (emit) emit('CHAT_READ_RESULT', { requestId: payload?.requestId, content });
          
          setMessages(prev => [...prev, {
            id: crypto.randomUUID(),
            role: 'tool',
            content: `Read page content (${content.length} characters)`,
            toolName: 'Read Page',
            timestamp: new Date()
          }]);
        }, 100);
        return;
      }

      if (action === 'dom_click') {
        const el = document.querySelector(payload?.selector) as HTMLElement | null;
        if (el) el.click();
      } else if (action === 'dom_fill') {
        const el = document.querySelector(payload?.selector) as HTMLInputElement | null;
        if (el) {
          // Use React-compatible value setter
          const nativeSetter = Object.getOwnPropertyDescriptor(
            el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
            'value'
          )?.set;
          if (nativeSetter) nativeSetter.call(el, payload?.value || '');
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
      } else if (action === 'dom_select') {
        const el = document.querySelector(payload?.selector) as HTMLSelectElement | null;
        if (el) {
          el.value = payload?.value || '';
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
      } else if (action === 'dom_toggle') {
        const el = document.querySelector(payload?.selector) as HTMLElement | null;
        if (el) el.click();
      } else if (action === 'dom_scroll') {
        const el = document.querySelector(payload?.selector) as HTMLElement | null;
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }

      // ── Page-specific action handler (existing behavior) ──────────
      chatCtx.dispatchPageAction(action, payload);

      // ── Tool card in chat ─────────────────────────────────────────
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: 'tool',
        content: action.startsWith('dom_') ? `DOM: ${action}` : 'Action dispatched',
        toolName: action.startsWith('dom_') ? `DOM Execution` : action,
        toolArgs: payload,
        timestamp: new Date()
      }]);
    });

    const unsub4 = on('CHAT_AGENT_TRANSFERRED' as any, (data: any) => {
      setIsThinking(false);
      setHandoffAgent({ name: data.agentName, reason: data.reason });
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: 'system',
        content: `🔄 Transferred to ${data.agentName}. Reason: ${data.reason}`,
        timestamp: new Date()
      }]);
    });

    return () => { unsub1(); unsub2(); unsub3(); unsub4(); };
  }, [on]);

  // ─── Agent Change Detection ──────────────────────────────────────────────

  useEffect(() => {
    if (!chatCtx.agent) {
      prevAgentIdRef.current = null;
      return;
    }
    const newAgentId = chatCtx.agent.agentId;
    const prevAgentId = prevAgentIdRef.current;
    if (prevAgentId && prevAgentId !== newAgentId) {
      setHandoffAgent({
        name: chatCtx.agent.agentName,
        reason: 'You navigated to a new page with a different assistant.'
      });
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: 'system',
        content: `🔄 Switched to ${chatCtx.agent!.agentName} for this page.`,
        timestamp: new Date()
      }]);
    }
    prevAgentIdRef.current = newAgentId;
  }, [chatCtx.agent]);

  // ─── Auto-Scroll ─────────────────────────────────────────────────────────

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  // ─── Focus input when panel opens ────────────────────────────────────────

  useEffect(() => {
    if (isOpen && activeTab === 'chat') {
      setTimeout(() => inputRef.current?.focus(), 350);
    }
  }, [isOpen, activeTab]);

  // ─── Send Message ────────────────────────────────────────────────────────

  const handleSend = useCallback(() => {
    if (!input.trim() || !emit || !chatCtx.agent) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setIsThinking(true);

    // Auto-scan interactive elements at send time
    const scannedElements = serializeSnapshot(scanInteractiveElements());

    emit('CHAT_MESSAGE', {
      message: input,
      agentId: chatCtx.agent.agentId,
      sessionId: sessionId || undefined,
      route: chatCtx.route,
      pageId: chatCtx.getPageId() || undefined,
      platformObjects: chatCtx.getPlatformObjects(),
      uiState: chatCtx.getUiState(),
      availableActions: chatCtx.getPageActions(),
      agentMeta: chatCtx.getPageAgentMeta(),
      interactiveElements: scannedElements
    });

    setInput('');
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.focus();
    }
  }, [input, emit, chatCtx, sessionId]);

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 150)}px`;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ─── New Conversation ────────────────────────────────────────────────────

  const handleNewConversation = () => {
    setSessionId(null);
    setMessages([]);
    setHandoffAgent(null);
  };

  // ─── Render ──────────────────────────────────────────────────────────────

  const agent = chatCtx.agent;
  const hasAgent = !!agent;

  const hasAuthToken = typeof window !== 'undefined' && 
    (localStorage.getItem('admin-token') || localStorage.getItem('auth_token'));

  // Don't render anything if user isn't authenticated
  if (!hasAuthToken) return null;

  return (
    <>
      {/* Side Panel */}
      <div 
        ref={panelRef}
        className={`chat-overlay-panel ${isOpen ? 'is-open' : ''}`} 
        data-testid="chat-overlay-panel"
        style={{ '--chat-panel-width': `${panelWidth}px` } as React.CSSProperties}
      >
        {/* Resize Handle */}
        <div 
          className="chat-panel-resize-handle" 
          title="Drag to resize" 
          onMouseDown={handleMouseDown}
        />
        {/* Header */}
        <div className="chat-panel-header">
          <div className="agent-avatar">
            {hasAgent ? (
              <BotIcon className="w-[18px] h-[18px]" color="hsl(243 75% 59%)" />
            ) : (
              <SparklesIcon className="w-[18px] h-[18px]" color="hsl(var(--muted-foreground))" />
            )}
          </div>
          <div className="agent-info">
            <div className="agent-name" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>{hasAgent ? agent.agentName : 'AI Assistant'}</span>
              {agent?.source === 'system' && (
                <span 
                  title="This is the platform default assistant. Assign a custom agent to this route in Page Agent Routes."
                  style={{ padding: '1px 5px', borderRadius: '4px', fontSize: '9px', background: 'hsl(210 20% 92%)', color: 'hsl(210 20% 40%)', fontWeight: 600, textTransform: 'uppercase', cursor: 'help' }}
                >
                  system
                </span>
              )}
            </div>
            <div className="agent-meta">
              {hasAgent && (
                <>
                  <span>{agent.provider}</span>
                  <span>·</span>
                  <span>{agent.model}</span>
                  <span>·</span>
                </>
              )}
              <span className={`chat-status-dot ${connectionStatus}`} />
              <span>{connectionStatus}</span>
              {connectionStatus === 'disconnected' && (
                <button
                  className="chat-header-btn"
                  style={{ marginLeft: '4px', fontSize: '9px' }}
                  onClick={() => window.location.reload()}
                >
                  Reconnect
                </button>
              )}
            </div>
          </div>
          <div className="header-actions">
            {sessionId && (
              <button
                onClick={handleNewConversation}
                className="chat-header-btn"
                title="Start new conversation"
              >
                New Chat
              </button>
            )}
            <button
              onClick={() => setIsOpen(false)}
              className="chat-header-close"
              title="Close"
            >
              <XIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="chat-tab-bar">
          <button
            className={`chat-tab ${activeTab === 'chat' ? 'active' : ''}`}
            onClick={() => setActiveTab('chat')}
          >
            <MessageCircleIcon className="w-3.5 h-3.5" />
            Chat
          </button>
          <button
            className={`chat-tab ${activeTab === 'context' ? 'active' : ''}`}
            onClick={() => setActiveTab('context')}
          >
            <EyeIcon className="w-3.5 h-3.5" />
            Context
          </button>
        </div>

        {/* Handoff Banner */}
        {handoffAgent && activeTab === 'chat' && (
          <div className="chat-handoff-banner">
            <div className="handoff-text">
              Switched to <strong>{handoffAgent.name}</strong>
            </div>
            <button className="handoff-btn" onClick={handleNewConversation}>
              Start Fresh
            </button>
          </div>
        )}

        {/* Tab Content */}
        {activeTab === 'chat' ? (
          /* ── Chat Tab ────────────────────────────────────────────────── */
          hasAgent ? (
            <>
              <div className="chat-messages">
                {messages.length === 0 && (
                  <div className="chat-empty-state">
                    <BotIcon className="empty-icon" />
                    <p>
                      Hi! I'm <strong>{agent.agentName}</strong>.{' '}
                      {agent.source === 'system'
                        ? 'I can see what you\'re working on, help with data, navigate the app, and connect you to the right specialist when needed.'
                        : 'I can see what you\'re working on and help with questions about this page.'
                      }
                    </p>
                    <p style={{ fontSize: '11px', opacity: 0.7 }}>
                      Route: <code>{chatCtx.route}</code>
                    </p>
                  </div>
                )}

                {messages.map(msg => {
                  if (msg.role === 'tool') {
                    return (
                      <div key={msg.id} className="chat-tool-card">
                        <div className="tool-label">
                          <WrenchIcon className="w-3 h-3" />
                          {msg.toolName}
                        </div>
                        {msg.toolArgs && (
                          <div className="tool-detail">
                            {JSON.stringify(msg.toolArgs, null, 2).slice(0, 200)}
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className={`chat-msg ${msg.role}`}>
                      <div>
                        <div className="chat-msg-bubble">
                          {msg.role !== 'system' ? (
                            <div className="prose prose-sm dark:prose-invert max-w-none prose-p:leading-relaxed prose-pre:p-0">
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {msg.content}
                              </ReactMarkdown>
                            </div>
                          ) : (
                            msg.content
                          )}
                        </div>
                        {msg.role !== 'system' && (
                          <div className="chat-msg-time">
                            {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Typing Indicator */}
                {isThinking && (
                  <div className="chat-typing">
                    <div className="chat-typing-dot" />
                    <div className="chat-typing-dot" />
                    <div className="chat-typing-dot" />
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input Bar */}
              <div className="chat-input-bar">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={handleInput}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask me anything about this page..."
                  disabled={isThinking || connectionStatus !== 'connected'}
                  data-testid="chat-overlay-input"
                  rows={1}
                />
                <button
                  className="send-btn"
                  onClick={handleSend}
                  disabled={!input.trim() || isThinking || connectionStatus !== 'connected'}
                  title="Send message"
                  data-testid="chat-overlay-send"
                >
                  <SendIcon className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="chat-empty-state">
              <SparklesIcon className="empty-icon" />
              <p>
                {chatCtx.isResolving
                  ? 'Connecting to your assistant...'
                  : <>
                      Hi! I'm the <strong>Platform Orchestrator</strong>. I can see what you're working on, help with data, and connect you to the right specialist.
                    </>
                }
              </p>
              {!chatCtx.isResolving && (
                <p style={{ fontSize: '11px', opacity: 0.7 }}>
                  Route: <code>{chatCtx.route}</code>
                </p>
              )}
            </div>
          )
        ) : (
          /* ── Context Tab ─────────────────────────────────────────────── */
          <ContextInspector />
        )}
      </div>
    </>
  );
}
