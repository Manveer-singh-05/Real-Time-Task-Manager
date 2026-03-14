import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import Attachment from '../models/Attachment';
import Task from '../models/Task';
import Project from '../models/Project';
import { io } from '../server';
import Activity from '../models/Activity';

const hasProjectAccess = (project: any, userId: string): boolean => {
  if (project.owner.toString() === userId) {
    return true;
  }

  return project.members.some((memberId: any) => memberId.toString() === userId);
};

export const uploadAttachment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { taskId } = req.params;
    const { fileName, fileUrl, fileSize, fileType } = req.body;

    const task = await Task.findById(taskId);
    if (!task) {
      res.status(404).json({ message: 'Task not found' });
      return;
    }

    const project = await Project.findById(task.projectId);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    if (!hasProjectAccess(project, authUser._id.toString())) {
      res.status(403).json({ message: 'Not authorized for this project' });
      return;
    }

    const attachment = new Attachment({
      fileName,
      fileUrl,
      fileSize,
      fileType,
      uploadedBy: authUser._id,
      taskId,
    });

    const createdAttachment = await attachment.save();
    const populatedAttachment = await Attachment.findById(createdAttachment._id).populate('uploadedBy', 'name email');

    await Activity.create({
      userId: authUser._id,
      action: 'File Attached',
      projectId: task.projectId,
      taskId: task._id,
      details: `Attached file "${fileName}" to task "${task.title}"`,
    });

    io.to(`project:${task.projectId.toString()}`).emit('attachmentCreated', {
      taskId,
      attachment: populatedAttachment,
    });

    res.status(201).json(populatedAttachment);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getAttachments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { taskId } = req.params;

    const task = await Task.findById(taskId);
    if (!task) {
      res.status(404).json({ message: 'Task not found' });
      return;
    }

    const project = await Project.findById(task.projectId);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    if (!hasProjectAccess(project, authUser._id.toString())) {
      res.status(403).json({ message: 'Not authorized for this project' });
      return;
    }

    const attachments = await Attachment.find({ taskId })
      .populate('uploadedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(attachments);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteAttachment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { attachmentId } = req.params;

    const attachment = await Attachment.findById(attachmentId);
    if (!attachment) {
      res.status(404).json({ message: 'Attachment not found' });
      return;
    }

    if (attachment.uploadedBy.toString() !== authUser._id.toString()) {
      res.status(403).json({ message: 'Not authorized to delete this attachment' });
      return;
    }

    const task = await Task.findById(attachment.taskId);
    if (task) {
      io.to(`project:${task.projectId.toString()}`).emit('attachmentDeleted', {
        taskId: attachment.taskId,
        attachmentId,
      });
    }

    await attachment.deleteOne();

    res.json({ message: 'Attachment removed' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
