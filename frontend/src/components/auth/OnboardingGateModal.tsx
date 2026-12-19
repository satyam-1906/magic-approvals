import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
import { api, ApiError } from '../../lib/api';
import { parseEventDateKeys } from '../../utils/calendarDate';
import { CustomDatePicker } from '../ui/CustomDatePicker';
import { InlineError } from '../ui/ErrorState';

export function OnboardingGateModal() {
  const navigate = useNavigate();
  const { user, setUser, logout } = useAppState();

  const [dobValue, setDobValue] = useState('');
  const [dobAcceptedTerms, setDobAcceptedTerms] = useState(false);
  const [dobSaving, setDobSaving] = useState(false);
  const [dobError, setDobError] = useState('');
  const [underageMessage, setUnderageMessage] = useState('');

  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');

  if (!user) return null;

  const needsDob = !user.date_of_birth;
  const needsPassword = !needsDob && user.has_password === false;

  if (!needsDob && !needsPassword) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-gate-title"
    >
      <div className="liquid-glass-strong w-full max-w-md rounded-2xl p-6 text-[var(--ink)] space-y-4">
        {needsDob ? (
          <>
            <div>
              <h2 id="onboarding-gate-title" className="text-base font-semibold">
                Complete Your Date of Birth
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Step 1 of 2 — Please enter your date of birth and confirm your consent before proceeding to your workspace.
              </p>
            </div>

            {underageMessage ? (
              <div className="space-y-4">
                <InlineError message={underageMessage} />
                <button
                  type="button"
                  onClick={async () => {
                    const msg = underageMessage;
                    await logout();
                    navigate('/login', { replace: true, state: { notice: msg } });
                  }}
                  className="h-9 w-full rounded-xl bg-[var(--brand)] text-xs font-medium text-white hover:bg-[var(--brand-strong)]"
                >
                  Continue
                </button>
              </div>
            ) : (
              <>
                {dobError && <InlineError message={dobError} />}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const keys = parseEventDateKeys(dobValue);
                    const dobIso = keys[0];
                    if (!dobIso) {
                      setDobError('Please select your Date of Birth.');
                      return;
                    }
                    if (!dobAcceptedTerms) {
                      setDobError(
                        'You must confirm you are 18+ and agree to the Terms of Service and Privacy Policy.'
                      );
                      return;
                    }
                    setDobSaving(true);
                    setDobError('');
                    try {
                      const res = await api.users.completeDob(dobIso, dobAcceptedTerms);
                      if (res.deleted) {
                        setUnderageMessage(res.message);
                        await logout();
                        navigate('/login', {
                          replace: true,
                          state: { notice: res.message },
                        });
                        return;
                      }
                      if (res.user) {
                        setUser(res.user);
                      }
                    } catch (err) {
                      setDobError(
                        err instanceof ApiError ? err.message : 'Unable to verify date of birth.'
                      );
                    } finally {
                      setDobSaving(false);
                    }
                  }}
                  className="space-y-3"
                >
                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                      Date of Birth
                    </label>
                    <CustomDatePicker
                      value={dobValue}
                      onChange={setDobValue}
                      placeholder="Select your date of birth"
                    />
                  </div>
                  <label className="flex items-start gap-2.5 text-xs text-[var(--ink-secondary)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={dobAcceptedTerms}
                      onChange={(e) => setDobAcceptedTerms(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-[var(--line-strong)] accent-[var(--brand)]"
                    />
                    <span>
                      I am 18+ and I agree to the{' '}
                      <Link
                        to="/terms-of-service"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[var(--brand)] hover:underline"
                      >
                        Terms of Service
                      </Link>{' '}
                      and{' '}
                      <Link
                        to="/privacy-policy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[var(--brand)] hover:underline"
                      >
                        Privacy Policy
                      </Link>
                      .
                    </span>
                  </label>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={async () => {
                        await logout();
                        navigate('/login', { replace: true });
                      }}
                      className="h-9 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
                    >
                      Sign Out
                    </button>
                    <button
                      type="submit"
                      disabled={dobSaving}
                      className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--brand)] px-4 text-xs font-semibold text-white hover:bg-[var(--brand-strong)] disabled:opacity-60"
                    >
                      {dobSaving && (
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      )}
                      <span>{dobSaving ? 'Verifying...' : 'Continue'}</span>
                    </button>
                  </div>
                </form>
              </>
            )}
          </>
        ) : (
          <>
            <div>
              <h2 id="onboarding-gate-title" className="text-base font-semibold">
                Set a Password to Continue
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Please set a password for your account so you can also sign in directly with your email and password before proceeding to your workspace.
              </p>
            </div>

            {pwError && <InlineError message={pwError} />}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (newPw.length < 8) {
                  setPwError('Password must be at least 8 characters.');
                  return;
                }
                if (newPw !== confirmPw) {
                  setPwError('Passwords do not match.');
                  return;
                }
                setPwSaving(true);
                setPwError('');
                try {
                  const updated = await api.users.setPassword(newPw);
                  setUser(updated);
                  setNewPw('');
                  setConfirmPw('');
                } catch (err) {
                  setPwError(
                    err instanceof ApiError ? err.message : 'Unable to set password.'
                  );
                } finally {
                  setPwSaving(false);
                }
              }}
              className="space-y-3"
            >
              <div>
                <label
                  htmlFor="oauth-new-pw"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  New Password
                </label>
                <input
                  id="oauth-new-pw"
                  type="password"
                  required
                  minLength={8}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label
                  htmlFor="oauth-confirm-pw"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Confirm Password
                </label>
                <input
                  id="oauth-confirm-pw"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  placeholder="Re-enter password"
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  disabled={pwSaving}
                  onClick={async () => {
                    await logout();
                    navigate('/login', { replace: true });
                  }}
                  className="h-9 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
                >
                  Sign Out
                </button>
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--brand)] px-4 text-xs font-semibold text-white hover:bg-[var(--brand-strong)] disabled:opacity-60"
                >
                  {pwSaving && (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  )}
                  <span>{pwSaving ? 'Saving...' : 'Set Password & Continue'}</span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
