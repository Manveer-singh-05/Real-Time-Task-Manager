import api from './api';
import type { Activity, CreateProjectPayload, Project } from '../types';

export const getProjects = async (): Promise<Project[]> => {
  const { data } = await api.get<Project[]>('/projects');
  return data;
};

export const createProject = async (payload: CreateProjectPayload): Promise<Project> => {
  const { data } = await api.post<Project>('/projects', payload);
  return data;
};

export const deleteProject = async (projectId: string): Promise<void> => {
  await api.delete(`/projects/${projectId}`);
};

export const getProjectById = async (projectId: string): Promise<Project> => {
  const { data } = await api.get<Project>(`/projects/${projectId}`);
  return data;
};

export const addProjectMember = async (projectId: string, email: string): Promise<Project> => {
  const { data } = await api.post<Project>(`/projects/${projectId}/members`, { email });
  return data;
};

export const getProjectActivities = async (projectId: string): Promise<Activity[]> => {
  const { data } = await api.get<Activity[]>(`/projects/${projectId}/activities`);
  return data;
};
