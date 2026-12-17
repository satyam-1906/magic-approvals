import * as Notifications from 'expo-notifications';
import { AppState } from 'react-native';
import { configureNotificationHandler } from '../src/services/pushNotifications';

describe('Push notification foreground suppression', () => {
  it('suppresses push banners when app is active in foreground and shows them in background/recents', async () => {
    configureNotificationHandler();
    const call = (Notifications.setNotificationHandler as jest.Mock).mock.calls[0][0];

    AppState.currentState = 'active';
    const fgResult = await call.handleNotification();
    expect(fgResult).toEqual({
      shouldShowAlert: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    });

    AppState.currentState = 'background';
    const bgResult = await call.handleNotification();
    expect(bgResult).toEqual({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    });
  });
});
