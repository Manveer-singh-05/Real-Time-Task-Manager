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
const PORT = Number(process.env.PORT || 5000);
const MODE = process.env.NODE_ENV || 'development';
(0, db_1.default)();
const server = http_1.default.createServer(app_1.default);
exports.io = new socket_io_1.Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
    },
});
(0, socket_1.initSocket)(exports.io);
server.listen(PORT, () => {
    console.log(`Server running in ${MODE} mode on port ${PORT}`);
});
