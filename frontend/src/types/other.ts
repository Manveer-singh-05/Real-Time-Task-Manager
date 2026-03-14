import type { User } from './user';

export interface Comment {
  _id: string;
  content: string;
  author: User;
  taskId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Attachment {
  _id: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  fileType: string;
  uploadedBy: User;
  taskId: string;
  createdAt: string;
}

export interface Notification {
  _id: string;
  userId: string;
  type: 'task_assigned' | 'task_updated' | 'task_completed' | 'comment_added' | 'file_attached' | 'project_updated';
  title: string;
  message: string;
  taskId?: string;
  projectId?: string;
  read: boolean;
  createdAt: string;
}

export interface Activity {
  _id: string;
  action: string;
  details?: string;
  projectId?: string;
  taskId?: string;
  createdAt: string;
  userId: {
    _id: string;
    name: string;
    email: string;
    role: 'admin' | 'manager' | 'member';
  };
}
