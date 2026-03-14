import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import Project from '../models/Project';
import User from '../models/User';
import Activity from '../models/Activity';

const hasProjectAccess = (project: any, userId: string): boolean => {
  if (project.owner.toString() === userId) {
    return true;
  }

  return project.members.some((memberId: any) => memberId.toString() === userId);
};

export const createProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { name, description } = req.body;

    const project = new Project({
      name,
      description,
      owner: authUser._id,
      members: [authUser._id],
    });

    const createdProject = await project.save();

    await Activity.create({
      userId: authUser._id,
      action: 'Project Created',
      projectId: createdProject._id,
      details: `Created project "${createdProject.name}"`,
    });

    res.status(201).json(createdProject);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getProjects = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const projects = await Project.find({
      $or: [{ owner: authUser._id }, { members: authUser._id }],
    }).populate('owner', 'name email role').populate('members', 'name email role');
    res.json(projects);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getProjectById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const project = await Project.findById(req.params.id)
      .populate('owner', 'name email role')
      .populate('members', 'name email role');

    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    if (!hasProjectAccess(project, authUser._id.toString())) {
      res.status(403).json({ message: 'Not authorized for this project' });
      return;
    }

    res.json(project);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const addProjectMember = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { email } = req.body;
    const project = await Project.findById(req.params.id);

    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    const member = await User.findOne({ email });
    if (!member) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const exists = project.members.some((id) => id.toString() === member._id.toString());
    if (exists) {
      res.status(400).json({ message: 'User is already a project member' });
      return;
    }

    project.members.push(member._id as any);
    await project.save();

    await Activity.create({
      userId: authUser._id,
      action: 'Project Member Added',
      projectId: project._id,
      details: `${member.name} added to ${project.name}`,
    });

    const populated = await Project.findById(project._id)
      .populate('owner', 'name email role')
      .populate('members', 'name email role');

    res.json(populated);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const project = await Project.findById(req.params.id);

    if (project) {
      await Activity.create({
        userId: authUser._id,
        action: 'Project Deleted',
        projectId: project._id,
        details: `Deleted project "${project.name}"`,
      });

      await project.deleteOne();
      res.json({ message: 'Project removed' });
    } else {
      res.status(404).json({ message: 'Project not found' });
    }
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getProjectActivities = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const project = await Project.findById(req.params.id);

    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    if (!hasProjectAccess(project, authUser._id.toString())) {
      res.status(403).json({ message: 'Not authorized for this project' });
      return;
    }

    const activities = await Activity.find({ projectId: project._id })
      .populate('userId', 'name role email')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json(activities);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
