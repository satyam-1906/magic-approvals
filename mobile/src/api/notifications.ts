import type { NotificationItem } from '../types/models';
import { apiRequest } from './client';

export const notificationsApi = {
  list: () => apiRequest<NotificationItem[]>('/notifications'),
  markRead: (notificationId: string) =>
    apiRequest<NotificationItem>(`/notifications/${notificationId}/read`, {
      method: 'PATCH',
    }),
  markAllRead: () =>
    apiRequest<{ status: string }>('/notifications/mark-all-read', {
      method: 'POST',
    }),
  registerDeviceToken: (expo_push_token: string, platform: string) =>
    apiRequest<{ status: string }>('/notifications/device-token', {
      method: 'POST',
      body: JSON.stringify({ expo_push_token, platform }),
    }),
  unregisterDeviceToken: (expo_push_token: string, platform: string) =>
    apiRequest<{ status: string }>('/notifications/device-token', {
      method: 'DELETE',
      body: JSON.stringify({ expo_push_token, platform }),
    }),
  sendTestPush: () =>
    apiRequest<{ status: string; detail?: string; sent: number; errors: string[] }>(
      '/notifications/test-push',
      { method: 'POST' }
    ),
};
