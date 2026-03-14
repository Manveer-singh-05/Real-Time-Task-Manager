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

export const taskService = {
  getTasksByProject: async (projectId: string): Promise<Task[]> => {
    const { data } = await api.get<Task[]>(`/tasks/project/${projectId}`);
    return data;
  },

  createTask: async (payload: CreateTaskPayload): Promise<Task> => {
    const { data } = await api.post<Task>('/tasks', payload);
    return data;
  },

  updateTask: async (taskId: string, payload: UpdateTaskPayload): Promise<Task> => {
    const { data } = await api.put<Task>(`/tasks/${taskId}`, payload);
    return data;
  },

  deleteTask: async (taskId: string): Promise<void> => {
    await api.delete(`/tasks/${taskId}`);
  },

  getTaskStats: async (): Promise<TaskStats> => {
    const { data } = await api.get<TaskStats>('/tasks/stats');
    return data;
  },

  searchAndFilter: async (projectId: string, params: any): Promise<Task[]> => {
    const { data } = await api.get<Task[]>(`/tasks/search/${projectId}`, { params });
    return data;
  },

  reorderTasks: async (projectId: string, tasks: Array<{ id: string }>): Promise<void> => {
    await api.post(`/tasks/reorder/${projectId}`, { tasks });
  },
};

// Legacy exports for backwards compatibility
export const getTasksByProject = taskService.getTasksByProject;
export const createTask = taskService.createTask;
export const updateTask = taskService.updateTask;
export const deleteTask = taskService.deleteTask;
export const getTaskStats = taskService.getTaskStats;
