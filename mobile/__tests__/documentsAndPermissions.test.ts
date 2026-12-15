import * as FileSystem from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import { approvalsApi } from '../src/api/approvals';
import { documentsApi } from '../src/api/documents';
import type { ApprovalDocument } from '../src/types/models';

describe('Documents & Approval Actions API integration', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    (SecureStore as unknown as { __resetMockStore: () => void }).__resetMockStore();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('downloads S3 presigned document to secure local cache', async () => {
    await SecureStore.setItemAsync('ma_access_token', 'tok-1');

    globalThis.fetch = jest.fn(async () =>
      new Response(JSON.stringify({ presigned_url: 'https://s3.example.com/signed.pdf' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    ) as typeof fetch;

    const doc: ApprovalDocument = {
      id: 'doc-1',
      approval_id: 'app-1',
      version: 2,
      filename: 'Symposium Proposal.pdf',
      mime_type: 'application/pdf',
      size_bytes: 20480,
      sha256_hash: 'abcdef123456',
      storage_provider: 's3',
      is_encrypted: true,
      created_at: '2026-01-10T10:00:00Z',
    };

    const res = await documentsApi.downloadToCache('app-1', doc);
    expect(res.mimeType).toBe('application/pdf');
    expect(res.localUri).toContain('doc_doc-1_v2_Symposium_Proposal.pdf');
    expect(FileSystem.downloadAsync).toHaveBeenCalledWith(
      'https://s3.example.com/signed.pdf',
      expect.stringContaining('doc_doc-1_v2_Symposium_Proposal.pdf')
    );
  });

  it('calls approve endpoint with optional comment', async () => {
    await SecureStore.setItemAsync('ma_access_token', 'tok-1');
    let capturedBody = '';
    globalThis.fetch = jest.fn(async (_url, init?: RequestInit) => {
      capturedBody = String(init?.body ?? '');
      return new Response(JSON.stringify({ id: 'app-1', status: 'approved' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const updated = await approvalsApi.approve('app-1', 'Verified budget');
    expect(updated.status).toBe('approved');
    expect(JSON.parse(capturedBody)).toEqual({ comment: 'Verified budget' });
  });
});
