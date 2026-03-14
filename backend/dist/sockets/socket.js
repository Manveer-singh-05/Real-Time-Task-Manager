"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initSocket = void 0;
const projectPresence = new Map();
const userSockets = new Map();
const initSocket = (io) => {
    io.on('connection', (socket) => {
        console.log(`A user connected: ${socket.id}`);
        socket.on('joinProject', (payload) => {
            const projectId = typeof payload === 'string' ? payload : payload.projectId;
            socket.join(`project:${projectId}`);
            if (typeof payload !== 'string' && payload.userId && payload.userName) {
                if (!projectPresence.has(projectId)) {
                    projectPresence.set(projectId, new Map());
                }
                projectPresence.get(projectId).set(socket.id, {
                    userId: payload.userId,
                    userName: payload.userName,
                });
                io.to(`project:${projectId}`).emit('projectPresence', Array.from(projectPresence.get(projectId).values()));
            }
        });
        socket.on('leaveProject', (projectId) => {
            socket.leave(`project:${projectId}`);
            if (projectPresence.has(projectId)) {
                projectPresence.get(projectId).delete(socket.id);
                io.to(`project:${projectId}`).emit('projectPresence', Array.from(projectPresence.get(projectId).values()));
            }
        });
        socket.on('userJoin', (userId) => {
            if (!userSockets.has(userId)) {
                userSockets.set(userId, []);
            }
            userSockets.get(userId).push(socket.id);
            socket.join(`user:${userId}`);
        });
        socket.on('sendNotification', (data) => {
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
exports.initSocket = initSocket;
