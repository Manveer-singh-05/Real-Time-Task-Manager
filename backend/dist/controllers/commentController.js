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
exports.deleteComment = exports.getComments = exports.createComment = void 0;
const Comment_1 = __importDefault(require("../models/Comment"));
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
const createComment = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const { taskId, content } = req.body;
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
        const comment = new Comment_1.default({
            content,
            author: authUser._id,
            taskId,
        });
        const createdComment = yield comment.save();
        const populatedComment = yield Comment_1.default.findById(createdComment._id).populate('author', 'name email');
        yield Activity_1.default.create({
            userId: authUser._id,
            action: 'Comment Added',
            projectId: task.projectId,
            taskId,
            details: `Added comment on task "${task.title}"`,
        });
        server_1.io.to(`project:${task.projectId.toString()}`).emit('commentCreated', {
            taskId,
            comment: populatedComment,
        });
        res.status(201).json(populatedComment);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.createComment = createComment;
const getComments = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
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
        const comments = yield Comment_1.default.find({ taskId })
            .populate('author', 'name email')
            .sort({ createdAt: -1 });
        res.json(comments);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.getComments = getComments;
const deleteComment = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const { commentId } = req.params;
        const comment = yield Comment_1.default.findById(commentId);
        if (!comment) {
            res.status(404).json({ message: 'Comment not found' });
            return;
        }
        if (comment.author.toString() !== authUser._id.toString()) {
            res.status(403).json({ message: 'Not authorized to delete this comment' });
            return;
        }
        const task = yield Task_1.default.findById(comment.taskId);
        if (task) {
            server_1.io.to(`project:${task.projectId.toString()}`).emit('commentDeleted', {
                taskId: comment.taskId,
                commentId,
            });
        }
        yield comment.deleteOne();
        res.json({ message: 'Comment removed' });
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.deleteComment = deleteComment;
