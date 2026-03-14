import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import Task, { TaskStatus, TaskPriority } from '../models/Task';
import Project from '../models/Project';
import { io } from '../server';
import Activity from '../models/Activity';
import { UserRole } from '../models/User';

const hasProjectAccess = (project: any, userId: string): boolean => {
  if (project.owner.toString() === userId) {
    return true;
  }

  return project.members.some((memberId: any) => memberId.toString() === userId);
};

const canManageTasks = (role: UserRole): boolean => {
  return role === UserRole.ADMIN || role === UserRole.MANAGER;
};

export const createTask = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { title, description, projectId, assignedTo, dueDate } = req.body;

    if (!canManageTasks(authUser.role)) {
      res.status(403).json({ message: 'Only admin or manager can create/assign tasks' });
      return;
    }

    const project = await Project.findById(projectId);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    if (!hasProjectAccess(project, authUser._id.toString())) {
      res.status(403).json({ message: 'Not authorized for this project' });
      return;
    }

    const task = new Task({
      title,
      description,
      projectId,
      assignedTo: assignedTo || authUser._id,
      dueDate,
      status: TaskStatus.TODO,
    });

    const createdTask = await task.save();
    const populatedTask = await Task.findById(createdTask._id).populate('assignedTo', 'name email role');

    await Activity.create({
      userId: authUser._id,
      action: 'Task Created',
      projectId,
      taskId: createdTask._id,
      details: `Created task "${createdTask.title}"`,
    });
    
    io.to(`project:${projectId}`).emit('taskCreated', populatedTask);
    io.to(`project:${projectId}`).emit('activityCreated', {
      action: 'Task Created',
      details: `${authUser.name} created task "${createdTask.title}"`,
      createdAt: new Date(),
    });
    
    res.status(201).json(populatedTask);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getTasks = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { projectId } = req.params;
    
    const project = await Project.findById(projectId);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    if (!hasProjectAccess(project, authUser._id.toString())) {
      res.status(403).json({ message: 'Not authorized for this project' });
      return;
    }

    const tasks = await Task.find({ projectId }).populate('assignedTo', 'name email');
    res.json(tasks);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const updateTask = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { id } = req.params;
    const { title, description, status, assignedTo, dueDate, priority, order } = req.body;

    const task = await Task.findById(id);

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

    const changingManagementFields = Boolean(title || description || dueDate || assignedTo);
    if (changingManagementFields && !canManageTasks(authUser.role)) {
      res.status(403).json({ message: 'Only admin or manager can edit task details or assignment' });
      return;
    }

    if (status && ![UserRole.ADMIN, UserRole.MANAGER, UserRole.MEMBER].includes(authUser.role)) {
      res.status(403).json({ message: 'Only members can update task status' });
      return;
    }

    if (title) task.title = title;
    if (description) task.description = description;
    if (status) task.status = status;
    if (assignedTo) task.assignedTo = assignedTo;
    if (dueDate) task.dueDate = dueDate;
    if (priority) task.priority = priority;
    if (order !== undefined) task.order = order;

    const updatedTask = await task.save();
    const populatedTask = await Task.findById(updatedTask._id).populate('assignedTo', 'name email role');

    await Activity.create({
      userId: authUser._id,
      action: 'Task Updated',
      projectId: task.projectId,
      taskId: task._id,
      details: `Updated task "${task.title}"`,
    });

    io.to(`project:${task.projectId.toString()}`).emit('taskUpdated', populatedTask);
    io.to(`project:${task.projectId.toString()}`).emit('activityCreated', {
      action: 'Task Updated',
      details: `${authUser.name} updated task "${task.title}"`,
      createdAt: new Date(),
    });

    res.json(populatedTask);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteTask = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    if (!canManageTasks(authUser.role)) {
      res.status(403).json({ message: 'Only admin or manager can delete tasks' });
      return;
    }

    const task = await Task.findById(req.params.id);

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

    const projectId = task.projectId.toString();

    await Activity.create({
      userId: authUser._id,
      action: 'Task Deleted',
      projectId: task.projectId,
      taskId: task._id,
      details: `Deleted task "${task.title}"`,
    });

    await task.deleteOne();

    io.to(`project:${projectId}`).emit('taskDeleted', req.params.id);
    io.to(`project:${projectId}`).emit('activityCreated', {
      action: 'Task Deleted',
      details: `${authUser.name} deleted task "${task.title}"`,
      createdAt: new Date(),
    });

    res.json({ message: 'Task removed' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getTaskStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const projects = await Project.find({
      $or: [{ owner: authUser._id }, { members: authUser._id }],
    }).select('_id');

    const projectIds = projects.map((p) => p._id);

    const [total, completed, inProgress, todo] = await Promise.all([
      Task.countDocuments({ projectId: { $in: projectIds } }),
      Task.countDocuments({ projectId: { $in: projectIds }, status: TaskStatus.COMPLETED }),
      Task.countDocuments({ projectId: { $in: projectIds }, status: TaskStatus.IN_PROGRESS }),
      Task.countDocuments({ projectId: { $in: projectIds }, status: TaskStatus.TODO }),
    ]);

    const weeklyCompletedRaw = await Task.aggregate([
      {
        $match: {
          projectId: { $in: projectIds },
          status: TaskStatus.COMPLETED,
        },
      },
      {
        $group: {
          _id: {
            year: { $isoWeekYear: '$updatedAt' },
            week: { $isoWeek: '$updatedAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.week': 1 } },
      { $limit: 8 },
    ]);

    const completedPerWeek = weeklyCompletedRaw.map((item: any) => ({
      label: `${item._id.year}-W${item._id.week}`,
      completed: item.count,
    }));

    res.json({
      total,
      completed,
      inProgress,
      pending: total - completed - inProgress,
      statusDistribution: [
        { name: 'Todo', value: todo },
        { name: 'In Progress', value: inProgress },
        { name: 'Completed', value: completed },
      ],
      completedPerWeek,
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const searchAndFilterTasks = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { projectId } = req.params;
    const { search, status, priority, assignedTo, dueDate } = req.query;

    const project = await Project.findById(projectId);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    if (!hasProjectAccess(project, authUser._id.toString())) {
      res.status(403).json({ message: 'Not authorized for this project' });
      return;
    }

    const query: any = { projectId };

    if (search) {
      query.$or = [
        { title: { $regex: search as string, $options: 'i' } },
        { description: { $regex: search as string, $options: 'i' } },
      ];
    }

    if (status) {
      query.status = status;
    }

    if (priority) {
      query.priority = priority;
    }

    if (assignedTo) {
      query.assignedTo = assignedTo;
    }

    if (dueDate) {
      const targetDate = new Date(dueDate as string);
      query.dueDate = {
        $gte: new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()),
        $lt: new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate() + 1),
      };
    }

    const tasks = await Task.find(query)
      .populate('assignedTo', 'name email')
      .sort({ order: 1, createdAt: -1 });

    res.json(tasks);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const reorderTasks = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { projectId } = req.params;
    const { tasks } = req.body;

    const project = await Project.findById(projectId);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    if (!hasProjectAccess(project, authUser._id.toString())) {
      res.status(403).json({ message: 'Not authorized for this project' });
      return;
    }

    const updatePromises = tasks.map((task: any, index: number) =>
      Task.findByIdAndUpdate(task.id, { order: index }, { new: true })
    );

    await Promise.all(updatePromises);

    io.to(`project:${projectId}`).emit('tasksReordered', tasks);

    res.json({ message: 'Tasks reordered successfully' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
