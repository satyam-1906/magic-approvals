import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  api,
  clearStoredTokens,
  getStoredTokens,
  setStoredTokens,
} from '../lib/api';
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
  const [user, setUser] = useState<User | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(() =>
    Boolean(getStoredTokens().access)
  );
  const [organizations, setOrganizations] = useState<Organization[]>([]);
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
    } catch (err) {
      setOrgsError(
        err instanceof Error ? err.message : 'Failed to load organizations.'
      );
    } finally {
      setOrgsLoading(false);
    }
  }, []);

  useEffect(() => {
    const { access } = getStoredTokens();
    if (!access) {
      setIsLoadingAuth(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const me = await api.users.getMe();
        if (!cancelled) {
          setUser(me);
          await refreshOrganizations();
        }
      } catch {
        clearStoredTokens();
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setIsLoadingAuth(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshOrganizations]);

  const setSession = (accessToken: string, refreshToken: string, nextUser: User) => {
    setStoredTokens(accessToken, refreshToken);
    setUser(nextUser);
    void refreshOrganizations();
  };

  const logout = async () => {
    const { refresh } = getStoredTokens();
    try {
      if (refresh) await api.auth.logout(refresh);
    } catch {
      // ignore network error during logout
    } finally {
      clearStoredTokens();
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
