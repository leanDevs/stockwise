import { api } from './base';
import { User, UserRole } from './auth';

export interface UserSummary extends User {
  isActive: boolean;
}

export const fetchUsers = async () => {
  const response = await api.get<UserSummary[]>('/users');
  return response.data;
};

export const createUser = async (payload: {
  username: string;
  fullName: string;
  password: string;
  role: UserRole;
  isActive?: boolean;
}) => {
  const response = await api.post<UserSummary>('/users', payload);
  return response.data;
};

export const updateUser = async (
  id: number,
  payload: {
    fullName?: string;
    password?: string;
    role?: UserRole;
    isActive?: boolean;
  },
) => {
  const response = await api.patch<UserSummary>(`/users/${id}`, payload);
  return response.data;
};
