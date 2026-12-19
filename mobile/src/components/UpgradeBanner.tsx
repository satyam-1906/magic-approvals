import { Alert, Linking } from 'react-native';
import { ApiError } from '../api/client';
import type { SubscriptionLimitDetail } from '../types/models';

export const WEB_PRICING_URL = 'https://www.magicapprovals.in/pricing';
export const WEB_BILLING_URL = 'https://www.magicapprovals.in/settings/billing';

export function parseSubscriptionLimitError(
  err: unknown
): SubscriptionLimitDetail | null {
  if (
    err instanceof ApiError &&
    err.detailObj &&
    (err.detailObj as Record<string, unknown>).code === 'SUBSCRIPTION_LIMIT_REACHED'
  ) {
    return err.detailObj as unknown as SubscriptionLimitDetail;
  }
  return null;
}

export function showSubscriptionUpgradeAlert(limitError: SubscriptionLimitDetail) {
  Alert.alert(
    'Plan Limit Reached',
    `${limitError.message}\n\nUpgrade your subscription on the web billing portal to increase capacity.`,
    [
      { text: 'Dismiss', style: 'cancel' },
      {
        text: 'View Plans',
        onPress: () => void Linking.openURL(WEB_PRICING_URL),
      },
    ]
  );
}
