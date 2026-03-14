export type { User, AuthResponse, UserRole } from './user';
export type { Project, CreateProjectPayload } from './project';
export type { TaskStatus, Task, CreateTaskPayload, UpdateTaskPayload } from './task';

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
