import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import type { User } from '../types/models';

const ACCESS_TOKEN_KEY = 'ma_access_token';
const REFRESH_TOKEN_KEY = 'ma_refresh_token';
const ACTIVE_ORG_KEY = 'ma_active_org_id';

export async function getSecureTokens(): Promise<{
  accessToken: string | null;
  refreshToken: string | null;
}> {
  const [accessToken, refreshToken] = await Promise.all([
    SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
  ]);
  return { accessToken, refreshToken };
}

export async function saveSecureTokens(
  accessToken: string,
  refreshToken: string
): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken),
    SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken),
  ]);
}

export async function clearSecureTokens(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
  ]);
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isRestoring: boolean;
  activeOrgId: string | null;
  setUser: (user: User | null) => void;
  setSession: (accessToken: string, refreshToken: string, user: User) => Promise<void>;
  clearSession: () => Promise<void>;
  setRestoring: (val: boolean) => void;
  setActiveOrgId: (orgId: string | null) => void;
  loadSavedOrgId: () => Promise<string | null>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isRestoring: true,
  activeOrgId: null,

  setUser: (user) => set({ user, isAuthenticated: Boolean(user) }),

  setSession: async (accessToken, refreshToken, user) => {
    await saveSecureTokens(accessToken, refreshToken);
    set({ user, isAuthenticated: true, isRestoring: false });
  },

  clearSession: async () => {
    await clearSecureTokens();
    await SecureStore.deleteItemAsync(ACTIVE_ORG_KEY);
    set({ user: null, isAuthenticated: false, isRestoring: false, activeOrgId: null });
  },

  setRestoring: (isRestoring) => set({ isRestoring }),

  setActiveOrgId: (orgId) => {
    set({ activeOrgId: orgId });
    if (orgId) {
      void SecureStore.setItemAsync(ACTIVE_ORG_KEY, orgId);
    } else {
      void SecureStore.deleteItemAsync(ACTIVE_ORG_KEY);
    }
  },

  loadSavedOrgId: async () => {
    const saved = await SecureStore.getItemAsync(ACTIVE_ORG_KEY);
    if (saved) set({ activeOrgId: saved });
    return saved;
  },
}));
