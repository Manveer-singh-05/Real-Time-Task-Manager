import type { Server, Socket } from 'socket.io';

type PresenceUser = {
  userId: string;
  userName: string;
};

const projectPresence = new Map<string, Map<string, PresenceUser>>();
const userSockets = new Map<string, string[]>();

export const initSocket = (io: Server): void => {
  io.on('connection', (socket: Socket) => {
    console.log(`A user connected: ${socket.id}`);

    socket.on('joinProject', (payload: string | { projectId: string; userId?: string; userName?: string }) => {
      const projectId = typeof payload === 'string' ? payload : payload.projectId;
      socket.join(`project:${projectId}`);

      if (typeof payload !== 'string' && payload.userId && payload.userName) {
        if (!projectPresence.has(projectId)) {
          projectPresence.set(projectId, new Map<string, PresenceUser>());
        }

        projectPresence.get(projectId)!.set(socket.id, {
          userId: payload.userId,
          userName: payload.userName,
        });

        io.to(`project:${projectId}`).emit('projectPresence', Array.from(projectPresence.get(projectId)!.values()));
      }
    });

    socket.on('leaveProject', (projectId: string) => {
      socket.leave(`project:${projectId}`);

      if (projectPresence.has(projectId)) {
        projectPresence.get(projectId)!.delete(socket.id);
        io.to(`project:${projectId}`).emit('projectPresence', Array.from(projectPresence.get(projectId)!.values()));
      }
    });

    socket.on('userJoin', (userId: string) => {
      if (!userSockets.has(userId)) {
        userSockets.set(userId, []);
      }
      userSockets.get(userId)!.push(socket.id);
      socket.join(`user:${userId}`);
    });

    socket.on('sendNotification', (data: { userId: string; notification: any }) => {
      io.to(`user:${data.userId}`).emit('notificationReceived', data.notification);
    });

    socket.on('disconnect', () => {
      for (const [projectId, members] of projectPresence.entries()) {
        if (members.delete(socket.id)) {
          io.to(`project:${projectId}`).emit('projectPresence', Array.from(members.values()));
        }
      }

      for (const [userId, sockets] of userSockets.entries()) {
        const index = sockets.indexOf(socket.id);
        if (index > -1) {
          sockets.splice(index, 1);
          if (sockets.length === 0) {
            userSockets.delete(userId);
          }
        }
      }

      console.log(`User disconnected: ${socket.id}`);
    });
  });
};
