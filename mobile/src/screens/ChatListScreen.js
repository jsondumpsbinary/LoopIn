import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import ChatItem from '../components/ChatItem';
import LoadingIndicator from '../components/LoadingIndicator';
import { fetchChats } from '../services/api';
import { connectSocket } from '../services/socket';
import { getLastOpenedChat, saveLastOpenedChat } from '../storage/storage';
import colors from '../styles/colors';

export default function ChatListScreen({
  navigation,
  currentUser,
  socketStatus,
  socketVersion,
  foregroundRefreshTick,
}) {
  const [chats, setChats] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [lastOpenedChat, setLastOpenedChat] = useState(null);

  // Configure top-right Settings button in the navigation header.
  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          onPress={() => navigation.navigate('Settings')}
          style={({ pressed }) => [
            styles.settingsHeaderBtn,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.settingsHeaderText}>Settings</Text>
        </Pressable>
      ),
    });
  }, [navigation]);

  async function loadChats({ showSpinner = false } = {}) {
    if (showSpinner) {
      setIsLoading(true);
    }
    setErrorMessage('');

    try {
      const [chatsResponse, savedLastChat] = await Promise.all([
        fetchChats(currentUser.id),
        getLastOpenedChat(),
      ]);

      setChats(chatsResponse.chats || []);
      setLastOpenedChat(savedLastChat);
    } catch (error) {
      setErrorMessage(
        error.message || 'Could not load conversations. Please try again.'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }

  // Load conversations initially, when returning to this screen, and on foreground return.
  useEffect(() => {
    loadChats({ showSpinner: chats.length === 0 });
  }, [currentUser.id, foregroundRefreshTick]);

  useEffect(() => {
    const unsubscribeFocus = navigation.addListener('focus', () => {
      loadChats({ showSpinner: false });
    });
    return unsubscribeFocus;
  }, [navigation, currentUser.id]);

  // Listen for live conversation summary updates over Socket.IO.
  useEffect(() => {
    const socket = connectSocket();
    if (!socket) return undefined;

    function handleChatUpdated(payload) {
      if (!payload || payload.userId !== currentUser.id || !payload.chat) {
        return;
      }

      setChats((prevChats) => {
        const exists = prevChats.some((c) => c.chatId === payload.chat.chatId);
        const updatedList = exists
          ? prevChats.map((c) =>
              c.chatId === payload.chat.chatId ? payload.chat : c
            )
          : [payload.chat, ...prevChats];

        return [...updatedList].sort(
          (a, b) => new Date(b.lastMessageTime) - new Date(a.lastMessageTime)
        );
      });
    }

    function handleSocketConnect() {
      loadChats({ showSpinner: false });
    }

    socket.on('chat_updated', handleChatUpdated);
    socket.on('connect', handleSocketConnect);

    return () => {
      socket.off('chat_updated', handleChatUpdated);
      socket.off('connect', handleSocketConnect);
    };
  }, [currentUser.id, socketVersion]);

  async function handleOpenChat(chat) {
    await saveLastOpenedChat({
      chatId: chat.chatId,
      userName: chat.participantName,
      isOnline: Boolean(chat.isOnline),
      openedAt: new Date().toISOString(),
    });

    // Clear local unread indicator immediately for responsive UI.
    setChats((prev) =>
      prev.map((item) =>
        item.chatId === chat.chatId ? { ...item, unreadCount: 0 } : item
      )
    );

    navigation.navigate('ChatRoom', {
      chatId: chat.chatId,
      userName: chat.participantName,
      isOnline: Boolean(chat.isOnline),
    });
  }

  function handleResumeLastChat() {
    if (!lastOpenedChat) return;
    navigation.navigate('ChatRoom', {
      chatId: lastOpenedChat.chatId,
      userName: lastOpenedChat.userName,
      isOnline: Boolean(lastOpenedChat.isOnline),
    });
  }

  function handleRefresh() {
    setIsRefreshing(true);
    loadChats({ showSpinner: false });
  }

  function renderStatusBanner() {
    const isConnected = socketStatus === 'connected';
    const isConnecting = socketStatus === 'connecting';

    return (
      <View
        style={[
          styles.statusBar,
          isConnected
            ? styles.statusConnected
            : isConnecting
            ? styles.statusConnecting
            : styles.statusOffline,
        ]}
      >
        <View
          style={[
            styles.statusDot,
            {
              backgroundColor: isConnected
                ? colors.online
                : isConnecting
                ? colors.warning
                : colors.error,
            },
          ]}
        />
        <Text style={styles.statusText}>
          {isConnected
            ? `Signed in as ${currentUser.name} • Real-time connected`
            : isConnecting
            ? 'Connecting to real-time server...'
            : 'Real-time socket offline • Pull down to refresh'}
        </Text>
      </View>
    );
  }

  function renderListHeader() {
    if (!lastOpenedChat) return null;

    return (
      <Pressable
        onPress={handleResumeLastChat}
        style={({ pressed }) => [
          styles.resumeBanner,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.resumeContent}>
          <Text style={styles.resumeLabel}>Last Opened Conversation</Text>
          <Text style={styles.resumeName}>{lastOpenedChat.userName}</Text>
        </View>
        <Text style={styles.resumeAction}>Resume →</Text>
      </Pressable>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.container}>
        {renderStatusBanner()}
        <LoadingIndicator message="Loading your student conversations..." fullScreen />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {renderStatusBanner()}

      {errorMessage ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Unable to Load Chats</Text>
          <Text style={styles.errorBody}>{errorMessage}</Text>
          <Pressable
            onPress={() => loadChats({ showSpinner: true })}
            style={({ pressed }) => [
              styles.retryButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        data={chats}
        keyExtractor={(item) => item.chatId}
        renderItem={({ item }) => (
          <ChatItem chat={item} onPress={handleOpenChat} />
        )}
        ListHeaderComponent={renderListHeader}
        refreshing={isRefreshing}
        onRefresh={handleRefresh}
        contentContainerStyle={
          chats.length === 0 ? styles.emptyListContainer : undefined
        }
        ListEmptyComponent={
          !errorMessage ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No conversations yet</Text>
              <Text style={styles.emptySubtitle}>
                Pull down to check for new student chats.
              </Text>
            </View>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  settingsHeaderBtn: {
    backgroundColor: '#312E81',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  settingsHeaderText: {
    color: colors.textOnPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  statusConnected: {
    backgroundColor: colors.successBg,
  },
  statusConnecting: {
    backgroundColor: '#FFFBEB',
  },
  statusOffline: {
    backgroundColor: colors.errorBg,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 12,
    color: colors.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  resumeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primaryLight,
    marginHorizontal: 12,
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  resumeContent: {
    flex: 1,
  },
  resumeLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
  },
  resumeName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primaryDark,
    marginTop: 2,
  },
  resumeAction: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  errorContainer: {
    backgroundColor: colors.errorBg,
    margin: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  errorTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.error,
  },
  errorBody: {
    fontSize: 13,
    color: colors.textPrimary,
    marginTop: 4,
    marginBottom: 10,
  },
  retryButton: {
    alignSelf: 'flex-start',
    backgroundColor: colors.error,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryButtonText: {
    color: colors.textOnPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  emptyListContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyBox: {
    padding: 32,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 6,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
