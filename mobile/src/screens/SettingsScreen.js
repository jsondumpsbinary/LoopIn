import React, { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  getDefaultServerUrl,
  getServerUrl,
  setCustomServerUrl,
} from '../services/api';
import { disconnectSocket } from '../services/socket';
import {
  getLastOpenedChat,
  getNotificationPreference,
  saveNotificationPreference,
  saveServerUrlOverride,
} from '../storage/storage';
import colors from '../styles/colors';

export default function SettingsScreen({
  navigation,
  currentUser,
  notificationsEnabled,
  onToggleNotifications,
  onServerUrlChanged,
  onLogout,
}) {
  const [permissionStatus, setPermissionStatus] = useState('checking');
  const [lastChat, setLastChat] = useState(null);
  const [serverInput, setServerInput] = useState(getServerUrl());
  const [statusFeedback, setStatusFeedback] = useState('');

  useEffect(() => {
    async function loadSettingsInfo() {
      const [perm, savedLastChat, savedPref] = await Promise.all([
        Notifications.getPermissionsAsync(),
        getLastOpenedChat(),
        getNotificationPreference(),
      ]);

      setPermissionStatus(perm.status || 'undetermined');
      setLastChat(savedLastChat);
      if (typeof savedPref === 'boolean' && savedPref !== notificationsEnabled) {
        onToggleNotifications(savedPref);
      }
    }

    loadSettingsInfo();
  }, []);

  async function handleNotificationSwitch(nextValue) {
    if (nextValue) {
      const perm = await Notifications.getPermissionsAsync();
      if (!perm.granted) {
        const requested = await Notifications.requestPermissionsAsync();
        setPermissionStatus(requested.status);
        if (!requested.granted) {
          Alert.alert(
            'Notification Permission Denied',
            'Enable notifications in your device settings to receive LoopIn message alerts.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open Settings', onPress: () => Linking.openSettings() },
            ]
          );
          return;
        }
      }
    }

    await saveNotificationPreference(nextValue);
    onToggleNotifications(nextValue);
  }

  async function handleRequestPermission() {
    const requested = await Notifications.requestPermissionsAsync();
    setPermissionStatus(requested.status);
    if (!requested.granted && requested.canAskAgain === false) {
      Linking.openSettings();
    }
  }

  // Schedules an immediate local notification so students can demo tap-to-open chat.
  async function handleSendDemoNotification() {
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) {
      const requested = await Notifications.requestPermissionsAsync();
      setPermissionStatus(requested.status);
      if (!requested.granted) {
        Alert.alert(
          'Notifications Disabled',
          'Please allow notification permission first.'
        );
        return;
      }
    }

    const targetChatId = lastChat ? lastChat.chatId : 'chat-1';
    const targetUserName = lastChat ? lastChat.userName : 'Ananya Patel';

    await Notifications.scheduleNotificationAsync({
      content: {
        title: `New message from ${targetUserName}`,
        body: 'Tap this notification to open the conversation in LoopIn!',
        data: {
          chatId: targetChatId,
          userName: targetUserName,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 2,
        ...(Platform.OS === 'android' ? { channelId: 'messages' } : {}),
      },
    });

    setStatusFeedback(
      `Demo local notification scheduled (arrives in 2 seconds for ${targetUserName}).`
    );
  }

  async function handleSaveServerUrl() {
    setCustomServerUrl(serverInput);
    await saveServerUrlOverride(serverInput);
    disconnectSocket();
    if (onServerUrlChanged) onServerUrlChanged();
    setStatusFeedback(`Updated server URL to ${getServerUrl()}`);
  }

  async function handleResetServerUrl() {
    setCustomServerUrl('');
    await saveServerUrlOverride('');
    const defaultUrl = getDefaultServerUrl();
    setServerInput(defaultUrl);
    disconnectSocket();
    if (onServerUrlChanged) onServerUrlChanged();
    setStatusFeedback(`Reset server URL to auto-detected ${defaultUrl}`);
  }

  function confirmLogout() {
    Alert.alert(
      'Log Out',
      'This will clear your saved local session and disconnect real-time messaging.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Out', style: 'destructive', onPress: onLogout },
      ]
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {statusFeedback ? (
        <View style={styles.feedbackBanner}>
          <Text style={styles.feedbackText}>{statusFeedback}</Text>
        </View>
      ) : null}

      {/* Current Logged-In Student */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Logged-In Student</Text>
        <View style={styles.profileRow}>
          <View
            style={[
              styles.avatar,
              { backgroundColor: currentUser.avatarColor || colors.primary },
            ]}
          >
            <Text style={styles.avatarText}>
              {currentUser.avatarInitials || 'ST'}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{currentUser.name}</Text>
            <Text style={styles.profileEmail}>{currentUser.email}</Text>
            <Text style={styles.profileCourse}>{currentUser.course}</Text>
          </View>
        </View>
      </View>

      {/* Notification Preferences */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Notifications (Local Alerts)</Text>
        <View style={styles.settingRow}>
          <View style={styles.settingTextCol}>
            <Text style={styles.settingLabel}>Incoming Message Alerts</Text>
            <Text style={styles.settingSub}>
              {`Device permission: ${permissionStatus}`}
            </Text>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={handleNotificationSwitch}
            trackColor={{ false: '#CBD5E1', true: '#818CF8' }}
            thumbColor={notificationsEnabled ? colors.primary : '#F8FAFC'}
          />
        </View>

        {permissionStatus !== 'granted' ? (
          <Pressable
            onPress={handleRequestPermission}
            style={({ pressed }) => [
              styles.secondaryBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.secondaryBtnText}>Request Notification Permission</Text>
          </Pressable>
        ) : null}

        <Pressable
          onPress={handleSendDemoNotification}
          style={({ pressed }) => [
            styles.secondaryBtn,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.secondaryBtnText}>
            Send Test Local Notification (2s delay)
          </Text>
        </Pressable>
      </View>

      {/* Last-Opened Conversation */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Last-Opened Conversation</Text>
        {lastChat ? (
          <View>
            <Text style={styles.infoText}>
              {`${lastChat.userName} (${lastChat.chatId})`}
            </Text>
            <Pressable
              onPress={() =>
                navigation.navigate('ChatRoom', {
                  chatId: lastChat.chatId,
                  userName: lastChat.userName,
                  isOnline: Boolean(lastChat.isOnline),
                })
              }
              style={({ pressed }) => [
                styles.secondaryBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryBtnText}>Open Last Conversation</Text>
            </Pressable>
          </View>
        ) : (
          <Text style={styles.settingSub}>
            No conversation opened yet in this session.
          </Text>
        )}
      </View>

      {/* Backend Connection */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Backend Server URL</Text>
        <Text style={styles.settingSub}>
          Auto-detected from Expo Go or manually configured for local testing:
        </Text>
        <TextInput
          style={styles.input}
          value={serverInput}
          onChangeText={setServerInput}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="http://192.168.1.10:3001"
          placeholderTextColor={colors.textMuted}
        />
        <View style={styles.buttonRow}>
          <Pressable
            onPress={handleSaveServerUrl}
            style={({ pressed }) => [
              styles.primarySmallBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.primarySmallBtnText}>Save & Reconnect</Text>
          </Pressable>
          <Pressable
            onPress={handleResetServerUrl}
            style={({ pressed }) => [
              styles.outlineSmallBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.outlineSmallBtnText}>Reset Auto</Text>
          </Pressable>
        </View>
      </View>

      {/* About Section */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>About LoopIn</Text>
        <Text style={styles.infoText}>Version: 1.0.0 (Student MVP)</Text>
        <Text style={styles.settingSub}>
          Built with React Native, Expo, React Navigation, AsyncStorage,
          Expo Image Picker, Expo Notifications, Express, and Socket.IO.
        </Text>
        <Text style={[styles.settingSub, { marginTop: 8 }]}>
          Note: Demo messages live in Express server memory and reset when the
          backend restarts. Notifications use Expo local notifications.
        </Text>
      </View>

      {/* Logout Button */}
      <Pressable
        onPress={confirmLogout}
        style={({ pressed }) => [
          styles.logoutBtn,
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.logoutBtnText}>Log Out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
  },
  feedbackBanner: {
    backgroundColor: colors.primaryLight,
    borderColor: '#C7D2FE',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  feedbackText: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarText: {
    color: colors.textOnPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  profileEmail: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  profileCourse: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  settingTextCol: {
    flex: 1,
    marginRight: 10,
  },
  settingLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  settingSub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 3,
    lineHeight: 18,
  },
  infoText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  secondaryBtn: {
    marginTop: 10,
    backgroundColor: colors.primaryLight,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  secondaryBtnText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
    marginTop: 10,
    marginBottom: 10,
  },
  buttonRow: {
    flexDirection: 'row',
  },
  primarySmallBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    marginRight: 8,
  },
  primarySmallBtnText: {
    color: colors.textOnPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  outlineSmallBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  outlineSmallBtnText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  logoutBtn: {
    backgroundColor: colors.error,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  logoutBtnText: {
    color: colors.textOnPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
});
