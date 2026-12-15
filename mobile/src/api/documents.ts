import * as FileSystem from 'expo-file-system';
import { getSecureTokens } from '../store/authStore';
import type { ApprovalDocument } from '../types/models';
import { API_BASE_URL, ApiError, apiRequest, refreshAccessTokenSingleFlight } from './client';

export const documentsApi = {
  upload: (
    approvalId: string,
    file: { uri: string; name: string; mimeType: string }
  ) => {
    const fd = new FormData();
    fd.append('file', {
      uri: file.uri,
      name: file.name,
      type: file.mimeType || 'application/pdf',
    } as unknown as Blob);

    return apiRequest<ApprovalDocument>(`/approvals/${approvalId}/documents`, {
      method: 'POST',
      body: fd,
    });
  },

  /**
   * Downloads document securely into app cache directory.
   * Handles both S3 presigned_url JSON responses and direct decrypted binary streams.
   */
  downloadToCache: async (
    approvalId: string,
    doc: ApprovalDocument
  ): Promise<{ localUri: string; mimeType: string }> => {
    const { accessToken } = await getSecureTokens();
    const endpoint = `${API_BASE_URL}/approvals/${approvalId}/documents/${doc.id}/download`;
    const headers: Record<string, string> = accessToken
      ? { Authorization: `Bearer ${accessToken}` }
      : {};

    let res = await fetch(endpoint, { headers });
    if (res.status === 401) {
      const rotated = await refreshAccessTokenSingleFlight();
      if (rotated) {
        res = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${rotated}` },
        });
      }
    }
    if (!res.ok) {
      throw new ApiError(res.status, `Unable to download document (${res.status})`);
    }

    const safeName = doc.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const destUri = `${FileSystem.cacheDirectory}doc_${doc.id}_v${doc.version}_${safeName}`;
    const contentType = res.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      const body = (await res.json()) as { presigned_url?: string };
      if (!body.presigned_url) {
        throw new ApiError(500, 'Presigned download URL missing from server response.');
      }
      const downloaded = await FileSystem.downloadAsync(body.presigned_url, destUri);
      return { localUri: downloaded.uri, mimeType: doc.mime_type };
    }

    const downloaded = await FileSystem.downloadAsync(endpoint, destUri, { headers });
    return { localUri: downloaded.uri, mimeType: doc.mime_type };
  },
};
