"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const projectController_1 = require("../controllers/projectController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const User_1 = require("../models/User");
const router = express_1.default.Router();
router.route('/').post(authMiddleware_1.protect, (0, authMiddleware_1.authorizeRoles)(User_1.UserRole.ADMIN), projectController_1.createProject).get(authMiddleware_1.protect, projectController_1.getProjects);
router.route('/:id').get(authMiddleware_1.protect, projectController_1.getProjectById).delete(authMiddleware_1.protect, (0, authMiddleware_1.authorizeRoles)(User_1.UserRole.ADMIN), projectController_1.deleteProject);
router.route('/:id/members').post(authMiddleware_1.protect, (0, authMiddleware_1.authorizeRoles)(User_1.UserRole.ADMIN, User_1.UserRole.MANAGER), projectController_1.addProjectMember);
router.route('/:id/activities').get(authMiddleware_1.protect, projectController_1.getProjectActivities);
exports.default = router;
