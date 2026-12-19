import type { AccountUsage, SubscriptionPlan, UserSubscription } from '../types/models';
import { apiRequest } from './client';

export const subscriptionsApi = {
  listPlans: () => apiRequest<SubscriptionPlan[]>('/subscriptions/plans'),
  getMe: () => apiRequest<UserSubscription>('/subscriptions/me'),
  getUsage: () => apiRequest<AccountUsage>('/subscriptions/usage'),
};
