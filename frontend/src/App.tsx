import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { OnboardingGateModal } from './components/auth/OnboardingGateModal';
import { PageTransition } from './components/ui/MotionPrimitives';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import { queryClient } from './lib/queryClient';
import { ApprovalDashboardPage } from './pages/ApprovalDashboardPage';
import { ApprovalsListPage } from './pages/ApprovalsListPage';
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
} from './pages/AuthPages';
import { BillingSettingsPage } from './pages/BillingSettingsPage';
import { DocsPage } from './pages/DocsPage';
import { LandingPage } from './pages/LandingPage';
import { OrganizationCalendarPage } from './pages/OrganizationCalendarPage';
import { OrganizationDashboardPage } from './pages/OrganizationDashboardPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { OrganizationHubPage } from './pages/OrganizationHubPage';
import { OrganizationMetricsPage } from './pages/OrganizationMetricsPage';
import { OrganizationTeamPage } from './pages/OrganizationTeamPage';
import { PricingPage } from './pages/PricingPage';
import { RefundPolicyPage } from './pages/RefundPolicyPage';
import { SubscriptionPolicyPage } from './pages/SubscriptionPolicyPage';
import { TermsOfServicePage } from './pages/TermsOfServicePage';
import {
  OrganizationSettingsPage,
  PersonalSettingsPage,
} from './pages/SettingsPages';

function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoadingAuth } = useAppState();
  if (isLoadingAuth) {
    return (
      <div className="ambient-canvas flex min-h-[100dvh] items-center justify-center text-sm text-[var(--ink-secondary)]">
        Verifying session...
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return (
    <>
      {children}
      <OnboardingGateModal />
    </>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <PageTransition routeKey={location.pathname}>
      <Routes location={location}>
          <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="/terms-of-service" element={<TermsOfServicePage />} />
            <Route path="/terms" element={<Navigate to="/terms-of-service" replace />} />
            <Route path="/subscription-policy" element={<SubscriptionPolicyPage />} />
            <Route path="/refund-policy" element={<RefundPolicyPage />} />
            <Route
              path="/refund-and-cancellation-policy"
              element={<Navigate to="/refund-policy" replace />}
            />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/docs" element={<DocsPage />} />
            <Route
              path="/settings/billing"
              element={
                <RequireAuth>
                  <BillingSettingsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/org"
              element={
                <RequireAuth>
                  <OrganizationHubPage />
                </RequireAuth>
              }
            />
            <Route
              path="/org/:orgId"
              element={
                <RequireAuth>
                  <OrganizationDashboardPage />
                </RequireAuth>
              }
            />
            <Route
              path="/org/:orgId/approvals"
              element={
                <RequireAuth>
                  <ApprovalsListPage />
                </RequireAuth>
              }
            />
            <Route
              path="/org/:orgId/calendar"
              element={
                <RequireAuth>
                  <OrganizationCalendarPage />
                </RequireAuth>
              }
            />
            <Route
              path="/org/:orgId/approvals/:approvalId"
              element={
                <RequireAuth>
                  <ApprovalDashboardPage />
                </RequireAuth>
              }
            />
            <Route
              path="/org/:orgId/team"
              element={
                <RequireAuth>
                  <OrganizationTeamPage />
                </RequireAuth>
              }
            />
            <Route
              path="/org/:orgId/metrics"
              element={
                <RequireAuth>
                  <OrganizationMetricsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/org/:orgId/settings"
              element={
                <RequireAuth>
                  <OrganizationSettingsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/settings"
              element={
                <RequireAuth>
                  <PersonalSettingsPage />
                </RequireAuth>
              }
            />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    </PageTransition>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <AppStateProvider>
          <BrowserRouter>
            <AnimatedRoutes />
          </BrowserRouter>
        </AppStateProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}

export default App;
