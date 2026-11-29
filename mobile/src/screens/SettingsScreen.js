// SettingsScreen.js
// Displays the logged-in user info, notification preference,
// last-opened chat info, About section, and Logout button.

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Switch,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import colors from '../styles/colors';
import {
  getUserSession,
  clearUserSession,
  getLastChat,
  getNotificationsEnabled,
  saveNotificationsEnabled,
} from '../storage/storage';
import { disconnectSocket } from '../services/socket';

export default function SettingsScreen({ navigation }) {
  const [user, setUser] = useState(null);
  const [lastChat, setLastChat] = useState(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  useEffect(() => {
    loadSettingsData();
  }, []);

  async function loadSettingsData() {
    const savedUser = await getUserSession();
    const savedChat = await getLastChat();
    const notifPref = await getNotificationsEnabled();

    setUser(savedUser);
    setLastChat(savedChat);
    setNotificationsEnabled(notifPref);
  }

  async function handleToggleNotifications(newValue) {
    setNotificationsEnabled(newValue);
    await saveNotificationsEnabled(newValue);
  }

  function handleLogout() {
    Alert.alert('Log Out', 'Are you sure you want to log out of LoopIn?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          // 1. Disconnect the Socket.IO connection
          disconnectSocket();
          // 2. Clear the saved user session from AsyncStorage
          await clearUserSession();
          // 3. Reset navigation stack so the user cannot press Back to return
          navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
          });
        },
      },
    ]);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Account Section */}
      <Text style={styles.sectionTitle}>Account</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>Name</Text>
          <Text style={styles.value}>{user ? user.name : 'Demo Student'}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.row}>
          <Text style={styles.label}>Email</Text>
          <Text style={styles.value}>{user ? user.email : 'student@loopin.com'}</Text>
        </View>
      </View>

      {/* Preferences Section */}
      <Text style={styles.sectionTitle}>Preferences</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.prefText}>
            <Text style={styles.label}>Message Notifications</Text>
            <Text style={styles.subLabel}>Show local alerts for new messages</Text>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={handleToggleNotifications}
            trackColor={{ false: colors.offline, true: colors.primaryLight }}
            thumbColor={colors.white}
          />
        </View>
      </View>

      {/* Activity Section */}
      <Text style={styles.sectionTitle}>Activity</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>Last Opened Chat</Text>
          <Text style={styles.value}>
            {lastChat ? lastChat.userName : 'None yet'}
          </Text>
        </View>
      </View>

      {/* About Section */}
      <Text style={styles.sectionTitle}>About</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>Application</Text>
          <Text style={styles.value}>LoopIn</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.row}>
          <Text style={styles.label}>Version</Text>
          <Text style={styles.value}>1.0.0</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.aboutBox}>
          <Text style={styles.aboutText}>
            Student messaging MVP built with React Native (Expo), Express, and Socket.IO.
          </Text>
        </View>
      </View>

      {/* Logout Button */}
      <Pressable
        style={({ pressed }) => [
          styles.logoutButton,
          pressed && styles.logoutButtonPressed,
        ]}
        onPress={handleLogout}
      >
        <Text style={styles.logoutButtonText}>Log Out</Text>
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
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textGray,
    textTransform: 'uppercase',
    marginTop: 16,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  prefText: {
    flex: 1,
    marginRight: 12,
  },
  label: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.textDark,
  },
  subLabel: {
    fontSize: 12,
    color: colors.textGray,
    marginTop: 2,
  },
  value: {
    fontSize: 14,
    color: colors.textGray,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  aboutBox: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  aboutText: {
    fontSize: 13,
    color: colors.textGray,
    lineHeight: 18,
  },
  logoutButton: {
    marginTop: 28,
    backgroundColor: colors.error,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutButtonPressed: {
    opacity: 0.85,
  },
  logoutButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
});
