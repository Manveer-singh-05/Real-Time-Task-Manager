import express from 'express';
import { getNotifications, markAsRead, markAllAsRead, deleteNotification } from '../controllers/notificationController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.route('/').get(protect, getNotifications);
router.route('/mark-all-read').put(protect, markAllAsRead);
router.route('/:notificationId/read').put(protect, markAsRead);
router.route('/:notificationId').delete(protect, deleteNotification);

export default router;
