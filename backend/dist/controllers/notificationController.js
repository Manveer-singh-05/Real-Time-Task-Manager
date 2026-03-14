"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteNotification = exports.markAllAsRead = exports.markAsRead = exports.getNotifications = void 0;
const Notification_1 = __importDefault(require("../models/Notification"));
const getNotifications = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const notifications = yield Notification_1.default.find({ userId: authUser._id })
            .populate('taskId', 'title')
            .populate('projectId', 'name')
            .sort({ createdAt: -1 });
        res.json(notifications);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.getNotifications = getNotifications;
const markAsRead = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const { notificationId } = req.params;
        const notification = yield Notification_1.default.findByIdAndUpdate(notificationId, { read: true }, { new: true });
        if (!notification) {
            res.status(404).json({ message: 'Notification not found' });
            return;
        }
        res.json(notification);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.markAsRead = markAsRead;
const markAllAsRead = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        yield Notification_1.default.updateMany({ userId: authUser._id, read: false }, { read: true });
        res.json({ message: 'All notifications marked as read' });
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.markAllAsRead = markAllAsRead;
const deleteNotification = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const { notificationId } = req.params;
        const notification = yield Notification_1.default.findById(notificationId);
        if (!notification) {
            res.status(404).json({ message: 'Notification not found' });
            return;
        }
        if (notification.userId.toString() !== authUser._id.toString()) {
            res.status(403).json({ message: 'Not authorized to delete this notification' });
            return;
        }
        yield notification.deleteOne();
        res.json({ message: 'Notification removed' });
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.deleteNotification = deleteNotification;
