import { Server as SocketIOServer, Socket } from 'socket.io';
import http from 'http';
import jwt from 'jsonwebtoken';
import { handleChatConnection } from '../services/chatbot.service';

// JWT_SECRET is fetched dynamically to avoid ES6 import hoisting race-conditions

// ─── Event Name Constants ────────────────────────────────────────────────────
// Import these on both server (controllers) and client (React hooks) to stay in sync
export const WS_EVENTS = {
  // User events
  USER_CREATED: 'USER_CREATED',
  USER_UPDATED: 'USER_UPDATED',
  USER_DELETED: 'USER_DELETED',

  // Log events
  LOG_CREATED: 'LOG_CREATED',

  // Generic data changed event (for Data Explorer)
  DATA_CHANGED: 'DATA_CHANGED',

  // Rules changed event
  RULES_UPDATED: 'RULES_UPDATED',

  // Blueprint changed event
  BLUEPRINT_PUBLISHED: 'BLUEPRINT_PUBLISHED',

  // Ticket system events
  TICKET_CREATED: 'TICKET_CREATED',
  TICKET_UPDATED: 'TICKET_UPDATED',
  TICKET_FIX_COMPLETED: 'TICKET_FIX_COMPLETED',

  // Connection lifecycle
  CONNECTED: 'CONNECTED',
} as const;

// ─── Singleton IO Instance ────────────────────────────────────────────────────
let io: SocketIOServer;

export function getIO(): SocketIOServer {
  if (!io) throw new Error('Socket.io not initialized. Call initializeWebSockets() first.');
  return io;
}

// ─── Initialization ───────────────────────────────────────────────────────────
export function initializeWebSockets(server: http.Server): SocketIOServer {
  const allowedOrigins = process.env.ALLOWED_ORIGINS 
    ? process.env.ALLOWED_ORIGINS.split(',') 
    : ['http://localhost:3500', 'http://localhost:1500', 'http://localhost:2500'];

  io = new SocketIOServer(server, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // ─── Authentication Middleware ──────────────────────────────────────────────
  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace('Bearer ', '');

    if (!token) {
      return next(new Error('Unauthorized: No token provided'));
    }

    try {
      // Dynamically access process.env preventing ES6 hoisting bugs with dotenv configurations
      const secret = process.env.JWT_SECRET || 'appsimple-dev-secret';
      const payload = jwt.verify(token, secret as string) as any;
      (socket as any).user = payload;
      next();
    } catch (e: any) {
      console.error('[WS Auth Error]', e.message);
      return next(new Error('Unauthorized: Invalid token'));
    }
  });

  // ─── Connection Handler ───────────────────────────────────────────────────
  io.on('connection', (socket: Socket) => {
    const user = (socket as any).user;
    if (!user || !user.id) {
       socket.disconnect();
       return;
    }
    const room = `user:${user.id}`;

    // Join their personal room plus a global broadcast room
    socket.join(room);
    socket.join('broadcast');

    // Admin users also join admin room
    if (user.permissions?.includes('read:admin')) {
      socket.join('admin');
    }
    console.log(`[WS] User ${user.id} connected. Rooms: ${room}, broadcast`);

    socket.emit(WS_EVENTS.CONNECTED, { status: 'connected', socketId: socket.id });

    socket.on('error', (err) => {
      console.error(`[WS Error] Socket ${socket.id} encountered an error:`, err);
    });

    // Initialize Chatbot handler for this socket connection
    handleChatConnection(socket);

    socket.on('disconnect', () => {
      console.log(`[WS] Client disconnected: ${socket.id}`);
    });
  });

  console.log('[WS] Socket.io initialized successfully');
  return io;
}
