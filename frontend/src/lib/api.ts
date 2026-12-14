const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
  'https://magic-approvals.onrender.com/api/v1';

const ACCESS_KEY = 'ma_access_token';
const REFRESH_KEY = 'ma_refresh_token';

export function getStoredTokens() {
  return {
    access: localStorage.getItem(ACCESS_KEY),
    refresh: localStorage.getItem(REFRESH_KEY),
  };
}

export function setStoredTokens(access: string, refresh: string) {
  localStorage.setItem(ACCESS_KEY, access);
  localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearStoredTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function refreshAccessToken(): Promise<string | null> {
  const { refresh } = getStoredTokens();
  if (!refresh) return null;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refresh }),
    });
    if (!res.ok) {
      clearStoredTokens();
      return null;
    }
    const data = await res.json();
    setStoredTokens(data.access_token, data.refresh_token);
    return data.access_token;
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retry = true
): Promise<T> {
  const { access } = getStoredTokens();
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (access) {
    headers.set('Authorization', `Bearer ${access}`);
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 401 && retry) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      return apiRequest<T>(path, options, false);
    }
  }

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const text = await res.text();
      if (text) {
        try {
          const errBody = JSON.parse(text);
          if (typeof errBody?.detail === 'string') {
            detail = errBody.detail;
          } else if (Array.isArray(errBody?.detail)) {
            detail = errBody.detail
              .map((d: { msg?: string; loc?: string[] }) =>
                d?.msg ? d.msg : JSON.stringify(d)
              )
              .join('; ');
          }
        } catch {
          detail = text;
        }
      }
    } catch {
      // ignore unreadable error body
    }
    throw new ApiError(res.status, detail);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  auth: {
    register: (body: {
      full_name: string;
      email: string;
      password: string;
      department: string;
    }) =>
      apiRequest<{
        access_token: string;
        refresh_token: string;
        user: {
          id: string;
          email: string;
          full_name: string;
          department: string;
          is_email_verified: boolean;
        };
      }>('/auth/register', { method: 'POST', body: JSON.stringify(body) }, false),

    login: (body: { email: string; password: string }) =>
      apiRequest<{
        access_token: string;
        refresh_token: string;
        user: {
          id: string;
          email: string;
          full_name: string;
          department: string;
          is_email_verified: boolean;
        };
      }>('/auth/login', { method: 'POST', body: JSON.stringify(body) }, false),

    logout: (refresh_token: string) =>
      apiRequest<{ message: string }>('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refresh_token }),
      }),

    verifyEmail: (token: string) =>
      apiRequest<{ message: string }>('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ token }),
      }),

    forgotPassword: (email: string) =>
      apiRequest<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),

    resetPassword: (token: string, new_password: string) =>
      apiRequest<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, new_password }),
      }),
  },

  organizations: {
    list: () => apiRequest<any[]>('/organizations'),
    create: (body: { name: string; org_type: string; description: string }) =>
      apiRequest<any>('/organizations', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    update: (orgId: string, body: Record<string, unknown>) =>
      apiRequest<any>(`/organizations/${orgId}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    listMembers: (orgId: string) =>
      apiRequest<any[]>(`/organizations/${orgId}/members`),
    invite: (
      orgId: string,
      body: { email: string; role: string; department: string }
    ) =>
      apiRequest<any>(`/organizations/${orgId}/invitations`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    getMetrics: (orgId: string) =>
      apiRequest<any>(`/organizations/${orgId}/metrics`),
  },

  approvals: {
    list: (orgId: string, params?: { search?: string; status?: string; sort?: string }) => {
      const qs = new URLSearchParams();
      if (params?.search) qs.set('search', params.search);
      if (params?.status) qs.set('status', params.status);
      if (params?.sort) qs.set('sort', params.sort);
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      return apiRequest<any[]>(`/organizations/${orgId}/approvals${suffix}`);
    },
    create: (orgId: string, body: Record<string, unknown>) =>
      apiRequest<any>(`/organizations/${orgId}/approvals`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    get: (approvalId: string) => apiRequest<any>(`/approvals/${approvalId}`),
    approve: (approvalId: string, comment?: string) =>
      apiRequest<any>(`/approvals/${approvalId}/approve`, {
        method: 'POST',
        body: JSON.stringify({ comment }),
      }),
    reject: (approvalId: string, comment?: string) =>
      apiRequest<any>(`/approvals/${approvalId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ comment }),
      }),
    requestChanges: (approvalId: string, comment?: string) =>
      apiRequest<any>(`/approvals/${approvalId}/request-changes`, {
        method: 'POST',
        body: JSON.stringify({ comment }),
      }),
    postComment: (approvalId: string, body: string, parent_id?: string) =>
      apiRequest<any>(`/approvals/${approvalId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body, parent_id }),
      }),
    updateRequirement: (
      approvalId: string,
      reqId: string,
      patch: Record<string, unknown>
    ) =>
      apiRequest<any>(`/approvals/${approvalId}/requirements/${reqId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }),
    uploadDocument: (approvalId: string, file: File) => {
      const fd = new FormData();
      fd.append('file', file);
      return apiRequest<any>(`/approvals/${approvalId}/documents`, {
        method: 'POST',
        body: fd,
      });
    },
    verifySignature: (signatureId: string) =>
      apiRequest<{
        signature_id: string;
        is_signature_valid: boolean;
        is_document_hash_matching: boolean;
        algorithm: string;
        signed_document_hash: string;
        current_document_hash: string;
        disclaimer: string;
      }>(`/signatures/${signatureId}/verify`),
  },
};
