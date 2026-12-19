import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Buildings,
  CalendarBlank,
  CaretUpDown,
  ChartBar,
  Check,
  CreditCard,
  FileText,
  Gear,
  List,
  SidebarSimple,
  SignOut,
  SquaresFour,
  UserCircle,
  Users,
  X,
} from '@phosphor-icons/react';
import { useAppState } from '../../context/AppStateContext';
import { api, ApiError } from '../../lib/api';
import { getInitials } from '../../utils/format';
import { parseEventDateKeys } from '../../utils/calendarDate';
import { BrandMark } from '../ui/BrandMark';
import { CustomDatePicker } from '../ui/CustomDatePicker';
import { InlineError } from '../ui/ErrorState';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { orgId } = useParams<{ orgId: string }>();
  const navigate = useNavigate();
  const { user, setUser, organizations, logout } = useAppState();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [pwPromptDismissed, setPwPromptDismissed] = useState(false);
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');
  const [dobValue, setDobValue] = useState('');
  const [dobAcceptedTerms, setDobAcceptedTerms] = useState(false);
  const [dobSaving, setDobSaving] = useState(false);
  const [dobError, setDobError] = useState('');
  const [underageMessage, setUnderageMessage] = useState('');

  const activeOrg = organizations.find((o) => o.id === orgId) ?? organizations[0];
  const userName = user?.full_name ?? 'Account';
  const userInitials = getInitials(userName);

  const navItems = activeOrg
    ? [
        { label: 'Overview', to: `/org/${activeOrg.id}`, end: true, Icon: SquaresFour },
        { label: 'Approvals', to: `/org/${activeOrg.id}/approvals`, end: false, Icon: FileText },
        { label: 'Calendar', to: `/org/${activeOrg.id}/calendar`, end: false, Icon: CalendarBlank },
        { label: 'Team', to: `/org/${activeOrg.id}/team`, end: false, Icon: Users },
        { label: 'Metrics', to: `/org/${activeOrg.id}/metrics`, end: false, Icon: ChartBar },
        { label: 'Org Settings', to: `/org/${activeOrg.id}/settings`, end: false, Icon: Gear },
      ]
    : [];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => {
    const isCompact = collapsed && !isMobile;

    return (
      <div className="flex h-full flex-col justify-between p-3">
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1.5 pt-1">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg focus-visible:outline-none"
              aria-label="Magic Approvals home"
            >
              <BrandMark compact={isCompact} />
            </Link>
            {!isMobile ? (
              <button
                type="button"
                onClick={() => setCollapsed((v) => !v)}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] transition-colors"
              >
                <SidebarSimple size={18} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              >
                <X size={20} />
              </button>
            )}
          </div>

          {activeOrg && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setOrgMenuOpen((v) => !v);
                  setProfileMenuOpen(false);
                }}
                aria-expanded={orgMenuOpen}
                aria-label="Switch organization"
                className={`flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)]/85 px-2.5 py-2 text-left hover:border-[var(--line-strong)] transition-colors ${
                  isCompact ? 'justify-center px-1.5' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[11px] font-semibold text-[var(--brand)]">
                    {activeOrg.short_code}
                  </span>
                  {!isCompact && (
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[var(--ink)]">
                        {activeOrg.name}
                      </div>
                      <div className="truncate text-[11px] text-[var(--ink-muted)]">
                        {activeOrg.current_user_role}
                      </div>
                    </div>
                  )}
                </div>
                {!isCompact && (
                  <CaretUpDown size={14} className="shrink-0 text-[var(--ink-muted)]" />
                )}
              </button>

              {orgMenuOpen && (
                <div
                  className="liquid-glass-strong absolute left-0 right-0 z-40 mt-1.5 min-w-[224px] rounded-xl p-1.5"
                  role="menu"
                >
                  <div className="px-2 py-1 text-[11px] font-medium text-[var(--ink-muted)]">
                    Organizations
                  </div>
                  <div className="space-y-0.5">
                    {organizations.map((org) => {
                      const isSelected = org.id === activeOrg.id;
                      return (
                        <button
                          key={org.id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOrgMenuOpen(false);
                            setMobileOpen(false);
                            navigate(`/org/${org.id}`);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${
                            isSelected
                              ? 'bg-[var(--brand-soft)] text-[var(--brand)] font-medium'
                              : 'text-[var(--ink)] hover:bg-[var(--surface-subtle)]'
                          }`}
                        >
                          <span className="truncate">{org.name}</span>
                          {isSelected && <Check size={14} weight="bold" />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="my-1 border-t border-[var(--line)]" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOrgMenuOpen(false);
                      setMobileOpen(false);
                      navigate('/org');
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                  >
                    <Buildings size={14} />
                    <span>All organizations (Hub)</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <nav aria-label="Organization navigation" className="space-y-1">
            {navItems.map(({ label, to, end, Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setMobileOpen(false)}
                title={isCompact ? label : undefined}
                className={({ isActive }) =>
                  `group relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-colors ${
                    isCompact ? 'justify-center px-2' : ''
                  } ${
                    isActive
                      ? 'bg-[var(--brand-soft)] text-[var(--brand)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--surface)]/70 hover:text-[var(--ink)]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[var(--brand)]"
                      />
                    )}
                    <Icon size={18} weight={isActive ? 'fill' : 'regular'} className="shrink-0" />
                    {!isCompact && <span className="truncate">{label}</span>}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="space-y-1.5 border-t border-[var(--line)] pt-3">
          <NavLink
            to="/settings"
            onClick={() => setMobileOpen(false)}
            title={isCompact ? 'Personal Settings' : undefined}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-colors ${
                isCompact ? 'justify-center px-2' : ''
              } ${
                isActive
                  ? 'bg-[var(--brand-soft)] text-[var(--brand)]'
                  : 'text-[var(--ink-secondary)] hover:bg-[var(--surface)]/70 hover:text-[var(--ink)]'
              }`
            }
          >
            <UserCircle size={18} className="shrink-0" />
            {!isCompact && <span>Personal Settings</span>}
          </NavLink>

          <NavLink
            to="/settings/billing"
            onClick={() => setMobileOpen(false)}
            title={isCompact ? 'Billing & Plans' : undefined}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-colors ${
                isCompact ? 'justify-center px-2' : ''
              } ${
                isActive
                  ? 'bg-[var(--brand-soft)] text-[var(--brand)]'
                  : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]'
              }`
            }
          >
            <CreditCard size={18} className="shrink-0" />
            {!isCompact && <span>Billing & Plans</span>}
          </NavLink>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen((v) => !v);
                setOrgMenuOpen(false);
              }}
              aria-expanded={profileMenuOpen}
              aria-label="Open user profile menu"
              className={`flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left hover:bg-[var(--surface)]/80 transition-colors ${
                isCompact ? 'justify-center' : ''
              }`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-xs font-semibold text-white">
                {userInitials}
              </span>
              {!isCompact && (
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-[var(--ink)]">
                    {userName}
                  </div>
                  <div className="truncate text-[11px] text-[var(--ink-muted)]">
                    {user?.department ?? ''}
                  </div>
                </div>
              )}
            </button>

            {profileMenuOpen && (
              <div
                className="liquid-glass-strong absolute bottom-full left-0 z-40 mb-2 w-60 rounded-xl p-2"
                role="menu"
              >
                <div className="px-2 py-1.5">
                  <div className="text-xs font-semibold text-[var(--ink)]">
                    {userName}
                  </div>
                  <div className="truncate text-[11px] text-[var(--ink-muted)]">
                    {user?.email}
                  </div>
                </div>
                <div className="my-1.5 border-t border-[var(--line)]" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    navigate('/org');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  <Buildings size={14} />
                  <span>Organization Hub</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    navigate('/settings');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  <Gear size={14} />
                  <span>Personal Settings</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                >
                  <SignOut size={14} />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="ambient-canvas min-h-[100dvh] flex flex-col lg:flex-row text-[var(--ink)]">
      <header className="liquid-glass sticky top-0 z-30 flex h-14 items-center justify-between px-4 lg:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]"
          >
            <List size={20} />
          </button>
          <BrandMark />
        </div>
        {activeOrg && (
          <Link
            to="/org"
            className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)]"
          >
            {activeOrg.short_code}
          </Link>
        )}
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
              className="fixed inset-0 bg-black/35 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
              className="liquid-glass-strong relative z-10 w-72 max-w-[82vw] h-full"
            >
              <SidebarContent isMobile />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-[100dvh] p-3 pr-0 transition-[width] duration-200 ease-in-out ${
          collapsed ? 'w-[84px]' : 'w-[256px]'
        }`}
      >
        <div className="liquid-glass h-full rounded-2xl">
          <SidebarContent />
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        <div className="mx-auto max-w-[1440px]">{children}</div>
      </main>

      {user && !user.date_of_birth && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="oauth-dob-title"
        >
          <div className="liquid-glass-strong w-full max-w-md rounded-2xl p-6 text-[var(--ink)] space-y-4">
            <div>
              <h2 id="oauth-dob-title" className="text-base font-semibold">
                Complete Your Date of Birth
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Please enter your date of birth and confirm your consent before continuing to your workspace.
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
                  <button
                    type="submit"
                    disabled={dobSaving}
                    className="h-9 w-full rounded-xl bg-[var(--brand)] px-4 text-xs font-medium text-white hover:bg-[var(--brand-strong)] disabled:opacity-60"
                  >
                    {dobSaving ? 'Verifying...' : 'Continue'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {user && Boolean(user.date_of_birth) && user.has_password === false && !pwPromptDismissed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="oauth-set-pw-title"
        >
          <div className="liquid-glass-strong w-full max-w-md rounded-2xl p-6 text-[var(--ink)] space-y-4">
            <div>
              <h2 id="oauth-set-pw-title" className="text-base font-semibold">
                Set a Password for Direct Sign-In
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                You signed up with Google. Set a password so you can also sign in directly with your email and password anytime.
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
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={pwSaving}
                  onClick={() => setPwPromptDismissed(true)}
                  className="h-9 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)]"
                >
                  Skip for now
                </button>
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--brand)] px-4 text-xs font-semibold text-white hover:bg-[var(--brand-strong)] disabled:opacity-60"
                >
                  {pwSaving && (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  )}
                  <span>{pwSaving ? 'Saving...' : 'Set Password'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
