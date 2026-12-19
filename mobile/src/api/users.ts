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
  checkDeleteAccount: () =>
    apiRequest<{
      can_delete: boolean;
      has_password: boolean;
      solo_admin_organizations: Array<{ id: string; name: string; short_code: string }>;
    }>('/users/me/delete-account/check'),
  deleteAccount: (password: string) =>
    apiRequest<{
      status: string;
      account_id: string;
      destruction_date: string;
      retention_days: number;
      message: string;
    }>('/users/me/delete-account', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
};
