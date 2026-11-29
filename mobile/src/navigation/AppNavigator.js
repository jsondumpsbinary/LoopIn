import React, { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Notifications from 'expo-notifications';

import LoadingIndicator from '../components/LoadingIndicator';
import ChatListScreen from '../screens/ChatListScreen';
import ChatRoomScreen from '../screens/ChatRoomScreen';
import LoginScreen from '../screens/LoginScreen';
import SettingsScreen from '../screens/SettingsScreen';
import { setCustomServerUrl } from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';
import {
  clearUserSession,
  getNotificationPreference,
  getServerUrlOverride,
  getUserSession,
} from '../storage/storage';
import colors from '../styles/colors';

// Configure how local notifications appear when the app is in the foreground.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const Stack = createNativeStackNavigator();
export const navigationRef = createNavigationContainerRef();

export default function AppNavigator() {
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [socketStatus, setSocketStatus] = useState('disconnected');
  const [socketVersion, setSocketVersion] = useState(0);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [foregroundRefreshTick, setForegroundRefreshTick] = useState(0);

  const activeChatIdRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);
  const notificationsEnabledRef = useRef(true);
  const notifiedMessageIdsRef = useRef(new Set());
  const pendingNotificationRef = useRef(null);

  useEffect(() => {
    notificationsEnabledRef.current = notificationsEnabled;
  }, [notificationsEnabled]);

  function handleActiveChatChange(chatId) {
    activeChatIdRef.current = chatId;
  }

  function navigateFromNotificationData(data) {
    if (!data || !data.chatId) return;

    const params = {
      chatId: data.chatId,
      userName: data.userName || 'Student',
      isOnline: true,
    };

    if (currentUser && navigationRef.isReady()) {
      navigationRef.navigate('ChatRoom', params);
    } else {
      pendingNotificationRef.current = params;
    }
  }

  // 1. Restore session, server URL override, and notification preference on launch.
  useEffect(() => {
    async function bootstrapApp() {
      try {
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('messages', {
            name: 'Student Messages',
            importance: Notifications.AndroidImportance.HIGH,
          });
        }

        const [savedServerUrl, savedUser, savedNotificationPref] =
          await Promise.all([
            getServerUrlOverride(),
            getUserSession(),
            getNotificationPreference(),
          ]);

        if (savedServerUrl) {
          setCustomServerUrl(savedServerUrl);
        }

        setNotificationsEnabled(savedNotificationPref);
        setCurrentUser(savedUser);

        // Handle cold-start notification tap if app was opened from a notification.
        const lastResponse =
          await Notifications.getLastNotificationResponseAsync();
        if (lastResponse && lastResponse.notification) {
          const data = lastResponse.notification.request.content.data;
          if (data && data.chatId) {
            pendingNotificationRef.current = {
              chatId: data.chatId,
              userName: data.userName || 'Student',
              isOnline: true,
            };
          }
        }
      } catch (error) {
        console.warn('Bootstrap error:', error);
      } finally {
        setIsCheckingSession(false);
      }
    }

    bootstrapApp();
  }, []);

  // Open any queued notification target once user session & navigator are ready.
  useEffect(() => {
    if (
      currentUser &&
      pendingNotificationRef.current &&
      navigationRef.isReady()
    ) {
      const target = pendingNotificationRef.current;
      pendingNotificationRef.current = null;
      navigationRef.navigate('ChatRoom', target);
    }
  }, [currentUser, isCheckingSession]);

  // 2. Listen for notification taps while app is running or backgrounded.
  useEffect(() => {
    const subscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response?.notification?.request?.content?.data;
        navigateFromNotificationData(data);
      });

    return () => {
      subscription.remove();
    };
  }, [currentUser]);

  // 3. Request notification permission when user logs in (only if still undetermined).
  useEffect(() => {
    if (!currentUser) return;

    async function checkNotificationPermission() {
      try {
        const current = await Notifications.getPermissionsAsync();
        if (!current.granted && current.canAskAgain) {
          await Notifications.requestPermissionsAsync();
        }
      } catch (error) {
        console.warn('Notification permission check failed:', error);
      }
    }

    checkNotificationPermission();
  }, [currentUser]);

  // 4. Manage Socket.IO lifecycle & incoming message local notifications.
  useEffect(() => {
    if (!currentUser) {
      disconnectSocket();
      setSocketStatus('disconnected');
      return undefined;
    }

    setSocketStatus('connecting');
    const socket = connectSocket();
    if (!socket) {
      setSocketStatus('disconnected');
      return undefined;
    }

    function handleConnect() {
      setSocketStatus('connected');
    }

    function handleDisconnect() {
      setSocketStatus('disconnected');
    }

    function handleConnectError() {
      setSocketStatus('disconnected');
    }

    async function handleChatUpdated(payload) {
      if (!payload || payload.userId !== currentUser.id || !payload.message) {
        return;
      }

      const incomingMsg = payload.message;

      // Never notify for messages sent by the current user.
      if (incomingMsg.senderId === currentUser.id) {
        return;
      }

      // Avoid showing a duplicate alert when already viewing this chat in the foreground.
      const isViewingThisChat =
        appStateRef.current === 'active' &&
        activeChatIdRef.current === incomingMsg.chatId;
      if (isViewingThisChat) {
        return;
      }

      if (!notificationsEnabledRef.current) {
        return;
      }

      if (notifiedMessageIdsRef.current.has(incomingMsg.id)) {
        return;
      }
      notifiedMessageIdsRef.current.add(incomingMsg.id);

      try {
        const perm = await Notifications.getPermissionsAsync();
        if (!perm.granted) return;

        const senderName =
          incomingMsg.senderName ||
          (payload.chat && payload.chat.participantName) ||
          'New Message';
        const preview = incomingMsg.text
          ? incomingMsg.text.slice(0, 100)
          : 'Sent a photo attachment';

        await Notifications.scheduleNotificationAsync({
          content: {
            title: senderName,
            body: preview,
            data: {
              chatId: incomingMsg.chatId,
              userName: senderName,
            },
          },
          trigger: Platform.OS === 'android' ? { channelId: 'messages' } : null,
        });
      } catch (error) {
        console.warn('Failed to schedule local notification:', error);
      }
    }

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('chat_updated', handleChatUpdated);

    if (socket.connected) {
      setSocketStatus('connected');
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('chat_updated', handleChatUpdated);
    };
  }, [currentUser, socketVersion]);

  // 5. Handle AppState transitions (background <-> foreground).
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      const previousState = appStateRef.current;
      appStateRef.current = nextAppState;

      if (
        previousState.match(/inactive|background/) &&
        nextAppState === 'active' &&
        currentUser
      ) {
        const socket = connectSocket();
        if (!socket) {
          setSocketStatus('disconnected');
        } else if (socket.connected) {
          setSocketStatus('connected');
        } else {
          setSocketStatus('connecting');
        }
        // Trigger screens to refresh data from Express API after returning from background.
        setForegroundRefreshTick((prev) => prev + 1);
      }
    });

    return () => {
      subscription.remove();
    };
  }, [currentUser]);

  async function handleLogout() {
    disconnectSocket();
    setSocketStatus('disconnected');
    activeChatIdRef.current = null;
    await clearUserSession();
    setCurrentUser(null);
  }

  if (isCheckingSession) {
    return <LoadingIndicator message="Restoring your LoopIn session..." fullScreen />;
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => {
        if (currentUser && pendingNotificationRef.current) {
          const target = pendingNotificationRef.current;
          pendingNotificationRef.current = null;
          navigationRef.navigate('ChatRoom', target);
        }
      }}
    >
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.primaryDark },
          headerTintColor: colors.textOnPrimary,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {currentUser ? (
          <>
            <Stack.Screen
              name="ChatList"
              options={{ title: 'LoopIn Chats' }}
            >
              {(props) => (
                <ChatListScreen
                  {...props}
                  currentUser={currentUser}
                  socketStatus={socketStatus}
                  socketVersion={socketVersion}
                  foregroundRefreshTick={foregroundRefreshTick}
                />
              )}
            </Stack.Screen>

            <Stack.Screen
              name="ChatRoom"
              options={({ route }) => ({
                title: route.params?.userName || 'Chat Room',
              })}
            >
              {(props) => (
                <ChatRoomScreen
                  {...props}
                  currentUser={currentUser}
                  socketStatus={socketStatus}
                  socketVersion={socketVersion}
                  foregroundRefreshTick={foregroundRefreshTick}
                  onActiveChatChange={handleActiveChatChange}
                />
              )}
            </Stack.Screen>

            <Stack.Screen
              name="Settings"
              options={{ title: 'Settings' }}
            >
              {(props) => (
                <SettingsScreen
                  {...props}
                  currentUser={currentUser}
                  notificationsEnabled={notificationsEnabled}
                  onToggleNotifications={setNotificationsEnabled}
                  onServerUrlChanged={() => setSocketVersion((prev) => prev + 1)}
                  onLogout={handleLogout}
                />
              )}
            </Stack.Screen>
          </>
        ) : (
          <Stack.Screen
            name="Login"
            options={{ headerShown: false }}
          >
            {(props) => (
              <LoginScreen
                {...props}
                onLoginSuccess={(user) => setCurrentUser(user)}
              />
            )}
          </Stack.Screen>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
