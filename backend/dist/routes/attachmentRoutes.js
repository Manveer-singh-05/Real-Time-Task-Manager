"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const attachmentController_1 = require("../controllers/attachmentController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = express_1.default.Router();
router.route('/:taskId').post(authMiddleware_1.protect, attachmentController_1.uploadAttachment).get(authMiddleware_1.protect, attachmentController_1.getAttachments);
router.route('/:attachmentId').delete(authMiddleware_1.protect, attachmentController_1.deleteAttachment);
exports.default = router;
