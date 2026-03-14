import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import Comment from '../models/Comment';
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

export const createComment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { taskId, content } = req.body;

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

    const comment = new Comment({
      content,
      author: authUser._id,
      taskId,
    });

    const createdComment = await comment.save();
    const populatedComment = await Comment.findById(createdComment._id).populate('author', 'name email');

    await Activity.create({
      userId: authUser._id,
      action: 'Comment Added',
      projectId: task.projectId,
      taskId,
      details: `Added comment on task "${task.title}"`,
    });

    io.to(`project:${task.projectId.toString()}`).emit('commentCreated', {
      taskId,
      comment: populatedComment,
    });

    res.status(201).json(populatedComment);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getComments = async (req: AuthRequest, res: Response): Promise<void> => {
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

    const comments = await Comment.find({ taskId })
      .populate('author', 'name email')
      .sort({ createdAt: -1 });

    res.json(comments);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteComment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { commentId } = req.params;

    const comment = await Comment.findById(commentId);
    if (!comment) {
      res.status(404).json({ message: 'Comment not found' });
      return;
    }

    if (comment.author.toString() !== authUser._id.toString()) {
      res.status(403).json({ message: 'Not authorized to delete this comment' });
      return;
    }

    const task = await Task.findById(comment.taskId);
    if (task) {
      io.to(`project:${task.projectId.toString()}`).emit('commentDeleted', {
        taskId: comment.taskId,
        commentId,
      });
    }

    await comment.deleteOne();

    res.json({ message: 'Comment removed' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
