import { useState } from 'react';
import { ChatText, PaperPlaneRight, ShieldCheck } from '@phosphor-icons/react';
import type { ActivityEvent } from '../../types/models';
import { getInitials } from '../../utils/format';
import { InlineError } from '../ui/ErrorState';

interface ActivityTimelineProps {
  events: ActivityEvent[];
  onAddComment: (message: string) => Promise<void>;
}

export function ActivityTimeline({ events, onAddComment }: ActivityTimelineProps) {
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setPosting(true);
    setError('');
    try {
      await onAddComment(draft.trim());
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post comment.');
    } finally {
      setPosting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between border-b border-[var(--line)] pb-4">
        <div>
          <h2 className="text-base font-semibold text-[var(--ink)]">
            Activity & Discussion Thread
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Formal reviewer decisions are distinguished from informal comments.
          </p>
        </div>
        <span className="text-xs font-medium tabular-nums text-[var(--ink-muted)]">
          {events.length} entries
        </span>
      </div>

      {events.length === 0 ? (
        <p className="py-6 text-xs text-[var(--ink-muted)]">
          No activity recorded yet.
        </p>
      ) : (
        <ol className="mt-5 space-y-4">
          {events.map((event) => (
            <li key={event.id} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--ink)]">
                {getInitials(event.actor_name)}
              </span>

              <div className="min-w-0 flex-1 rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)]/55 px-3.5 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[var(--ink)]">
                      {event.actor_name}
                    </span>
                    <span className="text-[11px] text-[var(--ink-muted)]">
                      {event.actor_role}
                    </span>
                    {event.is_formal_decision ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[var(--brand-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--brand)]">
                        <ShieldCheck size={11} weight="bold" />
                        Formal Decision
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[var(--surface)] border border-[var(--line)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ink-secondary)]">
                        <ChatText size={11} />
                        Comment
                      </span>
                    )}
                  </div>
                  <time className="text-[11px] tabular-nums text-[var(--ink-muted)]">
                    {new Date(event.created_at).toLocaleString()}
                  </time>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink)]">
                  {event.message}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}

      <form onSubmit={handleSubmit} className="mt-5 border-t border-[var(--line)] pt-4 space-y-2.5">
        {error && <InlineError message={error} />}
        <label
          htmlFor="thread-comment-input"
          className="block text-xs font-medium text-[var(--ink-secondary)]"
        >
          Add a comment to this thread
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="thread-comment-input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask for clarification, note a venue detail, or discuss a requirement..."
            className="h-10 flex-1 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim() || posting}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)] disabled:opacity-45 active:scale-[0.98] transition"
          >
            <PaperPlaneRight size={15} weight="bold" />
            <span>{posting ? 'Posting...' : 'Post Comment'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
