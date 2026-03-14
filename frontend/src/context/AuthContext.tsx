/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { getProfile, login as loginRequest, register as registerRequest } from '../services/authService';
import type { AuthResponse, User, UserRole } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, role: UserRole) => Promise<void>;
  logout: () => void;
  loadProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const normalizeUser = (response: AuthResponse): User => ({
  _id: response._id,
  name: response.name,
  email: response.email,
  role: response.role,
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [user, setUser] = useState<User | null>(() => {
    const rawUser = localStorage.getItem('user');
    return rawUser ? (JSON.parse(rawUser) as User) : null;
  });

  const persistSession = (authResponse: AuthResponse) => {
    const nextUser = normalizeUser(authResponse);

    localStorage.setItem('token', authResponse.token);
    localStorage.setItem('user', JSON.stringify(nextUser));

    setToken(authResponse.token);
    setUser(nextUser);
  };

  const login = async (email: string, password: string) => {
    const authResponse = await loginRequest({ email, password });
    persistSession(authResponse);
  };

  const register = async (name: string, email: string, password: string, role: UserRole) => {
    const authResponse = await registerRequest({ name, email, password, role });
    persistSession(authResponse);
  };

  const loadProfile = async () => {
    if (!token) return;

    const profile = await getProfile();
    localStorage.setItem('user', JSON.stringify(profile));
    setUser(profile);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  const value: AuthContextValue = {
    user,
    token,
    login,
    register,
    logout,
    loadProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
};
