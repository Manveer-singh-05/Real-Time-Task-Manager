"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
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
exports.reorderTasks = exports.searchAndFilterTasks = exports.getTaskStats = exports.deleteTask = exports.updateTask = exports.getTasks = exports.createTask = void 0;
const Task_1 = __importStar(require("../models/Task"));
const Project_1 = __importDefault(require("../models/Project"));
const server_1 = require("../server");
const Activity_1 = __importDefault(require("../models/Activity"));
const User_1 = require("../models/User");
const hasProjectAccess = (project, userId) => {
    if (project.owner.toString() === userId) {
        return true;
    }
    return project.members.some((memberId) => memberId.toString() === userId);
};
const canManageTasks = (role) => {
    return role === User_1.UserRole.ADMIN || role === User_1.UserRole.MANAGER;
};
const createTask = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const { title, description, projectId, assignedTo, dueDate } = req.body;
        if (!canManageTasks(authUser.role)) {
            res.status(403).json({ message: 'Only admin or manager can create/assign tasks' });
            return;
        }
        const project = yield Project_1.default.findById(projectId);
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }
        if (!hasProjectAccess(project, authUser._id.toString())) {
            res.status(403).json({ message: 'Not authorized for this project' });
            return;
        }
        const task = new Task_1.default({
            title,
            description,
            projectId,
            assignedTo: assignedTo || authUser._id,
            dueDate,
            status: Task_1.TaskStatus.TODO,
        });
        const createdTask = yield task.save();
        const populatedTask = yield Task_1.default.findById(createdTask._id).populate('assignedTo', 'name email role');
        yield Activity_1.default.create({
            userId: authUser._id,
            action: 'Task Created',
            projectId,
            taskId: createdTask._id,
            details: `Created task "${createdTask.title}"`,
        });
        server_1.io.to(`project:${projectId}`).emit('taskCreated', populatedTask);
        server_1.io.to(`project:${projectId}`).emit('activityCreated', {
            action: 'Task Created',
            details: `${authUser.name} created task "${createdTask.title}"`,
            createdAt: new Date(),
        });
        res.status(201).json(populatedTask);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.createTask = createTask;
const getTasks = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const { projectId } = req.params;
        const project = yield Project_1.default.findById(projectId);
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }
        if (!hasProjectAccess(project, authUser._id.toString())) {
            res.status(403).json({ message: 'Not authorized for this project' });
            return;
        }
        const tasks = yield Task_1.default.find({ projectId }).populate('assignedTo', 'name email');
        res.json(tasks);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.getTasks = getTasks;
const updateTask = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const { id } = req.params;
        const { title, description, status, assignedTo, dueDate, priority, order } = req.body;
        const task = yield Task_1.default.findById(id);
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
        const changingManagementFields = Boolean(title || description || dueDate || assignedTo);
        if (changingManagementFields && !canManageTasks(authUser.role)) {
            res.status(403).json({ message: 'Only admin or manager can edit task details or assignment' });
            return;
        }
        if (status && ![User_1.UserRole.ADMIN, User_1.UserRole.MANAGER, User_1.UserRole.MEMBER].includes(authUser.role)) {
            res.status(403).json({ message: 'Only members can update task status' });
            return;
        }
        if (title)
            task.title = title;
        if (description)
            task.description = description;
        if (status)
            task.status = status;
        if (assignedTo)
            task.assignedTo = assignedTo;
        if (dueDate)
            task.dueDate = dueDate;
        if (priority)
            task.priority = priority;
        if (order !== undefined)
            task.order = order;
        const updatedTask = yield task.save();
        const populatedTask = yield Task_1.default.findById(updatedTask._id).populate('assignedTo', 'name email role');
        yield Activity_1.default.create({
            userId: authUser._id,
            action: 'Task Updated',
            projectId: task.projectId,
            taskId: task._id,
            details: `Updated task "${task.title}"`,
        });
        server_1.io.to(`project:${task.projectId.toString()}`).emit('taskUpdated', populatedTask);
        server_1.io.to(`project:${task.projectId.toString()}`).emit('activityCreated', {
            action: 'Task Updated',
            details: `${authUser.name} updated task "${task.title}"`,
            createdAt: new Date(),
        });
        res.json(populatedTask);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.updateTask = updateTask;
