// notifications.js
// Handles local notifications using Expo Notifications.
//
// Note: These are LOCAL notifications scheduled on the device when
// an incoming Socket.IO message arrives. Remote push notifications
// (APNs / FCM via Expo Push Service) require a development build and
// device push tokens, which is beyond Expo Go's local demo scope.

import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getNotificationPreference } from '../storage/storage';

// Configure how notifications behave when the app is in the foreground.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Track which chat the user currently has open.
let activeChatId = null;

export function setActiveChatId(chatId) {
  activeChatId = chatId || null;
}

export function getActiveChatId() {
  return activeChatId;
}

// Create the Android notification channel required on Android 8+.
export async function setupNotificationChannel() {
  if (Platform.OS !== 'android') return;

  try {
    await Notifications.setNotificationChannelAsync('messages', {
      name: 'Student Messages',
      importance: Notifications.AndroidImportance.HIGH,
    });
  } catch (error) {
    console.warn('[Notifications] Channel setup failed:', error);
  }
}

// Request notification permissions if not already granted.
export async function requestNotificationPermissions() {
  try {
    await setupNotificationChannel();

    const current = await Notifications.getPermissionsAsync();
    if (current.granted) {
      return true;
    }

    if (current.canAskAgain) {
      const requested = await Notifications.requestPermissionsAsync();
      return Boolean(requested.granted);
    }

    return false;
  } catch (error) {
    console.warn('[Notifications] Permission check failed:', error);
    return false;
  }
}

// Schedule a local notification for an incoming message.
export async function scheduleMessageNotification({
  chatId,
  senderName,
  text,
}) {
  try {
    // 1. Avoid redundant alert only if viewing this chat in the foreground.
    if (AppState.currentState === 'active' && activeChatId === chatId) {
      return;
    }

    // 2. Respect the user's Settings toggle stored in AsyncStorage.
    const enabled = await getNotificationPreference();
    if (!enabled) {
      return;
    }

    // 3. Check OS notification permission before scheduling.
    const { granted } = await Notifications.getPermissionsAsync();
    if (!granted) {
      return;
    }

    // 4. Truncate long previews cleanly.
    const cleanText = typeof text === 'string' ? text.trim() : '';
    const preview = cleanText
      ? cleanText.length > 100
        ? `${cleanText.slice(0, 97)}...`
        : cleanText
      : 'Sent a photo attachment';

    await Notifications.scheduleNotificationAsync({
      content: {
        title: senderName || 'New Message',
        body: preview,
        data: {
          chatId,
          userName: senderName || 'Student',
        },
      },
      trigger: Platform.OS === 'android' ? { channelId: 'messages' } : null,
    });
  } catch (error) {
    console.warn('[Notifications] Failed to schedule notification:', error);
  }
}