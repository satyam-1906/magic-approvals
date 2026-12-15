import type { OrganizationMetrics } from '../types/models';
import { apiRequest } from './client';

export const metricsApi = {
  getOrgMetrics: (orgId: string) =>
    apiRequest<OrganizationMetrics>(`/organizations/${orgId}/metrics`),
};
