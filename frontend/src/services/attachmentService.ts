import api from './api';
import type { Attachment } from '../types/other';

export const attachmentService = {
  getAttachments: async (taskId: string): Promise<Attachment[]> => {
    const response = await api.get(`/attachments/${taskId}`);
    return response.data;
  },

  uploadAttachment: async (
    taskId: string,
    fileName: string,
    fileUrl: string,
    fileSize: number,
    fileType: string
  ): Promise<Attachment> => {
    const response = await api.post(`/attachments/${taskId}`, {
      fileName,
      fileUrl,
      fileSize,
      fileType,
    });
    return response.data;
  },

  deleteAttachment: async (attachmentId: string): Promise<void> => {
    await api.delete(`/attachments/${attachmentId}`);
  },
};
