export type UserRole = 'admin' | 'manager' | 'member';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse extends User {
  token: string;
}
