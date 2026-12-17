import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { AppState, Platform } from 'react-native';
import { notificationsApi } from '../api/notifications';

const PUSH_TOKEN_KEY = 'ma_expo_push_token';

export interface PushRegistrationStatus {
  token: string | null;
  status: 'registered' | 'permission_denied' | 'fcm_not_configured' | 'error';
  message: string;
}

let lastPushStatus: PushRegistrationStatus = {
  token: null,
  status: 'error',
  message: 'Push notifications have not been initialized yet.',
};

export function getLastPushStatus(): PushRegistrationStatus {
  return lastPushStatus;
}

/**
 * Only display push notifications when the app is NOT actively in use
 * (e.g., backgrounded, in recents, or closed).
 */
export function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => {
      const isForegroundActive = AppState.currentState === 'active';
      if (isForegroundActive) {
        return {
          shouldShowAlert: false,
          shouldPlaySound: false,
          shouldSetBadge: false,
        };
      }
      return {
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      };
    },
  });
}

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Magic Approvals',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#3457D5',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      lastPushStatus = {
        token: null,
        status: 'permission_denied',
        message: 'Notification permission is denied in Android/iOS settings.',
      };
      return null;
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId;
    const tokenRes = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    const token = tokenRes.data;
    if (token) {
      await SecureStore.setItemAsync(PUSH_TOKEN_KEY, token);
      await notificationsApi.registerDeviceToken(token, Platform.OS);
      lastPushStatus = {
        token,
        status: 'registered',
        message: 'Device registered for background push notifications.',
      };
    }
    return token;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isFcmMissing =
      msg.toLowerCase().includes('firebase') ||
      msg.toLowerCase().includes('fcm') ||
      msg.toLowerCase().includes('google-services');
    lastPushStatus = {
      token: null,
      status: isFcmMissing ? 'fcm_not_configured' : 'error',
      message: isFcmMissing
        ? 'Firebase/FCM is not configured for this standalone Android build (add google-services.json).'
        : `Push registration failed: ${msg}`,
    };
    return null;
  }
}

export async function unregisterPushTokenAsync(): Promise<void> {
  try {
    const token = await SecureStore.getItemAsync(PUSH_TOKEN_KEY);
    if (token) {
      await notificationsApi.unregisterDeviceToken(token, Platform.OS).catch(() => undefined);
      await SecureStore.deleteItemAsync(PUSH_TOKEN_KEY);
    }
    lastPushStatus = {
      token: null,
      status: 'error',
      message: 'Signed out.',
    };
  } catch {
    // ignore cleanup errors
  }
}
