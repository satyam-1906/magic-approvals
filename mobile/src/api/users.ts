import type { User } from '../types/models';
import { apiRequest } from './client';

export const usersApi = {
  getMe: () => apiRequest<User>('/users/me'),
  updateMe: (body: { full_name?: string; department?: string }) =>
    apiRequest<User>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
};
