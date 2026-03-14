import express from 'express';
import { getUserProfile, updateUserProfile, getUserById } from '../controllers/userController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.route('/profile').get(protect, getUserProfile).put(protect, updateUserProfile);
router.route('/:userId').get(protect, getUserById);

export default router;
