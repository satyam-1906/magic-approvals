import {
  clearSecureTokens,
  getSecureTokens,
  saveSecureTokens,
  useAuthStore,
} from '../store/authStore';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  'https://magic-approvals.onrender.com/api/v1';

const DEFAULT_TIMEOUT_MS = 60000;

export class ApiError extends Error {
  status: number;
  detailObj?: Record<string, unknown>;
  constructor(status: number, message: string, detailObj?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.detailObj = detailObj;
  }
}

async function parseErrorResponse(
  res: Response
): Promise<{ message: string; detailObj?: Record<string, unknown> }> {
  let detail = `Request failed (${res.status})`;
  let detailObj: Record<string, unknown> | undefined;
  try {
    const text = await res.text();
    if (text) {
      try {
        const body = JSON.parse(text);
        if (typeof body?.detail === 'string') {
          detail = body.detail;
        } else if (body?.detail && typeof body.detail === 'object' && !Array.isArray(body.detail)) {
          detailObj = body.detail as Record<string, unknown>;
          if (typeof body.detail.message === 'string') {
            detail = body.detail.message;
          }
        } else if (Array.isArray(body?.detail)) {
          detail = body.detail
            .map((d: { msg?: string; loc?: (string | number)[] }) => {
              const field = d?.loc?.slice(-1)[0];
              return field && d?.msg ? `${field}: ${d.msg}` : d?.msg || JSON.stringify(d);
            })
            .join('; ');
        }
      } catch {
        detail = text;
      }
    }
  } catch {
    // ignore unreadable error body
  }
  return { message: detail, detailObj };
}

// Single-flight refresh promise to prevent token-rotation race conditions
let activeRefreshPromise: Promise<string | null> | null = null;

export async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (activeRefreshPromise) return activeRefreshPromise;

  activeRefreshPromise = (async () => {
    try {
      const { refreshToken } = await getSecureTokens();
      if (!refreshToken) {
        await clearSecureTokens();
        return null;
      }
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (!res.ok) {
        await useAuthStore.getState().clearSession();
        return null;
      }
      const data = await res.json();
      await saveSecureTokens(data.access_token, data.refresh_token);
      useAuthStore.getState().setUser(data.user);
      return data.access_token as string;
    } catch {
      return null;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true
): Promise<T> {
  const { accessToken } = await getSecureTokens();
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      signal: options.signal ?? controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiError(0, 'Request timed out. Check your network connection.');
    }
    throw new ApiError(0, 'Network error: unable to reach Magic Approvals server.');
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 401 && retryOn401) {
    const newToken = await refreshAccessTokenSingleFlight();
    if (newToken) {
      return apiRequest<T>(path, options, false);
    }
  }

  if (!res.ok) {
    const parsed = await parseErrorResponse(res);
    throw new ApiError(res.status, parsed.message, parsed.detailObj);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
