import http from 'http';
import { Server } from 'socket.io';
import app from './app';
import connectDB from './config/db';
import { initSocket } from './sockets/socket';

const PORT = Number(process.env.PORT || 5000);
const MODE = process.env.NODE_ENV || 'development';

connectDB();

const server = http.createServer(app);

export const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

initSocket(io);

server.listen(PORT, () => {
  console.log(`Server running in ${MODE} mode on port ${PORT}`);
});
