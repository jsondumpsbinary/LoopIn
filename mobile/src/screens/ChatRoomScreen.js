import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';
import * as ImagePicker from 'expo-image-picker';
import LoadingIndicator from '../components/LoadingIndicator';
import MessageBubble from '../components/MessageBubble';
import MessageInput from '../components/MessageInput';
import {
  fetchMessages,
  markChatAsRead,
  sendMessageRest,
  uploadImageAttachment,
} from '../services/api';
import { connectSocket, joinChatRoom, leaveChatRoom } from '../services/socket';
import {
  clearMessageDraft,
  getMessageDraft,
  saveLastOpenedChat,
  saveMessageDraft,
} from '../storage/storage';
import colors from '../styles/colors';

const SOCKET_ACK_TIMEOUT_MS = 6000;

export default function ChatRoomScreen({
  route,
  navigation,
  currentUser,
  socketStatus,
  socketVersion,
  foregroundRefreshTick,
  onActiveChatChange,
}) {
  const { chatId, userName, isOnline } = route.params;
  const headerHeight = useHeaderHeight();

  const [messages, setMessages] = useState([]);
  const [draftText, setDraftText] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [actionNotice, setActionNotice] = useState('');

  const flatListRef = useRef(null);
  const inFlightClientIdsRef = useRef(new Set());

  // Set custom navigation header showing partner name, online dot, and socket state.
  useEffect(() => {
    navigation.setOptions({
      headerTitle: () => (
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerName} numberOfLines={1}>
            {userName || 'Chat Room'}
          </Text>
          <View style={styles.headerStatusRow}>
            <View
              style={[
                styles.headerDot,
                {
                  backgroundColor: isOnline ? colors.online : colors.offline,
                },
              ]}
            />
            <Text style={styles.headerSubtitle}>
              {`${isOnline ? 'Online' : 'Offline'} • ${
                socketStatus === 'connected'
                  ? 'Live'
                  : socketStatus === 'connecting'
                  ? 'Reconnecting...'
                  : 'Socket Offline'
              }`}
            </Text>
          </View>
        </View>
      ),
    });
  }, [navigation, userName, isOnline, socketStatus]);

  // Track whether this chat is currently open so notifications aren't duplicated.
  useEffect(() => {
    const focusUnsub = navigation.addListener('focus', () => {
      onActiveChatChange(chatId);
    });
    const blurUnsub = navigation.addListener('blur', () => {
      onActiveChatChange(null);
    });

    onActiveChatChange(chatId);

    return () => {
      focusUnsub();
      blurUnsub();
      onActiveChatChange(null);
    };
  }, [navigation, chatId, onActiveChatChange]);

  // Helper that merges incoming/fetched server messages without creating duplicates.
  function mergeServerMessages(serverMessages) {
    setMessages((prevMessages) => {
      // Keep failed or currently-sending local messages that haven't reached the server yet.
      const pendingLocal = prevMessages.filter(
        (localMsg) =>
          (localMsg.status === 'failed' || localMsg.status === 'sending') &&
          !serverMessages.some(
            (srv) => srv.clientId && srv.clientId === localMsg.clientId
          )
      );

      const combined = [...serverMessages, ...pendingLocal];
      return combined.sort(
        (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
      );
    });
  }

  function upsertSingleMessage(incomingMsg) {
    setMessages((prevMessages) => {
      const existingIndex = prevMessages.findIndex(
        (m) =>
          m.id === incomingMsg.id ||
          (incomingMsg.clientId && m.clientId === incomingMsg.clientId)
      );

      if (existingIndex !== -1) {
        const updated = [...prevMessages];
        updated[existingIndex] = {
          ...updated[existingIndex],
          ...incomingMsg,
          localImageUri: updated[existingIndex].localImageUri,
          status: incomingMsg.status || 'sent',
        };
        return updated;
      }

      return [...prevMessages, { ...incomingMsg, status: incomingMsg.status || 'sent' }];
    });
  }

  async function loadMessageHistory({ showSpinner = false } = {}) {
    if (showSpinner) {
      setIsLoading(true);
    }
    setLoadError('');

    try {
      const response = await fetchMessages(chatId);
      mergeServerMessages(response.messages || []);
      markChatAsRead(chatId, currentUser.id).catch(() => {});
    } catch (error) {
      setLoadError(
        error.message || 'Could not load message history. Tap Retry.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  // Initial load: fetch history, restore saved draft, and save last-opened chat.
  useEffect(() => {
    let isMounted = true;

    async function initializeChat() {
      setMessages([]);
      setSelectedImage(null);
      setActionNotice('');
      setIsLoading(true);

      const savedDraft = await getMessageDraft(chatId);
      if (isMounted) {
        setDraftText(savedDraft);
      }

      await saveLastOpenedChat({
        chatId,
        userName: userName || 'Chat',
        isOnline: Boolean(isOnline),
        openedAt: new Date().toISOString(),
      });

      await loadMessageHistory({ showSpinner: true });
    }

    initializeChat();

    return () => {
      isMounted = false;
    };
  }, [chatId]);

  // Re-sync messages when app returns from background to foreground.
  useEffect(() => {
    if (foregroundRefreshTick > 0) {
      loadMessageHistory({ showSpinner: false });
    }
  }, [foregroundRefreshTick]);

  // Socket.IO room subscription, incoming message listener, reconnect sync, and cleanup.
  useEffect(() => {
    const socket = connectSocket();
    if (!socket) return undefined;

    function handleReceiveMessage(incomingMsg) {
      if (!incomingMsg || incomingMsg.chatId !== chatId) return;
      upsertSingleMessage(incomingMsg);
      if (incomingMsg.senderId !== currentUser.id) {
        markChatAsRead(chatId, currentUser.id).catch(() => {});
      }
    }

    function handleSocketReconnect() {
      joinChatRoom(chatId);
      // Re-fetch history via REST after reconnect so no missed messages are skipped.
      loadMessageHistory({ showSpinner: false });
    }

    joinChatRoom(chatId);
    socket.on('receive_message', handleReceiveMessage);
    socket.on('connect', handleSocketReconnect);

    return () => {
      socket.off('receive_message', handleReceiveMessage);
      socket.off('connect', handleSocketReconnect);
      leaveChatRoom(chatId);
    };
  }, [chatId, currentUser.id, socketVersion]);

  function handleDraftChange(newText) {
    setDraftText(newText);
    saveMessageDraft(chatId, newText);
  }

  // Handle Expo Image Picker permission checks, cancellation, and preview.
  async function handlePickImage() {
    setActionNotice('');

    try {
      let permission = await ImagePicker.getMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      }

      if (!permission.granted) {
        setActionNotice(
          'Gallery permission is denied. Allow photo access to attach images.'
        );

        if (permission.canAskAgain === false) {
          Alert.alert(
            'Gallery Permission Required',
            'Photo library access was permanently denied. Open Settings to enable gallery access for LoopIn.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Open Settings',
                onPress: () => Linking.openSettings(),
              },
            ]
          );
        } else {
          Alert.alert(
            'Permission Denied',
            'LoopIn needs photo library permission to select and preview an image.'
          );
        }
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.6,
        base64: true,
      });

      if (result.canceled) {
        setActionNotice('Image selection cancelled.');
        return;
      }

      if (!result.assets || result.assets.length === 0) {
        setActionNotice('No image was selected.');
        return;
      }

      const asset = result.assets[0];
      setSelectedImage({
        uri: asset.uri,
        base64: asset.base64 || null,
        mimeType: asset.mimeType || 'image/jpeg',
      });
    } catch (error) {
      console.warn('Image picker failed:', error);
      setActionNotice('Unable to open device gallery. Please try again.');
    }
  }

  // Sends (or retries) a message with Sending -> Sent / Failed lifecycle.
  async function deliverMessage(messageItem) {
    if (inFlightClientIdsRef.current.has(messageItem.clientId)) {
      return;
    }

    inFlightClientIdsRef.current.add(messageItem.clientId);
    setIsSending(true);
    setActionNotice('');
    let uploadedImagePath = messageItem.imagePath || null;

    try {
      // Upload local image to Express first so other devices can also load it.
      if (!uploadedImagePath && messageItem.localBase64) {
        const uploadRes = await uploadImageAttachment(
          messageItem.localBase64,
          messageItem.localMimeType
        );
        uploadedImagePath = uploadRes.imagePath;
        setMessages((prev) =>
          prev.map((m) =>
            m.clientId === messageItem.clientId
              ? { ...m, imagePath: uploadedImagePath }
              : m
          )
        );
      }

      const payload = {
        chatId,
        senderId: currentUser.id,
        text: messageItem.text,
        imagePath: uploadedImagePath,
        timestamp: messageItem.timestamp,
        clientId: messageItem.clientId,
      };

      const socket = connectSocket();

      if (socket && socket.connected) {
        const confirmedMessage = await new Promise((resolve, reject) => {
          let settled = false;
          const timeoutId = setTimeout(() => {
            settled = true;
            reject(new Error('Message acknowledgement timed out.'));
          }, SOCKET_ACK_TIMEOUT_MS);

          socket.emit('send_message', payload, (ack) => {
            clearTimeout(timeoutId);
            if (settled) return;
            settled = true;
            if (ack && ack.success && ack.message) {
              resolve(ack.message);
            } else {
              reject(new Error((ack && ack.message) || 'Message failed to send.'));
            }
          });
        });

        upsertSingleMessage({ ...confirmedMessage, status: 'sent' });
      } else {
        // Fallback to REST API when socket is disconnected; fails cleanly if server is offline.
        const restRes = await sendMessageRest(payload);
        upsertSingleMessage({ ...restRes.message, status: 'sent' });
      }

      await clearMessageDraft(chatId);
    } catch (error) {
      setMessages((prev) =>
        prev.map((m) =>
          m.clientId === messageItem.clientId
            ? { ...m, status: 'failed', imagePath: uploadedImagePath || m.imagePath }
            : m
        )
      );
      setActionNotice(error.message || 'Message failed to send. Tap Retry.');
    } finally {
      inFlightClientIdsRef.current.delete(messageItem.clientId);
      setIsSending(false);
    }
  }

  async function handleSendPress() {
    const trimmedText = draftText.trim();
    if (!trimmedText && !selectedImage) return;

    const clientId = `cid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const optimisticMessage = {
      id: clientId,
      clientId,
      chatId,
      senderId: currentUser.id,
      senderName: currentUser.name,
      text: trimmedText,
      imagePath: null,
      localImageUri: selectedImage ? selectedImage.uri : null,
      localBase64: selectedImage ? selectedImage.base64 : null,
      localMimeType: selectedImage ? selectedImage.mimeType : null,
      timestamp: new Date().toISOString(),
      status: 'sending',
    };

    // Show message immediately in the UI with "Sending..." status.
    setMessages((prev) => [...prev, optimisticMessage]);
    setDraftText('');
    setSelectedImage(null);

    await deliverMessage(optimisticMessage);
  }

  async function handleRetryMessage(failedMsg) {
    if (inFlightClientIdsRef.current.has(failedMsg.clientId)) {
      return;
    }

    setMessages((prev) =>
      prev.map((m) =>
        m.clientId === failedMsg.clientId ? { ...m, status: 'sending' } : m
      )
    );

    await deliverMessage(failedMsg);
  }

  if (isLoading) {
    return <LoadingIndicator message="Loading conversation..." fullScreen />;
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={headerHeight}
    >
      {loadError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{loadError}</Text>
          <Pressable
            onPress={() => loadMessageHistory({ showSpinner: true })}
            style={styles.retryLoadBtn}
          >
            <Text style={styles.retryLoadText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      {actionNotice ? (
        <View style={styles.noticeBanner}>
          <Text style={styles.noticeText}>{actionNotice}</Text>
          <Pressable onPress={() => setActionNotice('')}>
            <Text style={styles.dismissText}>Dismiss</Text>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id || item.clientId}
        renderItem={({ item }) => (
          <MessageBubble
            message={item}
            isOwnMessage={item.senderId === currentUser.id}
            onRetry={handleRetryMessage}
          />
        )}
        contentContainerStyle={styles.messageListContent}
        onContentSizeChange={() => {
          if (messages.length > 0 && flatListRef.current) {
            flatListRef.current.scrollToEnd({ animated: true });
          }
        }}
        ListEmptyComponent={
          <View style={styles.emptyChat}>
            <Text style={styles.emptyTitle}>Say hello to {userName}!</Text>
            <Text style={styles.emptySubtitle}>
              Messages you send here appear in real time via Socket.IO.
            </Text>
          </View>
        }
      />

      <MessageInput
        text={draftText}
        onChangeText={handleDraftChange}
        onSend={handleSendPress}
        onPickImage={handlePickImage}
        selectedImage={selectedImage}
        onClearImage={() => setSelectedImage(null)}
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
  headerTitleContainer: {
    justifyContent: 'center',
  },
  headerName: {
    color: colors.textOnPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  headerStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  headerDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 5,
  },
  headerSubtitle: {
    color: '#C7D2FE',
    fontSize: 11,
    fontWeight: '500',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.errorBg,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#FCA5A5',
  },
  errorText: {
    flex: 1,
    color: colors.error,
    fontSize: 13,
    fontWeight: '600',
    marginRight: 8,
  },
  retryLoadBtn: {
    backgroundColor: colors.error,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  retryLoadText: {
    color: colors.textOnPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    color: '#92400E',
    marginRight: 8,
  },
  dismissText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  messageListContent: {
    paddingVertical: 12,
    flexGrow: 1,
  },
  emptyChat: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
  },
});
