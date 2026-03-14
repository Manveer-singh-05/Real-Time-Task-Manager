import express from 'express';
import { uploadAttachment, getAttachments, deleteAttachment } from '../controllers/attachmentController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.route('/:taskId').post(protect, uploadAttachment).get(protect, getAttachments);
router.route('/:attachmentId').delete(protect, deleteAttachment);

export default router;
