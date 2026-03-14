import express from 'express';
import { createTask, deleteTask, getTaskStats, getTasks, updateTask, searchAndFilterTasks, reorderTasks } from '../controllers/taskController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.route('/').post(protect, createTask);
router.route('/stats').get(protect, getTaskStats);
router.route('/project/:projectId').get(protect, getTasks);
router.route('/search/:projectId').get(protect, searchAndFilterTasks);
router.route('/reorder/:projectId').post(protect, reorderTasks);
router.route('/:id').put(protect, updateTask).delete(protect, deleteTask);

export default router;
