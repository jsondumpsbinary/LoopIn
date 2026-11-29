// App.js
// The root of the LoopIn app.
// Establishes the Socket.IO connection when the app starts,
// schedules local notifications for incoming messages,
// and navigates to the relevant chat when a notification is tapped.

import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import AppNavigator, { navigationRef } from './src/navigation/AppNavigator';
import { connectSocket } from './src/services/socket';
import { scheduleMessageNotification } from './src/services/notifications';
import { getUserSession } from './src/storage/storage';

export default function App() {
  useEffect(() => {
    // 1. Connect to the Socket.IO server when the app loads
    const socket = connectSocket();

    // 2. Listen for incoming message alerts to trigger local notifications
    async function handleIncomingAlert(data) {
      const session = await getUserSession();
      // Only notify if logged in and message is from someone else
      if (session && data.senderId !== session.id) {
        await scheduleMessageNotification({
          chatId: data.chatId,
          senderName: data.senderName,
          text: data.text,
        });
      }
    }

    if (socket) {
      socket.on('incomingMessageAlert', handleIncomingAlert);
    }

    // 3. Handle tapping a notification — navigate to the relevant ChatRoom
    const notificationSub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data;
        if (data && data.chatId && navigationRef.isReady()) {
          navigationRef.navigate('ChatRoom', {
            chatId: data.chatId,
            userName: data.userName || 'Chat',
          });
        }
      }
    );

    // Clean up listeners when App unmounts
    return () => {
      if (socket) {
        socket.off('incomingMessageAlert', handleIncomingAlert);
      }
      notificationSub.remove();
    };
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <AppNavigator />
    </>
  );
}
