import { createContext, useContext, useEffect, useState, useRef, useCallback, useMemo } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PlatformObject {
  id: string;
  type: string;
  [key: string]: any;
}

export interface ResolvedAgent {
  agentId: string;
  agentName: string;
  provider: string;
  model: string;
  source: 'page' | 'route' | 'system';
}

/** An action that a page declares the AI agent can dispatch. */
export interface PageAction {
  id: string;
  label: string;
  description: string;
}

/** Agent metadata set per-page by admins in the AI tab. */
export interface PageAgentMeta {
  systemInstructions?: string;
  contextHints?: Record<string, string>;
  allowedActions?: string[];
  agentOverrideId?: string | null;
  allowedDelegationAgents?: string[];
  actionBindings?: Record<string, {
    enabled: boolean;
    targetSelector?: string;
    targetDataPath?: string;
    description?: string;
  }>;
  runtimeActions?: Record<string, {
    enabled: boolean;
    defaultModel?: string;
    prefillData?: Record<string, any>;
  }>;
}

export interface ChatContextValue {
  route: string;
  agent: ResolvedAgent | null;
  isResolving: boolean;
  isPanelOpen: boolean;
  setIsPanelOpen: (open: boolean) => void;
  getPlatformObjects: () => PlatformObject[];
  getUiState: () => Record<string, any>;
  getPageId: () => string | null;
  getPageActions: () => PageAction[];
  getPageAgentMeta: () => PageAgentMeta | null;
  dispatchPageAction: (actionId: string, payload: any) => void;
  refreshAgent: () => void;
}

const ChatContext = createContext<ChatContextValue | null>(null);

// ─── Global Refs (module-level, no React state involved) ──────────────────────
// These are written to by useRegisterChatContext and read by ChatOverlay at send-time.
// Using module-level refs completely avoids any React render cycle.

let _globalRegistrationId = 0;
const _platformObjectsRef: { current: PlatformObject[] } = { current: [] };
const _uiStateRef: { current: Record<string, any> } = { current: {} };
const _pageIdRef: { current: string | null } = { current: null };
const _pageActionsRef: { current: PageAction[] } = { current: [] };
const _pageAgentMetaRef: { current: PageAgentMeta | null } = { current: null };
const _actionHandlerRef: { current: ((actionId: string, payload: any) => void) | null } = { current: null };

// ─── Provider ─────────────────────────────────────────────────────────────────

export function ChatContextProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [agent, setAgent] = useState<ResolvedAgent | null>(null);
  const [isResolving, setIsResolving] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  const currentRoute = location.pathname;
  const prevRouteRef = useRef(currentRoute);

  // Synchronous route-change clearing during render. 
  // This executes before child components render, ensuring they can safely write
  // their new context without it being overwritten by an asynchronous useEffect cleanup.
  if (prevRouteRef.current !== currentRoute) {
    _platformObjectsRef.current = [];
    _uiStateRef.current = {};
    _pageIdRef.current = null;
    _pageActionsRef.current = [];
    _pageAgentMetaRef.current = null;
    _actionHandlerRef.current = null;
    prevRouteRef.current = currentRoute;
  }

  const resolveAgent = useCallback(async (route: string, currentPageId?: string | null) => {
    setIsResolving(true);
    try {
      const params = new URLSearchParams({ route });
      if (currentPageId) params.set('pageId', currentPageId);

      const res = await fetch(`/api/chat/resolve-agent?${params}`);
      const data = await res.json();
      setAgent(data);
    } catch (err) {
      console.error('[ChatContext] Failed to resolve agent:', err);
      setAgent(null);
    } finally {
      setIsResolving(false);
    }
  }, []);

  // Resolve on route change
  useEffect(() => {
    resolveAgent(currentRoute, _pageIdRef.current);
  }, [currentRoute, resolveAgent]);

  const getPlatformObjects = useCallback(() => _platformObjectsRef.current, []);
  const getUiState = useCallback(() => _uiStateRef.current, []);
  const getPageId = useCallback(() => _pageIdRef.current, []);
  const getPageActions = useCallback(() => _pageActionsRef.current, []);
  const getPageAgentMeta = useCallback(() => _pageAgentMetaRef.current, []);
  const refreshAgent = useCallback(() => resolveAgent(currentRoute, _pageIdRef.current), [currentRoute, resolveAgent]);

  const dispatchPageAction = useCallback((actionId: string, payload: any) => {
    const handler = _actionHandlerRef.current;
    if (handler) {
      handler(actionId, payload);
    } else {
      console.warn('[ChatContext] No action handler registered for this page');
    }
  }, []);

  const value = useMemo<ChatContextValue>(() => ({
    route: currentRoute,
    agent,
    isResolving,
    isPanelOpen,
    setIsPanelOpen,
    getPlatformObjects,
    getUiState,
    getPageId,
    getPageActions,
    getPageAgentMeta,
    dispatchPageAction,
    refreshAgent
  }), [currentRoute, agent, isResolving, isPanelOpen, getPlatformObjects, getUiState, getPageId, getPageActions, getPageAgentMeta, dispatchPageAction, refreshAgent]);

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useChatContext(): ChatContextValue {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChatContext must be used within ChatContextProvider');
  return ctx;
}

