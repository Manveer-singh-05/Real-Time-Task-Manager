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
exports.deleteAttachment = exports.getAttachments = exports.uploadAttachment = void 0;
const Attachment_1 = __importDefault(require("../models/Attachment"));
const Task_1 = __importDefault(require("../models/Task"));
const Project_1 = __importDefault(require("../models/Project"));
const server_1 = require("../server");
const Activity_1 = __importDefault(require("../models/Activity"));
const hasProjectAccess = (project, userId) => {
    if (project.owner.toString() === userId) {
        return true;
    }
    return project.members.some((memberId) => memberId.toString() === userId);
};
const uploadAttachment = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const { taskId } = req.params;
        const { fileName, fileUrl, fileSize, fileType } = req.body;
        const task = yield Task_1.default.findById(taskId);
        if (!task) {
            res.status(404).json({ message: 'Task not found' });
            return;
        }
        const project = yield Project_1.default.findById(task.projectId);
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }
        if (!hasProjectAccess(project, authUser._id.toString())) {
            res.status(403).json({ message: 'Not authorized for this project' });
            return;
        }
        const attachment = new Attachment_1.default({
            fileName,
            fileUrl,
            fileSize,
            fileType,
            uploadedBy: authUser._id,
            taskId,
        });
        const createdAttachment = yield attachment.save();
        const populatedAttachment = yield Attachment_1.default.findById(createdAttachment._id).populate('uploadedBy', 'name email');
        yield Activity_1.default.create({
            userId: authUser._id,
            action: 'File Attached',
            projectId: task.projectId,
            taskId: task._id,
            details: `Attached file "${fileName}" to task "${task.title}"`,
        });
        server_1.io.to(`project:${task.projectId.toString()}`).emit('attachmentCreated', {
            taskId,
            attachment: populatedAttachment,
        });
        res.status(201).json(populatedAttachment);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.uploadAttachment = uploadAttachment;
const getAttachments = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const { taskId } = req.params;
        const task = yield Task_1.default.findById(taskId);
        if (!task) {
            res.status(404).json({ message: 'Task not found' });
            return;
        }
        const project = yield Project_1.default.findById(task.projectId);
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }
        if (!hasProjectAccess(project, authUser._id.toString())) {
            res.status(403).json({ message: 'Not authorized for this project' });
            return;
        }
        const attachments = yield Attachment_1.default.find({ taskId })
            .populate('uploadedBy', 'name email')
            .sort({ createdAt: -1 });
        res.json(attachments);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.getAttachments = getAttachments;
const deleteAttachment = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const { attachmentId } = req.params;
        const attachment = yield Attachment_1.default.findById(attachmentId);
        if (!attachment) {
            res.status(404).json({ message: 'Attachment not found' });
            return;
        }
        if (attachment.uploadedBy.toString() !== authUser._id.toString()) {
            res.status(403).json({ message: 'Not authorized to delete this attachment' });
            return;
        }
        const task = yield Task_1.default.findById(attachment.taskId);
        if (task) {
            server_1.io.to(`project:${task.projectId.toString()}`).emit('attachmentDeleted', {
                taskId: attachment.taskId,
                attachmentId,
            });
        }
        yield attachment.deleteOne();
        res.json({ message: 'Attachment removed' });
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.deleteAttachment = deleteAttachment;
