import * as FileSystem from 'expo-file-system';
import { getSecureTokens } from '../store/authStore';
import type { NotificationPreferences, User } from '../types/models';
import { API_BASE_URL, ApiError, apiRequest } from './client';

export const usersApi = {
  getMe: () => apiRequest<User>('/users/me'),
  updateMe: (body: { full_name?: string; department?: string; email?: string }) =>
    apiRequest<User>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  completeDob: (date_of_birth: string, accepted_terms: boolean) =>
    apiRequest<{
      status: string;
      deleted: boolean;
      message: string;
      user?: User | null;
    }>('/users/me/complete-dob', {
      method: 'POST',
      body: JSON.stringify({ date_of_birth, accepted_terms }),
    }),
  setPassword: (new_password: string) =>
    apiRequest<User>('/users/me/set-password', {
      method: 'POST',
      body: JSON.stringify({ new_password }),
    }),
  setReviewerPasscode: (passcode: string) =>
    apiRequest<User>('/users/me/reviewer-passcode', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),
  verifyPasswordForPasscodeReset: (password: string) =>
    apiRequest<{ verified: boolean }>('/users/me/reviewer-passcode/verify-password', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  resetReviewerPasscode: (password: string, new_passcode: string) =>
    apiRequest<User>('/users/me/reviewer-passcode/reset', {
      method: 'POST',
      body: JSON.stringify({ password, new_passcode }),
    }),
  changePassword: (current_password: string, new_password: string) =>
    apiRequest<User>('/users/me/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password, new_password }),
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
  getSignaturePreviewUri: async (forceRefresh = false): Promise<string> => {
    const target = `${FileSystem.cacheDirectory}ma_user_signature_cached.png`;
    if (!forceRefresh) {
      const info = await FileSystem.getInfoAsync(target).catch(() => null);
      if (info?.exists && info.size && info.size > 0) {
        return target;
      }
    }
    const { accessToken } = await getSecureTokens();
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
  deleteSignature: async () => {
    const updated = await apiRequest<User>('/users/me/signature', {
      method: 'DELETE',
    });
    const target = `${FileSystem.cacheDirectory}ma_user_signature_cached.png`;
    await FileSystem.deleteAsync(target, { idempotent: true }).catch(() => undefined);
    return updated;
  },
};
