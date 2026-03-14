import express from 'express';
import { createComment, getComments, deleteComment } from '../controllers/commentController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.route('/:taskId').post(protect, createComment).get(protect, getComments);
router.route('/:commentId').delete(protect, deleteComment);

export default router;
