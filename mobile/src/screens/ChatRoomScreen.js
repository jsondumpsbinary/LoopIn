// ChatRoomScreen.js
// The main chat interface. Receives chatId and userName via route.params.
//
// Features:
// - Loads message history from GET /api/messages/:chatId
// - Shows messages in a FlatList with outgoing on right, incoming on left
// - Keyboard-aware layout (message input stays above keyboard)
// - Message lifecycle: Sending → Sent / Failed
// - Retry option for failed messages
// - Draft persistence via AsyncStorage
// - Socket.IO real-time messaging (connected in Phase 7)

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Alert,
} from 'react-native';
import MessageBubble from '../components/MessageBubble';
import MessageInput from '../components/MessageInput';
import LoadingIndicator from '../components/LoadingIndicator';
import colors from '../styles/colors';
import { fetchMessages } from '../services/api';
import { getDraft, saveDraft, clearDraft } from '../storage/storage';
import { getSocket } from '../services/socket';

// The ID of the demo logged-in user (will come from session in Phase 8)
const CURRENT_USER_ID = 'u1';

export default function ChatRoomScreen({ route, navigation }) {
  // Read the params passed from ChatListScreen
  const { chatId, userName } = route.params;

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Used to scroll to the bottom when new messages arrive
  const flatListRef = useRef(null);

  // Load messages and restore draft on screen mount
  useEffect(() => {
    loadMessages();
    restoreDraft();

    // Join the socket room for this chat (Phase 7)
    const socket = getSocket();
    if (socket) {
      socket.emit('joinRoom', chatId);

      // Listen for incoming messages from other users
      socket.on('newMessage', handleIncomingMessage);

      // Listen for server acknowledgement of our sent message
      socket.on('messageAck', handleMessageAck);

      // Listen for send errors from the server
      socket.on('messageError', handleMessageError);
    }

    // Cleanup when leaving the screen
    return () => {
      saveDraftOnLeave();

      if (socket) {
        socket.emit('leaveRoom', chatId);
        socket.off('newMessage', handleIncomingMessage);
        socket.off('messageAck', handleMessageAck);
        socket.off('messageError', handleMessageError);
      }
    };
  }, [chatId]);

  async function loadMessages() {
    setIsLoading(true);
    setError('');
    try {
      const result = await fetchMessages(chatId);
      if (result.success) {
        setMessages(result.messages);
      } else {
        setError('Failed to load messages.');
      }
    } catch (err) {
      console.error('[ChatRoom] Load error:', err);
      setError('Cannot connect to the server.');
    } finally {
      setIsLoading(false);
    }
  }

  async function restoreDraft() {
    const draft = await getDraft(chatId);
    if (draft) {
      setInputText(draft);
    }
  }

  async function saveDraftOnLeave() {
    // Save whatever the user typed (even if unsent) as a draft
    await saveDraft(chatId, inputText);
  }

  // Called when input text changes — also saves draft in real time
  function handleInputChange(text) {
    setInputText(text);
    // Save draft after a short pause (avoid too many writes)
    saveDraft(chatId, text);
  }

  // ---- SEND MESSAGE ----
  async function handleSend() {
    const text = inputText.trim();
    if (!text) return;

    // Create a temporary message with status 'sending'
    // This appears instantly in the UI
    const tempId = 'temp_' + Date.now();
    const tempMessage = {
      id: tempId,
      chatId,
      senderId: CURRENT_USER_ID,
      text,
      timestamp: new Date().toISOString(),
      status: 'sending',
    };

    // Clear input and add message optimistically
    setInputText('');
    clearDraft(chatId);
    setMessages((prev) => [...prev, tempMessage]);
    setIsSending(true);

    // Scroll to the bottom to show the new message
    scrollToBottom();

    // Send via Socket.IO (Phase 7 connects this)
    const socket = getSocket();
    if (socket && socket.connected) {
      socket.emit('sendMessage', {
        chatId,
        senderId: CURRENT_USER_ID,
        text,
        timestamp: tempMessage.timestamp,
        tempId,
      });
      setIsSending(false);
    } else {
      // Fallback: use REST API if socket is not connected
      try {
        const { sendMessage } = await import('../services/api');
        const result = await sendMessage(chatId, CURRENT_USER_ID, text);

        if (result.success) {
          // Replace the temp message with the confirmed one from the server
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempId ? { ...result.message, status: 'sent' } : msg
            )
          );
        } else {
          markMessageFailed(tempId);
        }
      } catch (err) {
        console.error('[ChatRoom] Send error:', err);
        markMessageFailed(tempId);
      } finally {
        setIsSending(false);
      }
    }
  }

  // Mark a message as 'failed' in the list
  function markMessageFailed(tempId) {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === tempId ? { ...msg, status: 'failed' } : msg
      )
    );
  }

  // ---- RETRY FAILED MESSAGE ----
  function handleRetry(failedMessage) {
    // Remove the failed message, then re-add its text to the input
    setMessages((prev) => prev.filter((m) => m.id !== failedMessage.id));
    setInputText(failedMessage.text);
  }

  // ---- SOCKET HANDLERS ----

  // A new message arrived from someone else
  function handleIncomingMessage(msg) {
    // Don't add if it's already in the list (avoid duplicates)
    setMessages((prev) => {
      const alreadyExists = prev.some((m) => m.id === msg.id);
      if (alreadyExists) return prev;
      return [...prev, msg];
    });
    scrollToBottom();
  }

  // Server confirmed our sent message
  function handleMessageAck({ tempId, message }) {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === tempId ? { ...message, status: 'sent' } : msg
      )
    );
    setIsSending(false);
  }

  // Server reported an error for our message
  function handleMessageError({ tempId }) {
    markMessageFailed(tempId);
    setIsSending(false);
  }

  function scrollToBottom() {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }

  // Show a failed message action on long press
  function handleMessageLongPress(msg) {
    if (msg.status === 'failed' && msg.senderId === CURRENT_USER_ID) {
      Alert.alert('Message Failed', 'What would you like to do?', [
        { text: 'Retry', onPress: () => handleRetry(msg) },
        { text: 'Delete', onPress: () => setMessages((prev) => prev.filter((m) => m.id !== msg.id)) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  }

  // ---- Image Attachment (Phase 9) ----
  function handleAttachImage() {
    // Will be implemented in Phase 9
    Alert.alert('Gallery', 'Image picker coming in Phase 9!');
  }

  if (isLoading) {
    return <LoadingIndicator message="Loading messages..." />;
  }

  if (error) {
    return (
      <View style={styles.centeredContainer}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.retryButton} onPress={loadMessages}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    // KeyboardAvoidingView keeps the input bar above the keyboard
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Online indicator banner */}
      <View style={styles.statusBar}>
        <View style={styles.onlineDot} />
        <Text style={styles.statusText}>Online</Text>
      </View>

      {/* Message List */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable onLongPress={() => handleMessageLongPress(item)}>
            <MessageBubble message={item} currentUserId={CURRENT_USER_ID} />
            {/* Show a Retry button below failed messages */}
            {item.status === 'failed' && item.senderId === CURRENT_USER_ID && (
              <Pressable
                style={styles.retryInlineButton}
                onPress={() => handleRetry(item)}
              >
                <Text style={styles.retryInlineText}>Tap to retry</Text>
              </Pressable>
            )}
          </Pressable>
        )}
        contentContainerStyle={styles.messageList}
        // Scroll to bottom when list loads
        onContentSizeChange={scrollToBottom}
        // Keep scroll position when keyboard opens
        maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No messages yet.</Text>
            <Text style={styles.emptySubText}>Say hello to {userName}!</Text>
          </View>
        }
      />

      {/* Message Input */}
      <MessageInput
        value={inputText}
        onChangeText={handleInputChange}
        onSend={handleSend}
        onAttachImage={handleAttachImage}
        isSending={isSending}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Online status indicator at the top
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: '#E8F5E9',
    borderBottomWidth: 1,
    borderBottomColor: '#C8E6C9',
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.online,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    color: '#2E7D32',
    fontWeight: '500',
  },

  messageList: {
    paddingVertical: 10,
  },

  // Retry button below a failed message
  retryInlineButton: {
    alignSelf: 'flex-end',
    marginRight: 14,
    marginTop: -4,
    marginBottom: 4,
  },
  retryInlineText: {
    fontSize: 12,
    color: colors.error,
    textDecorationLine: 'underline',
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

  emptyContainer: {
    alignItems: 'center',
    marginTop: 60,
    padding: 24,
  },
  emptyText: {
    fontSize: 16,
    color: colors.textGray,
  },
  emptySubText: {
    fontSize: 14,
    color: colors.textSubtle,
    marginTop: 6,
  },
});
