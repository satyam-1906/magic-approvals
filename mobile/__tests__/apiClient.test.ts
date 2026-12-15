import * as SecureStore from 'expo-secure-store';
import { ApiError, apiRequest } from '../src/api/client';
import { useAuthStore } from '../src/store/authStore';

describe('API client single-flight refresh & error handling', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    (SecureStore as unknown as { __resetMockStore: () => void }).__resetMockStore();
    useAuthStore.setState({
      user: null,
      activeOrgId: null,
      isAuthenticated: true,
      isRestoring: false,
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('executes single-flight refresh on concurrent 401s and retries once with rotated token', async () => {
    await SecureStore.setItemAsync('ma_access_token', 'expired-token');
    await SecureStore.setItemAsync('ma_refresh_token', 'valid-refresh');

    let refreshCount = 0;
    globalThis.fetch = jest.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      const urlStr = String(url);
      if (urlStr.endsWith('/auth/refresh')) {
        refreshCount += 1;
        return new Response(
          JSON.stringify({
            access_token: 'new-access-token',
            refresh_token: 'new-refresh-token',
            user: {
              id: 'u-1',
              email: 'student@college.edu',
              full_name: 'Aarav Sharma',
              department: 'CSE',
              is_email_verified: true,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const headers = new Headers(init?.headers);
      const authHeader = headers.get('Authorization');
      if (authHeader === 'Bearer expired-token') {
        return new Response(JSON.stringify({ detail: 'Token expired' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ ok: true, token: authHeader }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const [r1, r2] = await Promise.all([
      apiRequest<{ ok: boolean; token: string }>('/organizations'),
      apiRequest<{ ok: boolean; token: string }>('/notifications'),
    ]);

    expect(refreshCount).toBe(1);
    expect(r1.ok).toBe(true);
    expect(r2.token).toBe('Bearer new-access-token');
  });

  it('throws structured ApiError with server detail message', async () => {
    globalThis.fetch = jest.fn(async () =>
      new Response(JSON.stringify({ detail: 'Insufficient permissions for this stage.' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      })
    ) as typeof fetch;

    await expect(apiRequest('/approvals/123/approve', { method: 'POST' })).rejects.toMatchObject({
      status: 403,
      message: 'Insufficient permissions for this stage.',
    });

    try {
      await apiRequest('/approvals/123/approve', { method: 'POST' });
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError);
    }
  });
});
