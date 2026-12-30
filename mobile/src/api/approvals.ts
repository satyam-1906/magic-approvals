import type {
  ApprovalDetail,
  ApprovalDocument,
  ApprovalListItem,
  CommentItem,
  DocumentExtractionResult,
  Requirement,
  VerificationChallenge,
} from '../types/models';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getSecureTokens } from '../store/authStore';
import { API_BASE_URL, ApiError, apiRequest } from './client';

export const approvalsApi = {
  list: (
    orgId: string,
    params?: { search?: string; status?: string; sort?: string; limit?: number; offset?: number }
  ) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.sort) qs.set('sort', params.sort);
    if (params?.limit !== undefined) qs.set('limit', String(params.limit));
    if (params?.offset !== undefined) qs.set('offset', String(params.offset));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<ApprovalListItem[]>(`/organizations/${orgId}/approvals${suffix}`);
  },
  get: (approvalId: string) => apiRequest<ApprovalDetail>(`/approvals/${approvalId}`),
  create: (orgId: string, body: Record<string, unknown>) =>
    apiRequest<ApprovalDetail>(`/organizations/${orgId}/approvals`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (approvalId: string, patch: Record<string, unknown>) =>
    apiRequest<ApprovalDetail>(`/approvals/${approvalId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  delete: (approvalId: string) =>
    apiRequest<void>(`/approvals/${approvalId}`, { method: 'DELETE' }),
  submit: (approvalId: string) =>
    apiRequest<ApprovalDetail>(`/approvals/${approvalId}/submit`, { method: 'POST' }),
  resubmit: (approvalId: string) =>
    apiRequest<ApprovalDetail>(`/approvals/${approvalId}/resubmit`, { method: 'POST' }),
  cancel: (approvalId: string, reason?: string) =>
    apiRequest<ApprovalDetail>(`/approvals/${approvalId}/cancel`, {
      method: 'POST',
      body: JSON.stringify(reason ? { reason } : {}),
    }),
  takeOwnership: (approvalId: string) =>
    apiRequest<ApprovalDetail>(`/approvals/${approvalId}/take-ownership`, {
      method: 'POST',
    }),
  exportPdf: async (approvalId: string, requestCode: string): Promise<void> => {
    const { accessToken } = await getSecureTokens();
    const target = `${FileSystem.cacheDirectory}${requestCode}_export.pdf`;
    const res = await FileSystem.downloadAsync(
      `${API_BASE_URL}/approvals/${approvalId}/export-pdf`,
      target,
      {
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      }
    );
    if (res.status !== 200) {
      throw new ApiError(res.status, 'Unable to export approval PDF.');
    }
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(res.uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Export ${requestCode}`,
      });
    }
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
  uploadPostEventReport: (
    approvalId: string,
    file: { uri: string; name: string; mimeType: string }
  ) => {
    const fd = new FormData();
    fd.append('file', {
      uri: file.uri,
      name: file.name,
      type: file.mimeType || 'application/pdf',
    } as unknown as Blob);
    return apiRequest<ApprovalDocument>(`/approvals/${approvalId}/post-event-report/upload`, {
      method: 'POST',
      body: fd,
    });
  },
  uploadPostEventFinanceBills: (
    approvalId: string,
    files: { uri: string; name: string; mimeType: string }[]
  ) => {
    const fd = new FormData();
    files.forEach((file) => {
      fd.append('files', {
        uri: file.uri,
        name: file.name,
        type: file.mimeType || 'application/octet-stream',
      } as unknown as Blob);
    });
    return apiRequest<ApprovalDocument[]>(
      `/approvals/${approvalId}/post-event-report/bills/upload`,
      {
        method: 'POST',
        body: fd,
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
  requestChangesPostEventReport: (
    approvalId: string,
    passcode: string,
    comment?: string
  ) =>
    apiRequest<ApprovalDetail>(`/approvals/${approvalId}/post-event-report/request-changes`, {
      method: 'POST',
      body: JSON.stringify({ passcode, comment }),
    }),
  reassign: (
    approvalId: string,
    body: {
      step_id: string;
      reviewer_user_id?: string;
      reviewer_name: string;
      reviewer_role?: string;
      department?: string;
    }
  ) =>
    apiRequest(`/approvals/${approvalId}/reassign`, {
      method: 'POST',
      body: JSON.stringify(body),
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
  postComment: (approvalId: string, body: string, parent_id?: string) =>
    apiRequest<CommentItem>(`/approvals/${approvalId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body, parent_id }),
    }),
  extractDocument: (file: { uri: string; name: string; mimeType: string }) => {
    const fd = new FormData();
    fd.append('file', {
      uri: file.uri,
      name: file.name,
      type: file.mimeType || 'application/pdf',
    } as unknown as Blob);
    return apiRequest<DocumentExtractionResult>('/approvals/extract-document', {
      method: 'POST',
      body: fd,
    });
  },
};
