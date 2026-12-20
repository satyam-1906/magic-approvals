import { QueryClient } from '@tanstack/react-query';
import { api } from './api';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function prefetchOrgWorkspace(orgId: string) {
  if (!orgId) return;
  void queryClient.prefetchQuery({
    queryKey: ['org', orgId],
    queryFn: () => api.organizations.get(orgId),
  });
  void queryClient.prefetchQuery({
    queryKey: ['org-approvals', orgId, '', 'all', 'updated_desc'],
    queryFn: () =>
      api.approvals.list(orgId, {
        search: undefined,
        status: 'all',
        sort: 'updated_desc',
      }),
  });
  void queryClient.prefetchQuery({
    queryKey: ['org-categories', orgId],
    queryFn: () => api.organizations.listApprovalCategories(orgId),
  });
}

export function prefetchApprovalDetail(approvalId: string) {
  if (!approvalId) return;
  void queryClient.prefetchQuery({
    queryKey: ['approval', approvalId],
    queryFn: () => api.approvals.get(approvalId),
  });
}
