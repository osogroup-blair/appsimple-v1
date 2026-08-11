import { useEffect, useRef, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import { io } from 'socket.io-client';
import { RealtimeContext, WS_EVENTS } from './use-realtime';
import type { WsEventName, ConnectionStatus } from './use-realtime';

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const subscribersRef = useRef<Map<string, Set<(data: any) => void>>>(new Map());

  const socketRef = useRef<any>(null);

  useEffect(() => {
    const socket = io({
      autoConnect: false, // Prevent unauthenticated boot loops
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
    });

    socket.on('connect', () => {
       console.log('[WS] Connected securely');
       setStatus('connected');
    });
    
    socket.on('disconnect', () => setStatus('disconnected'));
    socket.on('reconnect_attempt', () => setStatus('reconnecting'));
    socket.on('reconnect', () => setStatus('connected'));
    
    socket.on('connect_error', (err) => {
       console.error('[WS] Handshake Error:', err.message);
       if (err.message.includes('Unauthorized')) {
          socket.disconnect(); // Halt exponential backoff unconditionally without destroying UI session state
       }
    });

    (Object.keys(WS_EVENTS) as WsEventName[]).forEach((eventName) => {
      socket.on(WS_EVENTS[eventName], (data: any) => {
        const handlers = subscribersRef.current.get(eventName);
        if (handlers) handlers.forEach((h) => h(data));
      });
    });

    socketRef.current = socket;
    return () => { socket.disconnect(); };
  }, []);

  // Poll authentication boundary dictating physical network lifecycle dynamically
  useEffect(() => {
     const interval = setInterval(() => {
        const token = localStorage.getItem('admin-token') || localStorage.getItem('auth_token');
        const socket = socketRef.current;
        if (!socket) return;

        if (token && !socket.connected) {
           socket.auth = { token };
           socket.connect();
        } else if (!token && socket.connected) {
           socket.disconnect();
        }
     }, 1000);
     return () => clearInterval(interval);
  }, []);

  const on = useCallback((event: WsEventName, handler: (data: any) => void) => {
    if (!subscribersRef.current.has(event)) {
      subscribersRef.current.set(event, new Set());
    }
    subscribersRef.current.get(event)!.add(handler);
    return () => { subscribersRef.current.get(event)?.delete(handler); };
  }, []);

  const emit = useCallback((event: string, data: any) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, data);
    }
  }, []);

  return (
    <RealtimeContext.Provider value={{ status, on, emit }}>
      {children}
    </RealtimeContext.Provider>
  );
}
