import { createContext, useContext, useEffect, useRef } from 'react';
import { toast } from 'sonner';

// ─── WebSocket Event Constants (mirrored from server) ─────────────────────────
export const WS_EVENTS = {
  USER_CREATED: 'USER_CREATED',
  USER_UPDATED: 'USER_UPDATED',
  USER_DELETED: 'USER_DELETED',
  LOG_CREATED: 'LOG_CREATED',
  DATA_CHANGED: 'DATA_CHANGED',
  RULES_UPDATED: 'RULES_UPDATED',
  CONNECTED: 'CONNECTED',
  CHAT_RESPONSE: 'CHAT_RESPONSE',
  CHAT_ERROR: 'CHAT_ERROR',
  AI_DRAFT_READY: 'AI_DRAFT_READY',
  CHAT_UI_ACTION: 'CHAT_UI_ACTION',
  CHAT_TELEMETRY: 'CHAT_TELEMETRY',
  BLUEPRINT_PUBLISHED: 'BLUEPRINT_PUBLISHED',
  PUBLISH_PROGRESS: 'PUBLISH_PROGRESS',
  // Phase push observability events
  PHASE_UNIT_START: 'PHASE_UNIT_START',
  PHASE_UNIT_COMPLETE: 'PHASE_UNIT_COMPLETE',
  PHASE_UNIT_FAILED: 'PHASE_UNIT_FAILED',
  PHASE_LLM_CALL: 'PHASE_LLM_CALL',
} as const;

export type WsEventName = keyof typeof WS_EVENTS;
export type ConnectionStatus = 'connected' | 'disconnected' | 'reconnecting';

type EventHandlers = {
  [K in WsEventName]?: (data: any) => void;
};

// ─── Realtime Context ─────────────────────────────────────────────────────────
export interface RealtimeContextValue {
  status: ConnectionStatus;
  on: (event: WsEventName, handler: (data: any) => void) => () => void;
  emit: (event: string, data: any) => void;
}

export const RealtimeContext = createContext<RealtimeContextValue | null>(null);

// ─── useConnectionStatus — just reads the WS connection state ─────────────────
export function useConnectionStatus(): ConnectionStatus {
  const ctx = useContext(RealtimeContext);
  return ctx?.status ?? 'disconnected';
}

// ─── useRealtime — subscribe to events from the shared single socket ──────────
/**
 * Usage:
 *   useRealtime({
 *     USER_UPDATED: (data) => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
 *   });
 */
export function useRealtime(handlers: EventHandlers = {}) {
  const ctx = useContext(RealtimeContext);
  const handlersRef = useRef(handlers);

  // Keep ref fresh without re-running subscriptions
  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    if (!ctx) return;
    const { on } = ctx;

    const unsubscribers: Array<() => void> = (Object.keys(handlers) as WsEventName[]).map(
      (eventName) =>
        on(eventName, (data: any) => {
          handlersRef.current[eventName]?.(data);
        })
    );

    return () => {
      unsubscribers.forEach((u) => u());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx]);

  return { status: ctx?.status ?? 'disconnected' };
}


// ─── useRealtimeToasts — global toast notifications for all WS events ─────────
export function useRealtimeToasts(currentUserId?: string) {
  useRealtime({
    USER_CREATED: (data) => {
      if (data?.initiatorId && data.initiatorId === currentUserId) return;
      toast.info(`New user signed up${data?.email ? `: ${data.email}` : ''}`);
    },
    USER_UPDATED: (data) => {
      if (data?.initiatorId && data.initiatorId === currentUserId) return;
      toast.info(`User updated${data?.email ? `: ${data.email}` : ''}`);
    },
    USER_DELETED: (data) => {
      if (data?.initiatorId && data.initiatorId === currentUserId) return;
      toast.warning(`User deleted${data?.email ? `: ${data.email}` : ''}`);
    },
    LOG_CREATED: (data) => {
      if (data?.severity === 'ERROR' || data?.severity === 'FATAL') {
        toast.error(`[${data?.severity}] ${data?.message || 'New system log'}`);
      }
    },
    DATA_CHANGED: (data) => {
      if (data?.initiatorId && data.initiatorId === currentUserId) return;
      toast.info(`Data updated${data?.model ? `: ${data.model}` : ''}`);
    },
  });
}
