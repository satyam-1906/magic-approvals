import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  api,
  clearStoredTokens,
  getStoredTokens,
  setStoredTokens,
} from '../lib/api';
import { queryClient } from '../lib/queryClient';
import type { Organization, PersonalSettings, User } from '../types/models';

interface AppContextValue {
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  user: User | null;
  organizations: Organization[];
  orgsLoading: boolean;
  orgsError: string | null;
  personalSettings: PersonalSettings;
  setSession: (accessToken: string, refreshToken: string, user: User) => void;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  refreshOrganizations: () => Promise<void>;
  logout: () => Promise<void>;
  updatePersonalSettings: (patch: Partial<PersonalSettings>) => void;
}

const SETTINGS_KEY = 'ma_personal_settings_v1';
const SHELL_CACHE_KEY = 'ma_session_shell_v1';

interface ShellCache {
  user: User;
  organizations: Organization[];
}

function loadShellCache(): ShellCache | null {
  try {
    const raw = sessionStorage.getItem(SHELL_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ShellCache;
    return parsed?.user?.id ? parsed : null;
  } catch {
    return null;
  }
}

function saveShellCache(user: User, organizations: Organization[]) {
  try {
    sessionStorage.setItem(SHELL_CACHE_KEY, JSON.stringify({ user, organizations }));
  } catch {
    // ignore storage errors
  }
}

function clearShellCache() {
  try {
    sessionStorage.removeItem(SHELL_CACHE_KEY);
  } catch {
    // ignore storage errors
  }
}

const DEFAULT_SETTINGS: PersonalSettings = {
  theme: 'light',
  inAppDecisions: true,
};

function loadSettings(): PersonalSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

const AppStateContext = createContext<AppContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const cachedShell = loadShellCache();
  const [user, setUser] = useState<User | null>(() => cachedShell?.user ?? null);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(() => !cachedShell?.user);
  const [organizations, setOrganizations] = useState<Organization[]>(
    () => cachedShell?.organizations ?? []
  );
  const [orgsLoading, setOrgsLoading] = useState(false);
  const [orgsError, setOrgsError] = useState<string | null>(null);
  const [personalSettings, setPersonalSettings] = useState<PersonalSettings>(() =>
    loadSettings()
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', personalSettings.theme);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(personalSettings));
    } catch {
      // ignore storage errors
    }
  }, [personalSettings]);

  const refreshOrganizations = useCallback(async () => {
    setOrgsLoading(true);
    setOrgsError(null);
    try {
      const list = await api.organizations.list();
      setOrganizations(list);
      queryClient.setQueryData(['organizations'], list);
    } catch (err) {
      setOrgsError(
        err instanceof Error ? err.message : 'Failed to load organizations.'
      );
    } finally {
      setOrgsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // Fetch user + organizations in parallel when returning or holding tokens
        const { access, refresh } = getStoredTokens();
        if (access || refresh || loadShellCache()) {
          const [me, orgList] = await Promise.all([
            api.users.getMe(),
            api.organizations.list().catch(() => [] as Organization[]),
          ]);
          if (!cancelled) {
            setUser(me);
            setOrganizations(orgList);
            queryClient.setQueryData(['organizations'], orgList);
            saveShellCache(me, orgList);
          }
        } else {
          // Probe HttpOnly 30-day cookie session on cold browser start
          const me = await api.users.getMe();
          if (!cancelled) {
            setUser(me);
            const orgList = await api.organizations.list().catch(() => [] as Organization[]);
            if (!cancelled) {
              setOrganizations(orgList);
              queryClient.setQueryData(['organizations'], orgList);
              saveShellCache(me, orgList);
            }
          }
        }
      } catch {
        clearStoredTokens();
        clearShellCache();
        if (!cancelled) {
          setUser(null);
          setOrganizations([]);
        }
      } finally {
        if (!cancelled) setIsLoadingAuth(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setSession = (accessToken: string, refreshToken: string, nextUser: User) => {
    setStoredTokens(accessToken, refreshToken);
    setUser(nextUser);
    saveShellCache(nextUser, organizations);
    void refreshOrganizations();
  };

  const logout = async () => {
    const { refresh } = getStoredTokens();
    try {
      await api.auth.logout(refresh);
    } catch {
      // ignore network error during logout
    } finally {
      clearStoredTokens();
      clearShellCache();
      queryClient.clear();
      setUser(null);
      setOrganizations([]);
    }
  };

  const updatePersonalSettings = (patch: Partial<PersonalSettings>) => {
    setPersonalSettings((prev) => ({ ...prev, ...patch }));
  };

  return (
    <AppStateContext.Provider
      value={{
        isAuthenticated: Boolean(user),
        isLoadingAuth,
        user,
        organizations,
        orgsLoading,
        orgsError,
        personalSettings,
        setSession,
        setUser,
        refreshOrganizations,
        logout,
        updatePersonalSettings,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
}
