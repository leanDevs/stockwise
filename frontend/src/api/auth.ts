import { api } from './base';

export type UserRole = 'admin' | 'cashier' | 'inventory_staff';

export interface User {
  id: number;
  username: string;
  fullName: string;
  role: UserRole;
  isActive?: boolean;
}

export const loginRequest = async (username: string, password: string) => {
  const response = await api.post<{ access_token: string; user: User }>('/auth/login', {
    username,
    password,
  });
  return response.data;
};

export const fetchCurrentUser = async () => {
  const response = await api.get<User>('/auth/me');
  return response.data;
};

export const changePasswordRequest = async (newPassword: string) => {
  await api.patch('/auth/change-password', { newPassword });
};
