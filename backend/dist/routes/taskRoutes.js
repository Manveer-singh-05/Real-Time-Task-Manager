"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const taskController_1 = require("../controllers/taskController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = express_1.default.Router();
router.route('/').post(authMiddleware_1.protect, taskController_1.createTask);
router.route('/stats').get(authMiddleware_1.protect, taskController_1.getTaskStats);
router.route('/project/:projectId').get(authMiddleware_1.protect, taskController_1.getTasks);
router.route('/search/:projectId').get(authMiddleware_1.protect, taskController_1.searchAndFilterTasks);
router.route('/reorder/:projectId').post(authMiddleware_1.protect, taskController_1.reorderTasks);
router.route('/:id').put(authMiddleware_1.protect, taskController_1.updateTask).delete(authMiddleware_1.protect, taskController_1.deleteTask);
exports.default = router;
