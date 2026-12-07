import type { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer, type Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import type { UserRole } from '@locallink/shared';
import { corsOrigins, env } from '../config/env.js';
import { prisma } from '../config/prisma.js';

interface SocketUser {
  id: string;
  role: UserRole;
  fullName: string;
}

let ioInstance: SocketIOServer | null = null;
const onlineUsers = new Map<string, Set<string>>();

function parseTokenFromSocket(socket: Socket): string | null {
  const authToken = socket.handshake.auth?.token as string | undefined;
  if (authToken) return authToken;

  const rawCookie = socket.handshake.headers.cookie;
  if (rawCookie) {
    const parsed = parseCookies(rawCookie);
    if (parsed.ll_access_token) return parsed.ll_access_token;
  }
  return null;
}

function parseCookies(header: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      result[key] = val;
    }
  }
  return result;
}

export function initSocketIO(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: corsOrigins,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = parseTokenFromSocket(socket);
      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as {
        sub: string;
        role: UserRole;
        type: string;
      };
      if (decoded.type !== 'access') return next(new Error('Invalid token'));

      const user = await prisma.user.findUnique({
        where: { id: decoded.sub },
        select: { id: true, role: true, fullName: true, accountStatus: true, deletedAt: true },
      });

      if (!user || user.deletedAt || user.accountStatus !== 'ACTIVE') {
        return next(new Error('Account unavailable'));
      }

      socket.data.user = {
        id: user.id,
        role: user.role,
        fullName: user.fullName,
      } satisfies SocketUser;
      next();
    } catch {
      next(new Error('Unauthorized socket connection'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user as SocketUser;
    socket.join(`user:${user.id}`);

    if (!onlineUsers.has(user.id)) {
      onlineUsers.set(user.id, new Set());
    }
    onlineUsers.get(user.id)?.add(socket.id);
    io.emit('user:status', { userId: user.id, online: true });

    socket.on('conversation:join', async (conversationId: string) => {
      if (typeof conversationId !== 'string') return;
      const participant = await prisma.conversationParticipant.findUnique({
        where: { conversationId_userId: { conversationId, userId: user.id } },
      });
      if (participant) {
        socket.join(`conv:${conversationId}`);
      }
    });

    socket.on('conversation:leave', (conversationId: string) => {
      if (typeof conversationId === 'string') {
        socket.leave(`conv:${conversationId}`);
      }
    });

    socket.on('disconnect', () => {
      const sockets = onlineUsers.get(user.id);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(user.id);
          io.emit('user:status', { userId: user.id, online: false });
        }
      }
    });
  });

  ioInstance = io;
  return io;
}

export function getIO(): SocketIOServer | null {
  return ioInstance;
}

export function isUserOnline(userId: string): boolean {
  return (onlineUsers.get(userId)?.size ?? 0) > 0;
}
