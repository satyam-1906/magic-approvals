import * as SecureStore from 'expo-secure-store';
import { getSecureTokens, useAuthStore } from '../src/store/authStore';

const mockUser = {
  id: 'u-1',
  email: 'student@college.edu',
  full_name: 'Aarav Sharma',
  department: 'Computer Science',
  is_email_verified: true,
};

describe('authStore & SecureStore token management', () => {
  beforeEach(() => {
    (SecureStore as unknown as { __resetMockStore: () => void }).__resetMockStore();
    useAuthStore.setState({
      user: null,
      activeOrgId: null,
      isAuthenticated: false,
      isRestoring: false,
    });
  });

  it('stores access and refresh tokens securely in Expo SecureStore on setSession', async () => {
    await useAuthStore.getState().setSession('access-123', 'refresh-456', mockUser);

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.user?.email).toBe('student@college.edu');

    const tokens = await getSecureTokens();
    expect(tokens.accessToken).toBe('access-123');
    expect(tokens.refreshToken).toBe('refresh-456');
  });

  it('persists active organization ID securely', async () => {
    useAuthStore.getState().setActiveOrgId('org-99');
    expect(useAuthStore.getState().activeOrgId).toBe('org-99');
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('ma_active_org_id', 'org-99');
  });

  it('clears tokens and resets auth state on clearSession', async () => {
    await useAuthStore.getState().setSession('access-123', 'refresh-456', mockUser);
    await useAuthStore.getState().clearSession();

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.user).toBeNull();
    const tokens = await getSecureTokens();
    expect(tokens.accessToken).toBeNull();
    expect(tokens.refreshToken).toBeNull();
  });
});
