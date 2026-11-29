// notifications.js
// Handles local notifications using Expo Notifications.
//
// Note: These are LOCAL notifications scheduled on the device when
// an incoming Socket.IO message arrives. Remote push notifications
// (APNs / FCM via Expo Push Service) require a development build and
// device push tokens, which is beyond Expo Go's local demo scope.

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getNotificationsEnabled } from '../storage/storage';

// Configure how notifications behave when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Track which chat the user currently has open in the foreground
let activeChatId = null;

function setActiveChatId(chatId) {
  activeChatId = chatId;
}

function getActiveChatId() {
  return activeChatId;
}

// Request notification permissions from the user
async function requestNotificationPermissions() {
  try {
    // On Android 8+, we need a notification channel
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('messages', {
        name: 'Messages',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('[Notifications] Permission denied by user');
      return false;
    }

    console.log('[Notifications] Permission granted');
    return true;
  } catch (error) {
    console.error('[Notifications] Permission error:', error);
    return false;
  }
}

// Schedule a local notification for an incoming message
async function scheduleMessageNotification({ chatId, senderName, text }) {
  try {
    // 1. Avoid redundant notification if the user is already viewing this chat
    if (activeChatId === chatId) {
      return;
    }

    // 2. Check if the user disabled notifications in Settings
    const enabled = await getNotificationsEnabled();
    if (!enabled) {
      return;
    }

    // 3. Check permission before scheduling
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      return;
    }

    // 4. Truncate long message previews
    const preview =
      text && text.length > 60 ? text.substring(0, 57) + '...' : text || 'New message';

    await Notifications.scheduleNotificationAsync({
      content: {
        title: senderName || 'New Message',
        body: preview,
        data: { chatId, userName: senderName || 'Chat' },
      },
      trigger: null, // Show immediately
    });
  } catch (error) {
    console.error('[Notifications] Failed to schedule notification:', error);
  }
}

export {
  setActiveChatId,
  getActiveChatId,
  requestNotificationPermissions,
  scheduleMessageNotification,
};
