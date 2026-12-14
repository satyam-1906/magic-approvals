import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate, useParams } from 'react-router-dom';
import {
  Buildings,
  CaretUpDown,
  ChartBar,
  Check,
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
import { BrandMark } from '../ui/BrandMark';

interface AppShellProps {
  children: ReactNode;
  title?: string;
}

export function AppShell({ children }: AppShellProps) {
  const { orgId } = useParams<{ orgId: string }>();
  const navigate = useNavigate();
  const { user, organizations, logout } = useAppState();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const activeOrg =
    organizations.find((o) => o.id === orgId) ?? organizations[0];

  const navItems = activeOrg
    ? [
        {
          label: 'Overview',
          to: `/org/${activeOrg.id}`,
          end: true,
          Icon: SquaresFour,
        },
        {
          label: 'Approvals',
          to: `/org/${activeOrg.id}/approvals`,
          end: false,
          Icon: FileText,
        },
        {
          label: 'Team',
          to: `/org/${activeOrg.id}/team`,
          end: false,
          Icon: Users,
        },
        {
          label: 'Metrics',
          to: `/org/${activeOrg.id}/metrics`,
          end: false,
          Icon: ChartBar,
        },
        {
          label: 'Org Settings',
          to: `/org/${activeOrg.id}/settings`,
          end: false,
          Icon: Gear,
        },
      ]
    : [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => {
    const isCompact = collapsed && !isMobile;

    return (
      <div className="flex h-full flex-col justify-between p-3">
        <div className="space-y-4">
          {/* Header: Brand + Collapse */}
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
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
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

          {/* Organization Switcher */}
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
                    {activeOrg.shortCode}
                  </span>
                  {!isCompact && (
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[var(--ink)]">
                        {activeOrg.name}
                      </div>
                      <div className="truncate text-[11px] text-[var(--ink-muted)]">
                        {activeOrg.currentUserRole}
                      </div>
                    </div>
                  )}
                </div>
                {!isCompact && (
                  <CaretUpDown
                    size={14}
                    className="shrink-0 text-[var(--ink-muted)]"
                  />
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

          {/* Primary Nav */}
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
                    <Icon
                      size={18}
                      weight={isActive ? 'fill' : 'regular'}
                      className="shrink-0"
                    />
                    {!isCompact && <span className="truncate">{label}</span>}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom: Personal Settings + User Profile */}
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
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                style={{ backgroundColor: user.avatarColor }}
              >
                {user.initials}
              </span>
              {!isCompact && (
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-[var(--ink)]">
                    {user.name}
                  </div>
                  <div className="truncate text-[11px] text-[var(--ink-muted)]">
                    {user.role}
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
                    {user.name}
                  </div>
                  <div className="truncate text-[11px] text-[var(--ink-muted)]">
                    {user.email}
                  </div>
                  <span className="mt-1.5 inline-block rounded-md bg-[var(--brand-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--brand)]">
                    Demo Reviewer Session
                  </span>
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
      {/* Mobile Header */}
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
            {activeOrg.shortCode}
          </Link>
        )}
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/35 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="liquid-glass-strong relative z-10 w-72 max-w-[82vw] h-full">
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      {/* Desktop Left Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-[100dvh] p-3 pr-0 transition-[width] duration-200 ${
          collapsed ? 'w-[84px]' : 'w-[256px]'
        }`}
      >
        <div className="liquid-glass h-full rounded-2xl">
          <SidebarContent />
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        <div className="mx-auto max-w-[1440px]">{children}</div>
      </main>
    </div>
  );
}
