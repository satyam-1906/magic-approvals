import type {
  AccessCatalogResponse,
  AccessCategory,
  ApprovalCategory,
  ApprovalDetail,
  ApprovalDocument,
  ApprovalListItem,
  CommentItem,
  DocumentExtractionResult,
  Organization,
  OrganizationInvitation,
  OrganizationMember,
  OrganizationMetrics,
  OrganizationSettings,
  Requirement,
  SignatureVerification,
  User,
  AccountUsage,
  CheckoutResponse,
  SubscriptionInvoice,
  SubscriptionLimitDetail,
  SubscriptionPayment,
  SubscriptionPlan,
  UserSubscription,
} from '../types/models';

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
  detailObj?: SubscriptionLimitDetail | Record<string, unknown>;
  constructor(
    status: number,
    message: string,
    detailObj?: SubscriptionLimitDetail | Record<string, unknown>
  ) {
    super(message);
    this.status = status;
    this.detailObj = detailObj;
  }
}

async function refreshAccessToken(): Promise<string | null> {
  const { refresh } = getStoredTokens();
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(refresh ? { refresh_token: refresh } : {}),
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

async function parseErrorResponse(
  res: Response
): Promise<{ message: string; detailObj?: SubscriptionLimitDetail | Record<string, unknown> }> {
  let detail = `Request failed (${res.status})`;
  let detailObj: SubscriptionLimitDetail | Record<string, unknown> | undefined;
  try {
    const text = await res.text();
    if (text) {
      try {
        const errBody = JSON.parse(text);
        if (typeof errBody?.detail === 'string') {
          detail = errBody.detail;
        } else if (errBody?.detail && typeof errBody.detail === 'object' && !Array.isArray(errBody.detail)) {
          detailObj = errBody.detail as Record<string, unknown>;
          if (typeof errBody.detail.message === 'string') {
            detail = errBody.detail.message;
          }
        } else if (Array.isArray(errBody?.detail)) {
          detail = errBody.detail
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
    // ignore
  }
  return { message: detail, detailObj };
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

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      credentials: 'include',
      headers,
    });
  } catch {
    throw new ApiError(0, 'Network error: unable to reach the Magic Approvals server.');
  }

  if (res.status === 401 && retry) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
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

export interface AuthTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export const api = {
  auth: {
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

    logout: (refresh_token?: string | null) =>
      apiRequest<{ message: string }>('/auth/logout', {
        method: 'POST',
        body: JSON.stringify(refresh_token ? { refresh_token } : {}),
      }),

    verifyEmail: (token: string) =>
      apiRequest<{ message: string }>('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ token }),
      }),
    sendVerificationOtp: () =>
      apiRequest<{ message: string }>('/auth/send-verification-otp', {
        method: 'POST',
      }),
    verifyEmailOtp: (otp: string) =>
      apiRequest<User>('/auth/verify-email-otp', {
        method: 'POST',
        body: JSON.stringify({ otp }),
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

    googleLoginUrl: () => `${API_BASE}/auth/google/login`,

    exchangeGoogleCode: (code: string) =>
      apiRequest<AuthTokenResponse>(
        '/auth/google/exchange',
        { method: 'POST', body: JSON.stringify({ code }) },
        false
      ),
  },

  users: {
    getMe: () => apiRequest<User>('/users/me'),
    updateMe: (body: { full_name?: string; department?: string; email?: string }) =>
      apiRequest<User>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify(body),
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
    uploadSignature: async (file: File): Promise<User> => {
      const form = new FormData();
      form.append('file', file);
      const token = getStoredTokens().access;
      const res = await fetch(`${API_BASE}/users/me/signature`, {
        method: 'POST',
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new ApiError(res.status, body.detail || 'Unable to upload signature.');
      }
      return (await res.json()) as User;
    },
    getSignatureBlobUrl: async (): Promise<string> => {
      const token = getStoredTokens().access;
      const res = await fetch(`${API_BASE}/users/me/signature-image`, {
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new ApiError(res.status, 'Signature image not found.');
      const blob = await res.blob();
      return URL.createObjectURL(blob);
    },
    deleteSignature: () =>
      apiRequest<User>('/users/me/signature', { method: 'DELETE' }),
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
  },

  organizations: {
    list: () => apiRequest<Organization[]>('/organizations'),
    get: (orgId: string) => apiRequest<Organization>(`/organizations/${orgId}`),
    create: (body: {
      name: string;
      org_type: string;
      description: string;
      institution?: string;
    }) =>
      apiRequest<Organization>('/organizations', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    update: (orgId: string, body: Record<string, unknown>) =>
      apiRequest<Organization>(`/organizations/${orgId}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    delete: (orgId: string) =>
      apiRequest<void>(`/organizations/${orgId}`, {
        method: 'DELETE',
      }),
    getSettings: (orgId: string) =>
      apiRequest<OrganizationSettings>(`/organizations/${orgId}/settings`),
    updateSettings: (orgId: string, body: Partial<OrganizationSettings>) =>
      apiRequest<OrganizationSettings>(`/organizations/${orgId}/settings`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    listMembers: (orgId: string) =>
      apiRequest<OrganizationMember[]>(`/organizations/${orgId}/members`),
    getAccessCatalog: (orgId: string) =>
      apiRequest<AccessCatalogResponse>(`/organizations/${orgId}/access-categories`),
    createAccessCategory: (
      orgId: string,
      body: { name: string; description: string; permissions: string[] }
    ) =>
      apiRequest<AccessCategory>(`/organizations/${orgId}/access-categories`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    removeMember: (orgId: string, memberId: string) =>
      apiRequest<void>(`/organizations/${orgId}/members/${memberId}`, {
        method: 'DELETE',
      }),
    listInvitations: (orgId: string) =>
      apiRequest<OrganizationInvitation[]>(`/organizations/${orgId}/invitations`),
    listMyInvitations: () =>
      apiRequest<OrganizationInvitation[]>('/organizations/invitations/me'),
    respondToInvitation: (invitationId: string, action: 'accept' | 'reject') =>
      apiRequest<{ status: string; organization: Organization | null }>(
        `/organizations/invitations/${invitationId}/respond`,
        {
          method: 'POST',
          body: JSON.stringify({ action }),
        }
      ),
    invite: (
      orgId: string,
      body: {
        email: string;
        role: string;
        access_category: string;
        permissions?: string[];
        department: string;
        save_as_category?: boolean;
        category_name?: string;
        category_description?: string;
      }
    ) =>
      apiRequest<unknown>(`/organizations/${orgId}/invitations`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    inviteBulk: (
      orgId: string,
      body: {
        emails: string[];
        role: string;
        access_category: string;
        permissions?: string[];
        department: string;
        save_as_category?: boolean;
        category_name?: string;
        category_description?: string;
      }
    ) =>
      apiRequest<OrganizationInvitation[]>(`/organizations/${orgId}/invitations/bulk`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    acceptInvitation: (token: string) =>
      apiRequest<Organization>(`/organizations/invitations/${token}/accept`, {
        method: 'POST',
      }),
    getMetrics: (orgId: string) =>
      apiRequest<OrganizationMetrics>(`/organizations/${orgId}/metrics`),
    listApprovalCategories: (orgId: string) =>
      apiRequest<ApprovalCategory[]>(`/organizations/${orgId}/approval-categories`),
    createApprovalCategory: (
      orgId: string,
      body: {
        name: string;
        layers: { layer_name: string; approver_user_id: string }[];
        post_event_report_required?: boolean;
        post_event_layers?: { layer_name: string; approver_user_id: string }[];
        post_event_reviewer_user_id?: string | null;
      }
    ) =>
      apiRequest<ApprovalCategory>(`/organizations/${orgId}/approval-categories`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    deleteApprovalCategory: (orgId: string, categoryId: string) =>
      apiRequest<void>(`/organizations/${orgId}/approval-categories/${categoryId}`, {
        method: 'DELETE',
      }),
  },

  approvals: {
    list: (
      orgId: string,
      params?: { search?: string; status?: string; sort?: string }
    ) => {
      const qs = new URLSearchParams();
      if (params?.search) qs.set('search', params.search);
      if (params?.status && params.status !== 'all') qs.set('status', params.status);
      if (params?.sort) qs.set('sort', params.sort);
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      return apiRequest<ApprovalListItem[]>(`/organizations/${orgId}/approvals${suffix}`);
    },
    create: (orgId: string, body: Record<string, unknown>) =>
      apiRequest<ApprovalDetail>(`/organizations/${orgId}/approvals`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    get: (approvalId: string) => apiRequest<ApprovalDetail>(`/approvals/${approvalId}`),
    update: (approvalId: string, patch: Record<string, unknown>) =>
      apiRequest<ApprovalDetail>(`/approvals/${approvalId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }),
    delete: (approvalId: string) =>
      apiRequest<void>(`/approvals/${approvalId}`, {
        method: 'DELETE',
      }),
    submit: (approvalId: string) =>
      apiRequest<ApprovalDetail>(`/approvals/${approvalId}/submit`, {
        method: 'POST',
      }),
    resubmit: (approvalId: string) =>
      apiRequest<ApprovalDetail>(`/approvals/${approvalId}/resubmit`, {
        method: 'POST',
      }),
    cancel: (approvalId: string, reason: string) =>
      apiRequest<ApprovalDetail>(`/approvals/${approvalId}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
    takeOwnership: (approvalId: string) =>
      apiRequest<ApprovalDetail>(`/approvals/${approvalId}/take-ownership`, {
        method: 'POST',
      }),
    exportPdf: async (approvalId: string, requestCode: string): Promise<void> => {
      const token = getStoredTokens().access;
      const res = await fetch(`${API_BASE}/approvals/${approvalId}/export-pdf`, {
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new ApiError(res.status, body.detail || 'Unable to export approval PDF.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${requestCode}_export.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    },
    approve: (approvalId: string, passcode: string, comment?: string) =>
      apiRequest<ApprovalDetail>(`/approvals/${approvalId}/approve`, {
        method: 'POST',
        body: JSON.stringify({ passcode, comment }),
      }),
    reject: (approvalId: string, passcode: string, comment?: string) =>
      apiRequest<ApprovalDetail>(`/approvals/${approvalId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ passcode, comment }),
      }),
    requestChanges: (approvalId: string, passcode: string, comment?: string) =>
      apiRequest<ApprovalDetail>(`/approvals/${approvalId}/request-changes`, {
        method: 'POST',
        body: JSON.stringify({ passcode, comment }),
      }),
    uploadPostEventReport: async (approvalId: string, file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return apiRequest<ApprovalDocument>(`/approvals/${approvalId}/post-event-report/upload`, {
        method: 'POST',
        body: formData,
      });
    },
    uploadPostEventFinanceBills: async (approvalId: string, files: File[]) => {
      const formData = new FormData();
      files.forEach((f) => formData.append('files', f));
      return apiRequest<ApprovalDocument[]>(
        `/approvals/${approvalId}/post-event-report/bills/upload`,
        {
          method: 'POST',
          body: formData,
        }
      );
    },
    deletePostEventFinanceBill: (approvalId: string, docId: string) =>
      apiRequest<void>(`/approvals/${approvalId}/post-event-report/bills/${docId}`, {
        method: 'DELETE',
      }),
    submitPostEventReport: (approvalId: string) =>
      apiRequest<ApprovalDetail>(`/approvals/${approvalId}/post-event-report/submit`, {
        method: 'POST',
      }),
    approvePostEventReport: (approvalId: string, passcode: string, comment?: string) =>
      apiRequest<ApprovalDetail>(`/approvals/${approvalId}/post-event-report/approve`, {
        method: 'POST',
        body: JSON.stringify({ passcode, comment }),
      }),
    rejectPostEventReport: (approvalId: string, passcode: string, comment?: string) =>
      apiRequest<ApprovalDetail>(`/approvals/${approvalId}/post-event-report/reject`, {
        method: 'POST',
        body: JSON.stringify({ passcode, comment }),
      }),
    requestChangesPostEventReport: (approvalId: string, passcode: string, comment?: string) =>
      apiRequest<ApprovalDetail>(`/approvals/${approvalId}/post-event-report/request-changes`, {
        method: 'POST',
        body: JSON.stringify({ passcode, comment }),
      }),
    postComment: (approvalId: string, body: string, parent_id?: string) =>
      apiRequest<CommentItem>(`/approvals/${approvalId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body, parent_id }),
      }),
    addRequirement: (approvalId: string, body: Record<string, unknown>) =>
      apiRequest<Requirement>(`/approvals/${approvalId}/requirements`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    updateRequirement: (
      approvalId: string,
      reqId: string,
      patch: Record<string, unknown>
    ) =>
      apiRequest<Requirement>(`/approvals/${approvalId}/requirements/${reqId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }),
    uploadDocument: (approvalId: string, file: File) => {
      const fd = new FormData();
      fd.append('file', file);
      return apiRequest<ApprovalDocument>(`/approvals/${approvalId}/documents`, {
        method: 'POST',
        body: fd,
      });
    },
    extractDocument: (file: File) => {
      const fd = new FormData();
      fd.append('file', file);
      return apiRequest<DocumentExtractionResult>('/approvals/extract-document', {
        method: 'POST',
        body: fd,
      });
    },
    fetchDocumentBlob: async (approvalId: string, docId: string): Promise<{ blob?: Blob; presignedUrl?: string }> => {
      const { access } = getStoredTokens();
      const headers = new Headers();
      if (access) headers.set('Authorization', `Bearer ${access}`);
      let res = await fetch(
        `${API_BASE}/approvals/${approvalId}/documents/${docId}/download`,
        { headers, credentials: 'include' }
      );
      if (res.status === 401) {
        const refreshed = await refreshAccessToken();
        if (refreshed) {
          headers.set('Authorization', `Bearer ${refreshed}`);
          res = await fetch(
            `${API_BASE}/approvals/${approvalId}/documents/${docId}/download`,
            { headers, credentials: 'include' }
          );
        }
      }
      if (!res.ok) {
        const parsed = await parseErrorResponse(res);
        throw new ApiError(res.status, parsed.message, parsed.detailObj);
      }
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        return { presignedUrl: data.presigned_url };
      }
      return { blob: await res.blob() };
    },
    verifySignature: (signatureId: string) =>
      apiRequest<SignatureVerification>(`/signatures/${signatureId}/verify`),
  },
  subscriptions: {
    listPlans: () => apiRequest<SubscriptionPlan[]>('/subscriptions/plans'),
    getMe: () => apiRequest<UserSubscription>('/subscriptions/me'),
    getUsage: () => apiRequest<AccountUsage>('/subscriptions/usage'),
    checkout: (tier_id: string) =>
      apiRequest<CheckoutResponse>('/subscriptions/checkout', {
        method: 'POST',
        body: JSON.stringify({ tier_id }),
      }),
    verify: (body: {
      razorpay_payment_id: string;
      razorpay_subscription_id: string;
      razorpay_signature: string;
    }) =>
      apiRequest<UserSubscription>('/subscriptions/verify', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    cancel: (cancel_at_cycle_end = true) =>
      apiRequest<UserSubscription>('/subscriptions/cancel', {
        method: 'POST',
        body: JSON.stringify({ cancel_at_cycle_end }),
      }),
    changePlan: (tier_id: string, apply_at_cycle_end = true) =>
      apiRequest<{
        action: 'checkout_required' | 'scheduled_downgrade' | 'updated';
        checkout?: CheckoutResponse;
        subscription?: UserSubscription;
      }>('/subscriptions/change-plan', {
        method: 'POST',
        body: JSON.stringify({ tier_id, apply_at_cycle_end }),
      }),
    listPayments: () => apiRequest<SubscriptionPayment[]>('/subscriptions/payments'),
    listInvoices: () => apiRequest<SubscriptionInvoice[]>('/subscriptions/invoices'),
  },
  contact: {
    submit: (body: {
      full_name: string;
      work_email: string;
      organization_name: string;
      organization_type: string;
      subject_category: string;
      message: string;
      website?: string;
    }) =>
      apiRequest<{
        id: string;
        status: string;
        message: string;
        created_at: string;
      }>('/contact', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
  },
};
