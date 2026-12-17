import type { NotificationPreferences, User } from '../types/models';
import { apiRequest } from './client';

export const usersApi = {
  getMe: () => apiRequest<User>('/users/me'),
  updateMe: (body: { full_name?: string; department?: string }) =>
    apiRequest<User>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  getNotificationPreferences: () =>
    apiRequest<NotificationPreferences>('/users/me/notification-preferences'),
  updateNotificationPreferences: (patch: Partial<NotificationPreferences>) =>
    apiRequest<NotificationPreferences>('/users/me/notification-preferences', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
};
