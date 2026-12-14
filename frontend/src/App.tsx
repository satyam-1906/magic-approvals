import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AppStateProvider } from './context/AppStateContext';
import { ApprovalDashboardPage } from './pages/ApprovalDashboardPage';
import { ApprovalsListPage } from './pages/ApprovalsListPage';
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
} from './pages/AuthPages';
import { LandingPage } from './pages/LandingPage';
import { OrganizationDashboardPage } from './pages/OrganizationDashboardPage';
import { OrganizationHubPage } from './pages/OrganizationHubPage';
import { OrganizationMetricsPage } from './pages/OrganizationMetricsPage';
import { OrganizationTeamPage } from './pages/OrganizationTeamPage';
import {
  OrganizationSettingsPage,
  PersonalSettingsPage,
} from './pages/SettingsPages';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppStateProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/org" element={<OrganizationHubPage />} />
            <Route path="/org/:orgId" element={<OrganizationDashboardPage />} />
            <Route
              path="/org/:orgId/approvals"
              element={<ApprovalsListPage />}
            />
            <Route
              path="/org/:orgId/approvals/:approvalId"
              element={<ApprovalDashboardPage />}
            />
            <Route
              path="/org/:orgId/team"
              element={<OrganizationTeamPage />}
            />
            <Route
              path="/org/:orgId/metrics"
              element={<OrganizationMetricsPage />}
            />
            <Route
              path="/org/:orgId/settings"
              element={<OrganizationSettingsPage />}
            />
            <Route path="/settings" element={<PersonalSettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AppStateProvider>
    </MotionConfig>
  );
}

export default App;
