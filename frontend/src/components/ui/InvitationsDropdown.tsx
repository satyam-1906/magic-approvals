import { useCallback, useEffect, useState } from 'react';
import { Bell, Check, X } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppState } from '../../context/AppStateContext';
import { api } from '../../lib/api';
import type { OrganizationInvitation } from '../../types/models';
import { InlineError } from './ErrorState';

interface InvitationsDropdownProps {
  onAccepted?: () => void;
}

export function InvitationsDropdown({ onAccepted }: InvitationsDropdownProps) {
  const { refreshOrganizations } = useAppState();
  const [open, setOpen] = useState(false);
  const [invitations, setInvitations] = useState<OrganizationInvitation[]>([]);
  const [loading, setLoading] = useState(false);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadInvitations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.organizations.listMyInvitations();
      setInvitations(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load invitations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInvitations();
  }, [loadInvitations]);

  const handleRespond = async (
    invId: string,
    action: 'accept' | 'reject'
  ) => {
    setRespondingId(invId);
    setError('');
    try {
      await api.organizations.respondToInvitation(invId, action);
      setInvitations((prev) => prev.filter((i) => i.id !== invId));
      if (action === 'accept') {
        await refreshOrganizations();
        onAccepted?.();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to respond to invitation.'
      );
    } finally {
      setRespondingId(null);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void loadInvitations();
        }}
        aria-expanded={open}
        className="inline-flex h-9 items-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition"
      >
        <Bell size={15} weight={invitations.length > 0 ? 'fill' : 'regular'} className={invitations.length > 0 ? 'text-[var(--brand)]' : ''} />
        <span>Invitations</span>
        {invitations.length > 0 && (
          <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--brand)] px-1 text-[10px] font-semibold tabular-nums text-white">
            {invitations.length}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: 'top right' }}
            className="liquid-glass-strong absolute right-0 z-50 mt-2 w-80 sm:w-96 rounded-2xl p-4"
            role="region"
            aria-label="Pending invitations"
          >
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-2.5">
            <span className="text-xs font-semibold text-[var(--ink)]">
              Pending Invitations ({invitations.length})
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close invitations dropdown"
              className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
            >
              <X size={14} />
            </button>
          </div>

          {error && (
            <div className="mt-2.5">
              <InlineError message={error} />
            </div>
          )}

          {loading ? (
            <p className="py-6 text-center text-xs text-[var(--ink-muted)]">
              Loading invitations...
            </p>
          ) : invitations.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--ink-muted)]">
              No pending invitations right now.
            </p>
          ) : (
            <ul className="mt-3 max-h-80 space-y-2.5 overflow-y-auto">
              {invitations.map((inv) => {
                const busy = respondingId === inv.id;
                return (
                  <li
                    key={inv.id}
                    className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[var(--ink)]">
                          {inv.organization_name || 'Organization'}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                          Role: <strong className="text-[var(--ink)]">{inv.role}</strong> · {inv.access_category}
                        </div>
                        {inv.invited_by_name && (
                          <div className="text-[11px] text-[var(--ink-muted)]">
                            Invited by {inv.invited_by_name}
                          </div>
                        )}
                      </div>
                      {inv.organization_short_code && (
                        <span className="shrink-0 rounded-md bg-[var(--brand-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--brand)]">
                          {inv.organization_short_code}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleRespond(inv.id, 'reject')}
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[var(--danger-soft)] px-2.5 text-[11px] font-semibold text-[var(--danger)] hover:opacity-90 disabled:opacity-50"
                      >
                        <X size={12} weight="bold" />
                        <span>Reject</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleRespond(inv.id, 'accept')}
                        className="inline-flex h-7 items-center gap-1 rounded-lg bg-[var(--brand)] px-2.5 text-[11px] font-semibold text-white hover:bg-[var(--brand-strong)] disabled:opacity-50"
                      >
                        <Check size={12} weight="bold" />
                        <span>{busy ? 'Joining...' : 'Accept'}</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
