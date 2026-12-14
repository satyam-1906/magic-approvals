import { useEffect, useState } from 'react';
import { X } from '@phosphor-icons/react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  tone?: 'brand' | 'warning' | 'danger';
  requireComment?: boolean;
  commentLabel?: string;
  commentPlaceholder?: string;
  onCancel: () => void;
  onConfirm: (comment: string) => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  tone = 'brand',
  requireComment = false,
  commentLabel = 'Decision note',
  commentPlaceholder = 'Add context for the organizer and downstream reviewers...',
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) {
      setComment('');
      setError('');
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (requireComment && !comment.trim()) {
      setError('Please provide a brief reason before confirming this decision.');
      return;
    }
    onConfirm(comment);
  };

  const confirmBtnClass =
    tone === 'danger'
      ? 'bg-[var(--danger)] hover:opacity-90 text-white'
      : tone === 'warning'
        ? 'bg-[var(--warning)] hover:opacity-90 text-white'
        : 'bg-[var(--brand)] hover:bg-[var(--brand-strong)] text-white';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="liquid-glass-strong w-full max-w-md rounded-2xl p-6 text-[var(--ink)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id="confirm-modal-title" className="text-base font-semibold">
              {title}
            </h3>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)] leading-relaxed">
              {description}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="decision-note"
              className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
            >
              {commentLabel} {requireComment ? '(required)' : '(optional)'}
            </label>
            <textarea
              id="decision-note"
              rows={3}
              value={comment}
              onChange={(e) => {
                setComment(e.target.value);
                if (error) setError('');
              }}
              placeholder={commentPlaceholder}
              className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand)] focus:outline-none"
            />
            {error && (
              <p className="mt-1.5 text-xs text-[var(--danger)]">{error}</p>
            )}
          </div>

          <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--ink-secondary)]">
            Demo simulation: this decision updates local browser state only and is not a legally binding institutional signature.
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="h-9 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] active:scale-[0.98] transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`h-9 rounded-lg px-4 text-sm font-medium active:scale-[0.98] transition ${confirmBtnClass}`}
            >
              {confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
