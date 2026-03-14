"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const notificationController_1 = require("../controllers/notificationController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = express_1.default.Router();
router.route('/').get(authMiddleware_1.protect, notificationController_1.getNotifications);
router.route('/mark-all-read').put(authMiddleware_1.protect, notificationController_1.markAllAsRead);
router.route('/:notificationId/read').put(authMiddleware_1.protect, notificationController_1.markAsRead);
router.route('/:notificationId').delete(authMiddleware_1.protect, notificationController_1.deleteNotification);
exports.default = router;
