import api from './api';
import type { Activity, CreateProjectPayload, Project } from '../types';

export const projectService = {
  getProjects: async (): Promise<Project[]> => {
    const { data } = await api.get<Project[]>('/projects');
    return data;
  },

  createProject: async (payload: CreateProjectPayload): Promise<Project> => {
    const { data } = await api.post<Project>('/projects', payload);
    return data;
  },

  deleteProject: async (projectId: string): Promise<void> => {
    await api.delete(`/projects/${projectId}`);
  },

  getProjectById: async (projectId: string): Promise<Project> => {
    const { data } = await api.get<Project>(`/projects/${projectId}`);
    return data;
  },

  addProjectMember: async (projectId: string, email: string): Promise<Project> => {
    const { data } = await api.post<Project>(`/projects/${projectId}/members`, { email });
    return data;
  },

  getActivities: async (projectId: string): Promise<Activity[]> => {
    const { data } = await api.get<Activity[]>(`/projects/${projectId}/activities`);
    return data;
  },
};

// Legacy exports for backwards compatibility
export const getProjects = projectService.getProjects;
export const createProject = projectService.createProject;
export const deleteProject = projectService.deleteProject;
export const getProjectById = projectService.getProjectById;
export const addProjectMember = projectService.addProjectMember;
export const getProjectActivities = projectService.getActivities;
