import type { User } from './user';

export type TaskStatus = 'Todo' | 'In Progress' | 'Completed';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  _id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority?: TaskPriority;
  assignedTo?: User;
  projectId: string;
  dueDate?: string;
  order?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskPayload {
  title: string;
  description?: string;
  projectId: string;
  assignedTo?: string;
  dueDate?: string;
  priority?: TaskPriority;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  status?: TaskStatus;
  assignedTo?: string;
  dueDate?: string;
  priority?: TaskPriority;
  order?: number;
}
