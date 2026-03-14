import api from './api';
import type { CreateTaskPayload, Task, UpdateTaskPayload } from '../types';

export interface TaskStats {
  total: number;
  completed: number;
  inProgress: number;
  pending: number;
  statusDistribution: Array<{ name: string; value: number }>;
  completedPerWeek: Array<{ label: string; completed: number }>;
}

export const getTasksByProject = async (projectId: string): Promise<Task[]> => {
  const { data } = await api.get<Task[]>(`/tasks/project/${projectId}`);
  return data;
};

export const createTask = async (payload: CreateTaskPayload): Promise<Task> => {
  const { data } = await api.post<Task>('/tasks', payload);
  return data;
};

export const updateTask = async (taskId: string, payload: UpdateTaskPayload): Promise<Task> => {
  const { data } = await api.put<Task>(`/tasks/${taskId}`, payload);
  return data;
};

export const deleteTask = async (taskId: string): Promise<void> => {
  await api.delete(`/tasks/${taskId}`);
};

export const getTaskStats = async (): Promise<TaskStats> => {
  const { data } = await api.get<TaskStats>('/tasks/stats');
  return data;
};
