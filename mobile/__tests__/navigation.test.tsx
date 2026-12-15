import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import MobileDashboardScreen from '../app/(app)/dashboard';
import { useAuthStore } from '../src/store/authStore';

describe('Post-registration dashboard & router render', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    useAuthStore.setState({
      user: {
        id: 'u-1',
        email: 'newuser@college.edu',
        full_name: 'New Student',
        department: 'CSE',
        is_email_verified: false,
      },
      activeOrgId: null,
      isAuthenticated: true,
      isRestoring: false,
    });

    globalThis.fetch = jest.fn(async (url: RequestInfo | URL) => {
      const s = String(url);
      if (s.includes('/organizations/invitations/me')) {
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (s.endsWith('/organizations')) {
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (s.endsWith('/notifications')) {
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (s.endsWith('/users/me')) {
        return new Response(
          JSON.stringify({
            id: 'u-1',
            email: 'newuser@college.edu',
            full_name: 'New Student',
            department: 'CSE',
            is_email_verified: false,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('renders MobileDashboardScreen for a newly registered user with 0 organizations', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { getByText } = render(
      <QueryClientProvider client={qc}>
        <MobileDashboardScreen />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(getByText(/Hello, New Student/)).toBeTruthy();
      expect(getByText('No Organizations Yet')).toBeTruthy();
    });
  });

  it('navigates to /(app)/dashboard via expo-router without blank screen', async () => {
    const { getByText } = renderRouter('./app', {
      initialUrl: '/(app)/dashboard',
    });

    await waitFor(() => {
      expect(getByText(/Hello, New Student/)).toBeTruthy();
    });
  });
});
