"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.io = void 0;
const http_1 = __importDefault(require("http"));
const socket_io_1 = require("socket.io");
const app_1 = __importDefault(require("./app"));
const db_1 = __importDefault(require("./config/db"));
const socket_1 = require("./sockets/socket");
const BASE_PORT = Number(process.env.PORT || 5000);
const MODE = process.env.NODE_ENV || 'development';
let currentPort = BASE_PORT;
(0, db_1.default)();
const server = http_1.default.createServer(app_1.default);
exports.io = new socket_io_1.Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
    },
});
(0, socket_1.initSocket)(exports.io);
const startServer = (port) => {
    currentPort = port;
    server.listen(port, () => {
        console.log(`Server running in ${MODE} mode on port ${port}`);
    });
};
server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
        const nextPort = currentPort + 1;
        console.warn(`Port ${nextPort - 1} is in use. Retrying on port ${nextPort}...`);
        setTimeout(() => startServer(nextPort), 200);
        return;
    }
    console.error(error);
    process.exit(1);
});
startServer(BASE_PORT);
