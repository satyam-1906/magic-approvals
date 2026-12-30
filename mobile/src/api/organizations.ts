import type {
  AccessCatalogResponse,
  AccessCategory,
  ApprovalCategory,
  Organization,
  OrganizationInvitation,
  OrganizationMember,
  OrganizationSettings,
} from '../types/models';
import { apiRequest } from './client';

export const organizationsApi = {
  list: () => apiRequest<Organization[]>('/organizations'),
  get: (orgId: string) => apiRequest<Organization>(`/organizations/${orgId}`),
  create: (body: {
    name: string;
    org_type: string;
    description: string;
    institution?: string;
  }) =>
    apiRequest<Organization>('/organizations', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (orgId: string, body: Record<string, unknown>) =>
    apiRequest<Organization>(`/organizations/${orgId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  delete: (orgId: string) =>
    apiRequest<void>(`/organizations/${orgId}`, { method: 'DELETE' }),
  getSettings: (orgId: string) =>
    apiRequest<OrganizationSettings>(`/organizations/${orgId}/settings`),
  updateSettings: (orgId: string, body: Partial<OrganizationSettings>) =>
    apiRequest<OrganizationSettings>(`/organizations/${orgId}/settings`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  listMembers: (orgId: string) =>
    apiRequest<OrganizationMember[]>(`/organizations/${orgId}/members`),
  removeMember: (orgId: string, memberId: string) =>
    apiRequest<void>(`/organizations/${orgId}/members/${memberId}`, {
      method: 'DELETE',
    }),
  getAccessCatalog: (orgId: string) =>
    apiRequest<AccessCatalogResponse>(`/organizations/${orgId}/access-categories`),
  createAccessCategory: (
    orgId: string,
    body: { name: string; description: string; permissions: string[] }
  ) =>
    apiRequest<AccessCategory>(`/organizations/${orgId}/access-categories`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listInvitations: (orgId: string) =>
    apiRequest<OrganizationInvitation[]>(`/organizations/${orgId}/invitations`),
  invite: (
    orgId: string,
    body: {
      email: string;
      role: string;
      access_category: string;
      permissions?: string[];
      department: string;
      save_as_category?: boolean;
      category_name?: string;
      category_description?: string;
    }
  ) =>
    apiRequest<OrganizationInvitation>(`/organizations/${orgId}/invitations`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  inviteBulk: (
    orgId: string,
    body: {
      emails: string[];
      role: string;
      access_category: string;
      permissions?: string[];
      department: string;
      save_as_category?: boolean;
      category_name?: string;
      category_description?: string;
    }
  ) =>
    apiRequest<OrganizationInvitation[]>(`/organizations/${orgId}/invitations/bulk`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listApprovalCategories: (orgId: string) =>
    apiRequest<ApprovalCategory[]>(`/organizations/${orgId}/approval-categories`),
  createApprovalCategory: (
    orgId: string,
    body: {
      name: string;
      layers: { layer_name: string; approver_user_id: string }[];
      post_event_report_required?: boolean;
      post_event_layers?: { layer_name: string; approver_user_id: string }[];
      post_event_reviewer_user_id?: string | null;
    }
  ) =>
    apiRequest<ApprovalCategory>(`/organizations/${orgId}/approval-categories`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  deleteApprovalCategory: (orgId: string, categoryId: string) =>
    apiRequest<void>(`/organizations/${orgId}/approval-categories/${categoryId}`, {
      method: 'DELETE',
    }),
  listMyInvitations: () =>
    apiRequest<OrganizationInvitation[]>('/organizations/invitations/me'),
  respondToInvitation: (invitationId: string, action: 'accept' | 'reject') =>
    apiRequest<{ status: string; organization: Organization | null }>(
      `/organizations/invitations/${invitationId}/respond`,
      { method: 'POST', body: JSON.stringify({ action }) }
    ),
  acceptInvitation: (token: string) =>
    apiRequest<Organization>(`/organizations/invitations/${token}/accept`, {
      method: 'POST',
    }),
};
