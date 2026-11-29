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
  Image,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Alert,
  Linking,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import MessageBubble from '../components/MessageBubble';
import MessageInput from '../components/MessageInput';
import LoadingIndicator from '../components/LoadingIndicator';
import colors from '../styles/colors';
import { fetchMessages, sendMessage as sendMessageApi } from '../services/api';
import { getDraft, saveDraft, clearDraft, getUserSession } from '../storage/storage';
import { getSocket } from '../services/socket';
import { setActiveChatId } from '../services/notifications';

// The ID of the demo logged-in user (will come from session in Phase 8)
const CURRENT_USER_ID = 'u1';

export default function ChatRoomScreen({ route, navigation }) {
  // Read the params passed from ChatListScreen
  const { chatId, userName } = route.params;

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [selectedImageUri, setSelectedImageUri] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(CURRENT_USER_ID);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);

  // Used to scroll to the bottom when new messages arrive
  const flatListRef = useRef(null);
  // Keep latest draft text in a ref so cleanup saves the up-to-date text
  const inputTextRef = useRef('');

  // Load user session, messages, and restore draft on screen mount
  useEffect(() => {
    setActiveChatId(chatId);
    loadUser();
    loadMessages();
    restoreDraft();

    // Join the socket room for this chat (Phase 7)
    const socket = getSocket();
    if (socket) {
      setSocketConnected(socket.connected);
      socket.emit('joinRoom', chatId);

      // Listen for incoming messages from other users
      socket.on('newMessage', handleIncomingMessage);

      // Listen for server acknowledgement of our sent message
      socket.on('messageAck', handleMessageAck);

      // Listen for send errors from the server
      socket.on('messageError', handleMessageError);

      // Handle connection status changes and re-sync on reconnect
      socket.on('connect', handleSocketConnect);
      socket.on('disconnect', handleSocketDisconnect);
    }

    // Cleanup when leaving the screen
    return () => {
      setActiveChatId(null);
      saveDraft(chatId, inputTextRef.current);

      if (socket) {
        socket.emit('leaveRoom', chatId);
        socket.off('newMessage', handleIncomingMessage);
        socket.off('messageAck', handleMessageAck);
        socket.off('messageError', handleMessageError);
        socket.off('connect', handleSocketConnect);
        socket.off('disconnect', handleSocketDisconnect);
      }
    };
  }, [chatId]);

  async function loadUser() {
    const user = await getUserSession();
    if (user && user.id) {
      setCurrentUserId(user.id);
    }
  }

  function handleSocketConnect() {
    setSocketConnected(true);
    const socket = getSocket();
    if (socket) {
      socket.emit('joinRoom', chatId);
    }
    // Re-sync messages from REST API so no messages were missed while offline
    loadMessages(false);
  }

  function handleSocketDisconnect() {
    setSocketConnected(false);
  }

  async function loadMessages(showSpinner = true) {
    if (showSpinner) {
      setIsLoading(true);
    }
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
      if (showSpinner) {
        setIsLoading(false);
      }
    }
  }

  async function restoreDraft() {
    const draft = await getDraft(chatId);
    if (draft) {
      setInputText(draft);
      inputTextRef.current = draft;
    }
  }

  // Called when input text changes — also saves draft in real time
  function handleInputChange(text) {
    setInputText(text);
    inputTextRef.current = text;
    saveDraft(chatId, text);
  }

  // ---- SEND MESSAGE ----
  async function handleSend() {
    const text = inputText.trim();
    const imageUri = selectedImageUri;
    if (!text && !imageUri) return;

    // Create a temporary message with status 'sending'
    // This appears instantly in the UI
    const tempId = 'temp_' + Date.now();
    const displayText = text || (imageUri ? 'Sent an image attachment' : '');
    const tempMessage = {
      id: tempId,
      chatId,
      senderId: currentUserId,
      text: displayText,
      imageUri: imageUri || null,
      timestamp: new Date().toISOString(),
      status: 'sending',
    };

    // Clear input, selected image, and draft, then add message optimistically
    setInputText('');
    inputTextRef.current = '';
    setSelectedImageUri(null);
    clearDraft(chatId);
    setMessages((prev) => [...prev, tempMessage]);
    setIsSending(true);

    // Scroll to the bottom to show the new message
    scrollToBottom();

    // Send via Socket.IO if connected
    const socket = getSocket();
    if (socket && socket.connected) {
      socket.emit('sendMessage', {
        chatId,
        senderId: currentUserId,
        text: displayText,
        timestamp: tempMessage.timestamp,
        tempId,
      });
      setIsSending(false);
    } else {
      // Fallback: use REST API if socket is not connected
      try {
        const result = await sendMessageApi(chatId, currentUserId, displayText);

        if (result.success) {
          // Keep local imageUri if any, and mark as sent
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempId
                ? { ...result.message, imageUri: tempMessage.imageUri, status: 'sent' }
                : msg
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
    // Remove the failed message, then re-add its text/image to the input
    setMessages((prev) => prev.filter((m) => m.id !== failedMessage.id));
    setInputText(failedMessage.text || '');
    inputTextRef.current = failedMessage.text || '';
    if (failedMessage.imageUri) {
      setSelectedImageUri(failedMessage.imageUri);
    }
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

  // Server confirmed our sent message (preserve local imageUri if attached)
  function handleMessageAck({ tempId, message }) {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === tempId
          ? { ...message, imageUri: msg.imageUri || null, status: 'sent' }
          : msg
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
    if (msg.status === 'failed' && msg.senderId === currentUserId) {
      Alert.alert('Message Failed', 'What would you like to do?', [
        { text: 'Retry', onPress: () => handleRetry(msg) },
        { text: 'Delete', onPress: () => setMessages((prev) => prev.filter((m) => m.id !== msg.id)) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  }

  // ---- Image Attachment (Expo Image Picker) ----
  async function handleAttachImage() {
    try {
      // 1. Check current permission status first
      const existingPermission = await ImagePicker.getMediaLibraryPermissionsAsync();
      let finalStatus = existingPermission.status;

      // 2. Request permission if not already granted
      if (finalStatus !== 'granted') {
        const requested = await ImagePicker.requestMediaLibraryPermissionsAsync();
        finalStatus = requested.status;
      }

      // 3. Handle denied or revoked permission gracefully
      if (finalStatus !== 'granted') {
        Alert.alert(
          'Gallery Permission Required',
          'LoopIn needs access to your photo library to preview image attachments. You can enable it in your device settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
          ]
        );
        return;
      }

      // 4. Launch the device gallery
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.7,
      });

      // 5. Handle user cancellation
      if (result.canceled) {
        return;
      }

      // 6. Handle missing image asset
      if (!result.assets || result.assets.length === 0 || !result.assets[0].uri) {
        Alert.alert('No Image Selected', 'Please select a valid image from your gallery.');
        return;
      }

      // 7. Store selected URI for preview before sending
      setSelectedImageUri(result.assets[0].uri);
    } catch (err) {
      console.error('[ChatRoom] Image picker error:', err);
      Alert.alert('Image Error', 'Could not open the photo gallery. Please try again.');
    }
  }

  function handleCancelImage() {
    setSelectedImageUri(null);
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
      {/* Socket connection status banner */}
      <View style={[styles.statusBar, !socketConnected && styles.statusBarOffline]}>
        <View style={[styles.onlineDot, !socketConnected && styles.offlineDot]} />
        <Text style={[styles.statusText, !socketConnected && styles.statusTextOffline]}>
          {socketConnected ? 'Real-time connected' : 'Offline — using REST fallback'}
        </Text>
      </View>

      {/* Message List */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable onLongPress={() => handleMessageLongPress(item)}>
            <MessageBubble message={item} currentUserId={currentUserId} />
            {/* Show a Retry button below failed messages */}
            {item.status === 'failed' && item.senderId === currentUserId && (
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

      {/* Image Preview Bar — shown after picking an image from gallery */}
      {selectedImageUri ? (
        <View style={styles.previewBar}>
          <Image source={{ uri: selectedImageUri }} style={styles.previewThumbnail} />
          <View style={styles.previewInfo}>
            <Text style={styles.previewTitle}>Image Ready to Send</Text>
            <Text style={styles.previewSubtitle}>Local attachment preview</Text>
          </View>
          <Pressable style={styles.cancelPreviewBtn} onPress={handleCancelImage}>
            <Text style={styles.cancelPreviewText}>Cancel</Text>
          </Pressable>
          <Pressable style={styles.sendPreviewBtn} onPress={handleSend}>
            <Text style={styles.sendPreviewText}>Send</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Message Input */}
      <MessageInput
        value={inputText}
        onChangeText={handleInputChange}
        onSend={handleSend}
        onAttachImage={handleAttachImage}
        isSending={isSending}
        hasAttachment={Boolean(selectedImageUri)}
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
  statusBarOffline: {
    backgroundColor: '#FFF3E0',
    borderBottomColor: '#FFE0B2',
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.online,
    marginRight: 6,
  },
  offlineDot: {
    backgroundColor: colors.warning,
  },
  statusText: {
    fontSize: 12,
    color: '#2E7D32',
    fontWeight: '500',
  },
  statusTextOffline: {
    color: '#E65100',
  },

  // Image preview bar above MessageInput
  previewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#EEF2FF',
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  previewThumbnail: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#E0E0E0',
    marginRight: 10,
  },
  previewInfo: {
    flex: 1,
  },
  previewTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textDark,
  },
  previewSubtitle: {
    fontSize: 11,
    color: colors.textGray,
  },
  cancelPreviewBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 6,
  },
  cancelPreviewText: {
    fontSize: 13,
    color: colors.error,
    fontWeight: '600',
  },
  sendPreviewBtn: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  sendPreviewText: {
    fontSize: 13,
    color: colors.white,
    fontWeight: 'bold',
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
