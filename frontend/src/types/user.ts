export type UserRole = 'admin' | 'manager' | 'member';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  bio?: string;
  department?: string;
  phone?: string;
}

export interface AuthResponse extends User {
  token: string;
}
