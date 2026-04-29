import { api } from './base';
import { UserRole } from './auth';

export type NotificationSeverity = 'info' | 'warning' | 'critical' | 'success';

export interface AppNotification {
  id: number;
  title: string;
  message: string;
  code: string;
  severity: NotificationSeverity;
  targetRole: UserRole | null;
  isRead: boolean;
  createdAt: string;
}

export const fetchNotifications = async () => {
  const response = await api.get<AppNotification[]>('/notifications');
  return response.data;
};

export const markNotificationRead = async (id: number) => {
  const response = await api.patch<AppNotification>(`/notifications/${id}/read`);
  return response.data;
};
