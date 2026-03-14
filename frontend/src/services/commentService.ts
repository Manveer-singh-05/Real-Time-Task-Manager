import api from './api';
import type { Comment } from '../types/other';

export const commentService = {
  getComments: async (taskId: string): Promise<Comment[]> => {
    const response = await api.get(`/comments/${taskId}`);
    return response.data;
  },

  createComment: async (taskId: string, content: string): Promise<Comment> => {
    const response = await api.post(`/comments/${taskId}`, { content });
    return response.data;
  },

  deleteComment: async (commentId: string): Promise<void> => {
    await api.delete(`/comments/${commentId}`);
  },
};
