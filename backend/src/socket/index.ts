import jwt from 'jsonwebtoken';
import type { Server, Socket } from 'socket.io';

interface AuthSocket extends Socket {
  user?: jwt.JwtPayload & { id: string; role: string };
}

export function setupSocket(io: Server): void {
  io.use((socket: AuthSocket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) {
      next(new Error('Auth required'));
      return;
    }
    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret') as AuthSocket['user'];
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: AuthSocket) => {
    socket.on('ride:join', (rideId: string) => {
      socket.join(`ride:${rideId}`);
    });

    socket.on('driver:location', ({ rideId, lat, lng }: { rideId: string; lat: number; lng: number }) => {
      io.to(`ride:${rideId}`).emit('driver:location', { lat, lng, rideId });
    });
  });
}
