import { useEffect, useState } from 'react';
import {
  DownloadSimple,
  Eye,
  FilePdf,
  LockKey,
  UploadSimple,
} from '@phosphor-icons/react';
import { api } from '../../lib/api';
import type { ApprovalDocument } from '../../types/models';
import { InlineError } from '../ui/ErrorState';

interface DocumentPreviewProps {
  approvalId: string;
  documents: ApprovalDocument[];
  canUpload?: boolean;
  onUploaded: (doc: ApprovalDocument) => void;
}

export function DocumentPreview({
  approvalId,
  documents,
  canUpload = false,
  onUploaded,
}: DocumentPreviewProps) {
  const [selectedDocId, setSelectedDocId] = useState<string | null>(
    documents[0]?.id ?? null
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMime, setPreviewMime] = useState<string>('');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (documents.length > 0 && !documents.some((d) => d.id === selectedDocId)) {
      setSelectedDocId(documents[0].id);
    }
  }, [documents, selectedDocId]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const activeDoc = documents.find((d) => d.id === selectedDocId) ?? documents[0];

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const uploaded = await api.approvals.uploadDocument(approvalId, file);
      onUploaded(uploaded);
      setSelectedDocId(uploaded.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload document.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleLoadPreview = async (doc: ApprovalDocument) => {
    setLoadingPreview(true);
    setError('');
    try {
      const result = await api.approvals.fetchDocumentBlob(approvalId, doc.id);
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      if (result.presignedUrl) {
        setPreviewUrl(result.presignedUrl);
      } else if (result.blob) {
        setPreviewUrl(URL.createObjectURL(result.blob));
      }
      setPreviewMime(doc.mime_type);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load document.');
    } finally {
      setLoadingPreview(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-card)] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
            <FilePdf size={19} weight="duotone" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-[var(--ink)]">
              {activeDoc ? activeDoc.filename : 'Approval Documents'}
            </h3>
            <p className="mt-0.5 truncate text-xs text-[var(--ink-muted)]">
              {activeDoc
                ? `v${activeDoc.version} · ${(activeDoc.size_bytes / 1024).toFixed(1)} KB · SHA-256: ${activeDoc.sha256_hash.slice(0, 12)}…`
                : 'Upload a PDF, PNG, or JPEG approval document'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeDoc && (
            <button
              type="button"
              onClick={() => void handleLoadPreview(activeDoc)}
              disabled={loadingPreview}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              <Eye size={14} />
              <span>{loadingPreview ? 'Decrypting...' : 'Preview Document'}</span>
            </button>
          )}
          {previewUrl && activeDoc && (
            <a
              href={previewUrl}
              download={activeDoc.filename}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              <DownloadSimple size={14} />
              <span>Download</span>
            </a>
          )}
          {canUpload && (
            <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--brand)] px-3 text-xs font-medium text-white hover:bg-[var(--brand-strong)]">
              <UploadSimple size={14} weight="bold" />
              <span>{uploading ? 'Uploading...' : 'Upload File'}</span>
              <input
                type="file"
                accept="application/pdf,image/png,image/jpeg"
                onChange={handleUpload}
                disabled={uploading}
                className="sr-only"
              />
            </label>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4">
          <InlineError message={error} />
        </div>
      )}

      {documents.length > 1 && (
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--line)] bg-[var(--surface-subtle)] px-4 py-2">
          {documents.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                setSelectedDocId(d.id);
                setPreviewUrl(null);
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                d.id === activeDoc?.id
                  ? 'bg-[var(--brand)] text-white'
                  : 'bg-[var(--surface)] text-[var(--ink-secondary)] border border-[var(--line)]'
              }`}
            >
              v{d.version} · {d.filename}
            </button>
          ))}
        </div>
      )}

      <div className="bg-[var(--surface-subtle)] p-4 sm:p-6">
        {!activeDoc ? (
          <div className="rounded-xl border border-dashed border-[var(--line-strong)] bg-[var(--surface)] p-10 text-center text-xs text-[var(--ink-muted)]">
            No document has been uploaded to this approval thread yet. Upload a PDF or image above.
          </div>
        ) : previewUrl ? (
          previewMime.startsWith('image/') ? (
            <img
              src={previewUrl}
              alt={activeDoc.filename}
              className="mx-auto max-h-[600px] rounded-lg border border-[var(--line)] bg-white"
            />
          ) : (
            <iframe
              src={previewUrl}
              title={activeDoc.filename}
              className="h-[560px] w-full rounded-lg border border-[var(--line)] bg-white"
            />
          )
        ) : (
          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 text-center space-y-2">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
              <LockKey size={20} weight="duotone" />
            </div>
            <div className="text-sm font-medium text-[var(--ink)]">
              {activeDoc.is_encrypted
                ? 'Confidential Document (AES-256-GCM Encrypted)'
                : activeDoc.filename}
            </div>
            <p className="text-xs text-[var(--ink-secondary)]">
              Click <strong>Preview Document</strong> above to authorize, decrypt, and render the file.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