/**
 * Register page-level context data AND dispatchable actions for the chatbot.
 * 
 * Uses module-level refs — ZERO React state, ZERO re-renders.
 * Data is written during render and read by the overlay at send-time.
 */
export function useRegisterChatContext(data: {
  platformObjects?: PlatformObject[];
  uiState?: Record<string, any>;
  pageId?: string;
  actions?: PageAction[];
  agentMeta?: PageAgentMeta;
  onAction?: (actionId: string, payload: any) => void;
}) {
  const ctx = useContext(ChatContext);
  const mountIdRef = useRef<number>(0);
  const lastResolvedPageIdRef = useRef<string | null>(null);
  const lastOverrideIdRef = useRef<string | null | undefined>(undefined);

  if (mountIdRef.current === 0) {
    mountIdRef.current = ++_globalRegistrationId;
  }

  // Write to module-level refs directly (no useEffect, no re-render)
  // This always updates strictly to the latest data from the component's render.
  if (data.platformObjects) _platformObjectsRef.current = data.platformObjects;
  if (data.uiState) _uiStateRef.current = data.uiState;
  if (data.pageId) _pageIdRef.current = data.pageId;
  if (data.actions) _pageActionsRef.current = data.actions;
  if (data.agentMeta) _pageAgentMetaRef.current = data.agentMeta;
  if (data.onAction) _actionHandlerRef.current = data.onAction;

  // Reactively re-resolve the agent backend when async identities load (e.g. from a CMS fetch)
  useEffect(() => {
    if (!ctx) return;
    const overrideId = data.agentMeta?.agentOverrideId;
    
    // Check if the identity changed after the initial global blank route-resolve
    const pageIdChanged = data.pageId && data.pageId !== lastResolvedPageIdRef.current;
    const overrideIdChanged = overrideId !== undefined && overrideId !== lastOverrideIdRef.current;
    
    if (pageIdChanged || overrideIdChanged) {
      lastResolvedPageIdRef.current = data.pageId || null;
      lastOverrideIdRef.current = overrideId;
      ctx.refreshAgent();
    }
  }, [data.pageId, data.agentMeta?.agentOverrideId, ctx]);

  // Cleanup on unmount only if no other newer component has registered context since!
  useEffect(() => {
    return () => {
      if (mountIdRef.current === _globalRegistrationId) {
        _platformObjectsRef.current = [];
        _uiStateRef.current = {};
        _pageIdRef.current = null;
        _pageActionsRef.current = [];
        _pageAgentMetaRef.current = null;
        _actionHandlerRef.current = null;
      }
    };
  }, []);
}
