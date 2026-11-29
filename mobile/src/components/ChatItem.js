// ChatItem.js
// A single row in the conversation list.
// Shows avatar, name, last message, time, and unread count badge.
// This is used inside ChatListScreen's FlatList.

import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import colors from '../styles/colors';

export default function ChatItem({ chat, onPress }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.container, pressed && styles.containerPressed]}
      onPress={onPress}
    >
      {/* Avatar with first letter of name */}
      <View style={styles.avatarContainer}>
        <View style={[styles.avatar, { backgroundColor: chat.avatarColor || colors.primaryLight }]}>
          <Text style={styles.avatarText}>
            {chat.userName ? chat.userName.charAt(0).toUpperCase() : '?'}
          </Text>
        </View>

        {/* Green dot for online status */}
        {chat.isOnline && <View style={styles.onlineDot} />}
      </View>

      {/* Chat info: name, last message */}
      <View style={styles.infoContainer}>
        <View style={styles.topRow}>
          <Text style={styles.userName} numberOfLines={1}>
            {chat.userName}
          </Text>
          <Text style={styles.time}>{chat.lastMessageTime}</Text>
        </View>

        <View style={styles.bottomRow}>
          <Text style={styles.lastMessage} numberOfLines={1}>
            {chat.lastMessage}
          </Text>

          {/* Unread badge — only shown when there are unread messages */}
          {chat.unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>
                {chat.unreadCount > 9 ? '9+' : chat.unreadCount}
              </Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
  },
  containerPressed: {
    backgroundColor: '#E8EAF6',
  },

  // Avatar
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.white,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.online,
    borderWidth: 2,
    borderColor: colors.white,
  },

  // Info section
  infoContainer: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textDark,
    flex: 1,
    marginRight: 8,
  },
  time: {
    fontSize: 12,
    color: colors.textSubtle,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    fontSize: 14,
    color: colors.textGray,
    flex: 1,
    marginRight: 8,
  },

  // Unread badge (red circle with number)
  unreadBadge: {
    backgroundColor: colors.unreadBadge,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  unreadText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: 'bold',
  },
});
