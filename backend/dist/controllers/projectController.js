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
exports.getProjectActivities = exports.deleteProject = exports.addProjectMember = exports.getProjectById = exports.getProjects = exports.createProject = void 0;
const Project_1 = __importDefault(require("../models/Project"));
const User_1 = __importDefault(require("../models/User"));
const Activity_1 = __importDefault(require("../models/Activity"));
const hasProjectAccess = (project, userId) => {
    if (project.owner.toString() === userId) {
        return true;
    }
    return project.members.some((memberId) => memberId.toString() === userId);
};
const createProject = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const { name, description } = req.body;
        const project = new Project_1.default({
            name,
            description,
            owner: authUser._id,
            members: [authUser._id],
        });
        const createdProject = yield project.save();
        yield Activity_1.default.create({
            userId: authUser._id,
            action: 'Project Created',
            projectId: createdProject._id,
            details: `Created project "${createdProject.name}"`,
        });
        res.status(201).json(createdProject);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.createProject = createProject;
const getProjects = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const projects = yield Project_1.default.find({
            $or: [{ owner: authUser._id }, { members: authUser._id }],
        }).populate('owner', 'name email role').populate('members', 'name email role');
        res.json(projects);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.getProjects = getProjects;
const getProjectById = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const project = yield Project_1.default.findById(req.params.id)
            .populate('owner', 'name email role')
            .populate('members', 'name email role');
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }
        if (!hasProjectAccess(project, authUser._id.toString())) {
            res.status(403).json({ message: 'Not authorized for this project' });
            return;
        }
        res.json(project);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.getProjectById = getProjectById;
const addProjectMember = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const { email } = req.body;
        const project = yield Project_1.default.findById(req.params.id);
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }
        const member = yield User_1.default.findOne({ email });
        if (!member) {
            res.status(404).json({ message: 'User not found' });
            return;
        }
        const exists = project.members.some((id) => id.toString() === member._id.toString());
        if (exists) {
            res.status(400).json({ message: 'User is already a project member' });
            return;
        }
        project.members.push(member._id);
        yield project.save();
        yield Activity_1.default.create({
            userId: authUser._id,
            action: 'Project Member Added',
            projectId: project._id,
            details: `${member.name} added to ${project.name}`,
        });
        const populated = yield Project_1.default.findById(project._id)
            .populate('owner', 'name email role')
            .populate('members', 'name email role');
        res.json(populated);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.addProjectMember = addProjectMember;
const deleteProject = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const project = yield Project_1.default.findById(req.params.id);
        if (project) {
            yield Activity_1.default.create({
                userId: authUser._id,
                action: 'Project Deleted',
                projectId: project._id,
                details: `Deleted project "${project.name}"`,
            });
            yield project.deleteOne();
            res.json({ message: 'Project removed' });
        }
        else {
            res.status(404).json({ message: 'Project not found' });
        }
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.deleteProject = deleteProject;
const getProjectActivities = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const authUser = req.user;
        if (!authUser) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }
        const project = yield Project_1.default.findById(req.params.id);
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }
        if (!hasProjectAccess(project, authUser._id.toString())) {
            res.status(403).json({ message: 'Not authorized for this project' });
            return;
        }
        const activities = yield Activity_1.default.find({ projectId: project._id })
            .populate('userId', 'name role email')
            .sort({ createdAt: -1 })
            .limit(100);
        res.json(activities);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.getProjectActivities = getProjectActivities;
