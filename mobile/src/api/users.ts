import * as FileSystem from 'expo-file-system';
import { getSecureTokens } from '../store/authStore';
import type { NotificationPreferences, User } from '../types/models';
import { API_BASE_URL, ApiError, apiRequest } from './client';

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
  uploadSignature: async (uri: string, mimeType: string, fileName: string): Promise<User> => {
    const form = new FormData();
    form.append('file', { uri, name: fileName, type: mimeType } as unknown as Blob);
    const { accessToken } = await getSecureTokens();
    const res = await fetch(`${API_BASE_URL}/users/me/signature`, {
      method: 'POST',
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      body: form,
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new ApiError(res.status, body.detail || 'Unable to upload signature image.');
    }
    return (await res.json()) as User;
  },
  getSignaturePreviewUri: async (): Promise<string> => {
    const { accessToken } = await getSecureTokens();
    const target = `${FileSystem.cacheDirectory}ma_user_signature_${Date.now()}.png`;
    const result = await FileSystem.downloadAsync(
      `${API_BASE_URL}/users/me/signature-image`,
      target,
      {
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      }
    );
    if (result.status !== 200) {
      throw new ApiError(result.status, 'Unable to load signature preview.');
    }
    return result.uri;
  },
  deleteSignature: () =>
    apiRequest<User>('/users/me/signature', {
      method: 'DELETE',
    }),
};
