import express from 'express';
import {
	addProjectMember,
	createProject,
	deleteProject,
	getProjectActivities,
	getProjectById,
	getProjects,
} from '../controllers/projectController';
import { authorizeRoles, protect } from '../middleware/authMiddleware';
import { UserRole } from '../models/User';

const router = express.Router();

router.route('/').post(protect, authorizeRoles(UserRole.ADMIN), createProject).get(protect, getProjects);
router.route('/:id').get(protect, getProjectById).delete(protect, authorizeRoles(UserRole.ADMIN), deleteProject);
router.route('/:id/members').post(protect, authorizeRoles(UserRole.ADMIN, UserRole.MANAGER), addProjectMember);
router.route('/:id/activities').get(protect, getProjectActivities);

export default router;
