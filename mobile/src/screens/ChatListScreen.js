// ChatListScreen.js
// Shows a list of all conversations for the logged-in user.
// Uses FlatList (not .map) to render the list efficiently.
// Fetches conversations from the backend via GET /api/chats.

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
} from 'react-native';
import ChatItem from '../components/ChatItem';
import LoadingIndicator from '../components/LoadingIndicator';
import colors from '../styles/colors';

// Placeholder data — will be replaced by API call in Phase 5
const PLACEHOLDER_CHATS = [
  {
    id: '1',
    userName: 'Priya Sharma',
    lastMessage: 'Hey, did you get the notes?',
    lastMessageTime: '10:30 AM',
    unreadCount: 2,
    isOnline: true,
    avatarColor: '#E91E63',
  },
  {
    id: '2',
    userName: 'Rahul Verma',
    lastMessage: 'Assignment deadline is tomorrow!',
    lastMessageTime: 'Yesterday',
    unreadCount: 0,
    isOnline: false,
    avatarColor: '#009688',
  },
  {
    id: '3',
    userName: 'Ananya Singh',
    lastMessage: 'Thanks for the help 😊',
    lastMessageTime: 'Mon',
    unreadCount: 0,
    isOnline: true,
    avatarColor: '#FF5722',
  },
];

export default function ChatListScreen({ navigation }) {
  // 'chats' holds the list fetched from the server
  const [chats, setChats] = useState([]);

  // Loading state shown while the API call is in progress
  const [isLoading, setIsLoading] = useState(true);

  // Stores any error message if the API call fails
  const [error, setError] = useState('');

  // useEffect runs once when the component first appears on screen.
  // We use it to load the conversation list.
  useEffect(() => {
    loadChats();
  }, []);

  function loadChats() {
    setIsLoading(true);
    setError('');

    // Simulate API delay — will be replaced by real fetch() in Phase 5
    setTimeout(() => {
      setChats(PLACEHOLDER_CHATS);
      setIsLoading(false);
    }, 800);
  }

  // Called when a chat item is tapped
  // Navigates to ChatRoom and passes the chatId and userName as route.params
  function openChat(chat) {
    navigation.navigate('ChatRoom', {
      chatId: chat.id,
      userName: chat.userName,
    });
  }

  // Show spinner while loading
  if (isLoading) {
    return <LoadingIndicator message="Loading conversations..." />;
  }

  // Show error state with retry button if something went wrong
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

  // Show empty state if no conversations exist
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
      {/* FlatList renders only the items visible on screen (efficient) */}
      <FlatList
        data={chats}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ChatItem chat={item} onPress={() => openChat(item)} />
        )}
        // Small separator line between items
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Used for error and empty states (centered content)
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

  separator: {
    height: 1,
    backgroundColor: colors.border,
  },
});
