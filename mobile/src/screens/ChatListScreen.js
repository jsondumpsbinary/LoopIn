// ChatListScreen.js
// Fetches conversations from GET /api/chats and renders them in a FlatList.
// Navigates to ChatRoom when a conversation is tapped.

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  AppState,
} from 'react-native';
import ChatItem from '../components/ChatItem';
import LoadingIndicator from '../components/LoadingIndicator';
import colors from '../styles/colors';
import { fetchChats } from '../services/api';
import { saveLastChat, getLastChat } from '../storage/storage';
import { requestNotificationPermissions } from '../services/notifications';
import { getSocket } from '../services/socket';

export default function ChatListScreen({ navigation, route }) {
  const [chats, setChats] = useState([]);
  const [lastChat, setLastChat] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const appState = useRef(AppState.currentState);

  // Load conversations, request notification permission, and listen for updates
  useEffect(() => {
    loadChats();
    loadLastOpenedChat();
    requestNotificationPermissions();

    const socket = getSocket();
    function handleIncomingAlert() {
      // Refresh chat list when a new message arrives in any conversation
      loadChats(false);
    }

    if (socket) {
      socket.on('incomingMessageAlert', handleIncomingAlert);
    }

    // Refresh when user navigates back to ChatList
    const unsubscribeFocus = navigation.addListener('focus', () => {
      loadChats(false);
      loadLastOpenedChat();
    });

    // Refresh conversation data when app returns from background
    const appStateSub = AppState.addEventListener('change', (nextAppState) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        loadChats(false);
      }
      appState.current = nextAppState;
    });

    return () => {
      unsubscribeFocus();
      appStateSub.remove();
      if (socket) {
        socket.off('incomingMessageAlert', handleIncomingAlert);
      }
    };
  }, [navigation]);

  async function loadLastOpenedChat() {
    const saved = await getLastChat();
    setLastChat(saved);
  }

  async function loadChats(showSpinner = true) {
    if (showSpinner) {
      setIsLoading(true);
    }
    setError('');

    try {
      // GET /api/chats via fetch()
      const result = await fetchChats();

      if (result.success) {
        setChats(result.chats);
      } else {
        setError('Failed to load conversations. Please try again.');
      }
    } catch (err) {
      // Network error or server not running
      console.error('[ChatList] Error:', err);
      setError('Cannot connect to the server. Make sure the backend is running.');
    } finally {
      if (showSpinner) {
        setIsLoading(false);
      }
    }
  }

  // When a chat is tapped:
  // 1. Save it as the last-opened chat in AsyncStorage
  // 2. Navigate to ChatRoom with the chatId and userName as params
  async function openChat(chat) {
    // Persist last opened chat
    await saveLastChat(chat.id, chat.userName);

    // Navigate and pass params — read with route.params in ChatRoomScreen
    navigation.navigate('ChatRoom', {
      chatId: chat.id,
      userName: chat.userName,
    });
  }

  if (isLoading) {
    return <LoadingIndicator message="Loading conversations..." />;
  }

  if (error) {
    return (
      <View style={styles.centeredContainer}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.retryButton} onPress={loadChats}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  if (chats.length === 0) {
    return (
      <View style={styles.centeredContainer}>
        <Text style={styles.emptyText}>No conversations yet.</Text>
        <Text style={styles.emptySubText}>Start a chat with a classmate!</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Banner to resume the last-opened conversation persisted in AsyncStorage */}
      {lastChat ? (
        <Pressable
          style={styles.lastChatBanner}
          onPress={() =>
            navigation.navigate('ChatRoom', {
              chatId: lastChat.chatId,
              userName: lastChat.userName,
            })
          }
        >
          <Text style={styles.lastChatLabel}>
            Continue last chat: {lastChat.userName} →
          </Text>
        </Pressable>
      ) : null}

      <FlatList
        data={chats}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ChatItem chat={item} onPress={() => openChat(item)} />
        )}
        // Refresh conversations by pulling down
        onRefresh={loadChats}
        refreshing={isLoading}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centeredContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.background,
  },
  errorText: {
    fontSize: 15,
    color: colors.error,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryButtonText: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: 15,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textDark,
    textAlign: 'center',
  },
  emptySubText: {
    fontSize: 14,
    color: colors.textGray,
    marginTop: 8,
    textAlign: 'center',
  },
  lastChatBanner: {
    backgroundColor: '#E8EAF6',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  lastChatLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryLight,
  },
});