const deleteTask = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        if (!canManageTasks(authUser.role)) {
            res.status(403).json({ message: 'Only admin or manager can delete tasks' });
            return;
        }
        const task = yield Task_1.default.findById(req.params.id);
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
        const projectId = task.projectId.toString();
        yield Activity_1.default.create({
            userId: authUser._id,
            action: 'Task Deleted',
            projectId: task.projectId,
            taskId: task._id,
            details: `Deleted task "${task.title}"`,
        });
        yield task.deleteOne();
        server_1.io.to(`project:${projectId}`).emit('taskDeleted', req.params.id);
        server_1.io.to(`project:${projectId}`).emit('activityCreated', {
            action: 'Task Deleted',
            details: `${authUser.name} deleted task "${task.title}"`,
            createdAt: new Date(),
        });
        res.json({ message: 'Task removed' });
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.deleteTask = deleteTask;
const getTaskStats = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const projects = yield Project_1.default.find({
            $or: [{ owner: authUser._id }, { members: authUser._id }],
        }).select('_id');
        const projectIds = projects.map((p) => p._id);
        const [total, completed, inProgress, todo] = yield Promise.all([
            Task_1.default.countDocuments({ projectId: { $in: projectIds } }),
            Task_1.default.countDocuments({ projectId: { $in: projectIds }, status: Task_1.TaskStatus.COMPLETED }),
            Task_1.default.countDocuments({ projectId: { $in: projectIds }, status: Task_1.TaskStatus.IN_PROGRESS }),
            Task_1.default.countDocuments({ projectId: { $in: projectIds }, status: Task_1.TaskStatus.TODO }),
        ]);
        const weeklyCompletedRaw = yield Task_1.default.aggregate([
            {
                $match: {
                    projectId: { $in: projectIds },
                    status: Task_1.TaskStatus.COMPLETED,
                },
            },
            {
                $group: {
                    _id: {
                        year: { $isoWeekYear: '$updatedAt' },
                        week: { $isoWeek: '$updatedAt' },
                    },
                    count: { $sum: 1 },
                },
            },
            { $sort: { '_id.year': 1, '_id.week': 1 } },
            { $limit: 8 },
        ]);
        const completedPerWeek = weeklyCompletedRaw.map((item) => ({
            label: `${item._id.year}-W${item._id.week}`,
            completed: item.count,
        }));
        res.json({
            total,
            completed,
            inProgress,
            pending: total - completed - inProgress,
            statusDistribution: [
                { name: 'Todo', value: todo },
                { name: 'In Progress', value: inProgress },
                { name: 'Completed', value: completed },
            ],
            completedPerWeek,
        });
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.getTaskStats = getTaskStats;
const searchAndFilterTasks = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const { projectId } = req.params;
        const { search, status, priority, assignedTo, dueDate } = req.query;
        const project = yield Project_1.default.findById(projectId);
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }
        if (!hasProjectAccess(project, authUser._id.toString())) {
            res.status(403).json({ message: 'Not authorized for this project' });
            return;
        }
        const query = { projectId };
        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
            ];
        }
        if (status) {
            query.status = status;
        }
        if (priority) {
            query.priority = priority;
        }
        if (assignedTo) {
            query.assignedTo = assignedTo;
        }
        if (dueDate) {
            const targetDate = new Date(dueDate);
            query.dueDate = {
                $gte: new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()),
                $lt: new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate() + 1),
            };
        }
        const tasks = yield Task_1.default.find(query)
            .populate('assignedTo', 'name email')
            .sort({ order: 1, createdAt: -1 });
        res.json(tasks);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.searchAndFilterTasks = searchAndFilterTasks;
const reorderTasks = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const { projectId } = req.params;
        const { tasks } = req.body;
        const project = yield Project_1.default.findById(projectId);
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }
        if (!hasProjectAccess(project, authUser._id.toString())) {
            res.status(403).json({ message: 'Not authorized for this project' });
            return;
        }
        const updatePromises = tasks.map((task, index) => Task_1.default.findByIdAndUpdate(task.id, { order: index }, { new: true }));
        yield Promise.all(updatePromises);
        server_1.io.to(`project:${projectId}`).emit('tasksReordered', tasks);
        res.json({ message: 'Tasks reordered successfully' });
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.reorderTasks = reorderTasks;
