import type { NotificationItem } from '../types/models';
import { apiRequest } from './client';

export const notificationsApi = {
  list: () => apiRequest<NotificationItem[]>('/notifications'),
  markRead: (notificationId: string) =>
    apiRequest<NotificationItem>(`/notifications/${notificationId}/read`, {
      method: 'PATCH',
    }),
};
