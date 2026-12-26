import type { AuthTokenResponse } from '../types/models';
import { apiRequest } from './client';

export const authApi = {
  register: (body: {
    full_name: string;
    email: string;
    password: string;
    department: string;
    date_of_birth: string;
    accepted_terms: boolean;
  }) =>
    apiRequest<AuthTokenResponse>(
      '/auth/register',
      { method: 'POST', body: JSON.stringify(body) },
      false
    ),

  login: (body: { email: string; password: string }) =>
    apiRequest<AuthTokenResponse>(
      '/auth/login',
      { method: 'POST', body: JSON.stringify(body) },
      false
    ),

  logout: (refresh_token: string | null) =>
    apiRequest<{ message: string }>(
      '/auth/logout',
      {
        method: 'POST',
        body: JSON.stringify(refresh_token ? { refresh_token } : {}),
      },
      false
    ),

  verifyEmail: (token: string) =>
    apiRequest<{ message: string }>(
      '/auth/verify-email',
      { method: 'POST', body: JSON.stringify({ token }) },
      false
    ),

  sendVerificationOtp: () =>
    apiRequest<{ message: string }>('/auth/send-verification-otp', {
      method: 'POST',
    }),

  verifyEmailOtp: (otp: string) =>
    apiRequest<import('../types/models').User>('/auth/verify-email-otp', {
      method: 'POST',
      body: JSON.stringify({ otp }),
    }),

  forgotPassword: (email: string) =>
    apiRequest<{ message: string }>(
      '/auth/forgot-password',
      { method: 'POST', body: JSON.stringify({ email }) },
      false
    ),

  resetPassword: (token: string, new_password: string) =>
    apiRequest<{ message: string }>(
      '/auth/reset-password',
      { method: 'POST', body: JSON.stringify({ token, new_password }) },
      false
    ),
};
