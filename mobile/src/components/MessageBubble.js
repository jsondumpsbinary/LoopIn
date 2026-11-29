import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { resolveImageUrl } from '../services/api';
import colors from '../styles/colors';

function formatMessageTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getStatusLabel(status) {
  if (status === 'sending') return 'Sending...';
  if (status === 'failed') return 'Failed';
  return 'Sent';
}

// Renders an individual chat bubble (incoming left-aligned, outgoing right-aligned).
export default function MessageBubble({ message, isOwnMessage, onRetry }) {
  const imageSourceUri = message.localImageUri || resolveImageUrl(message.imagePath);
  const isFailed = message.status === 'failed';
  const isSending = message.status === 'sending';

  return (
    <View
      style={[
        styles.row,
        isOwnMessage ? styles.rowOutgoing : styles.rowIncoming,
      ]}
    >
      <View
        style={[
          styles.bubble,
          isOwnMessage ? styles.bubbleOutgoing : styles.bubbleIncoming,
          isFailed && styles.bubbleFailed,
        ]}
      >
        {!isOwnMessage && message.senderName ? (
          <Text style={styles.senderName}>{message.senderName}</Text>
        ) : null}

        {imageSourceUri ? (
          <Image
            source={{ uri: imageSourceUri }}
            style={styles.attachmentImage}
            resizeMode="cover"
          />
        ) : null}

        {message.text ? (
          <Text
            style={[
              styles.messageText,
              isOwnMessage ? styles.textOutgoing : styles.textIncoming,
            ]}
          >
            {message.text}
          </Text>
        ) : null}

        <View style={styles.metaRow}>
          <Text
            style={[
              styles.timestamp,
              isOwnMessage ? styles.timestampOutgoing : styles.timestampIncoming,
            ]}
          >
            {formatMessageTime(message.timestamp)}
          </Text>

          {isOwnMessage ? (
            <Text
              style={[
                styles.statusText,
                isSending && styles.statusSending,
                isFailed && styles.statusFailed,
              ]}
            >
              {` • ${getStatusLabel(message.status)}`}
            </Text>
          ) : null}
        </View>
      </View>

      {isOwnMessage && isFailed && onRetry ? (
        <Pressable
          onPress={() => onRetry(message)}
          style={({ pressed }) => [
            styles.retryButton,
            pressed && styles.retryButtonPressed,
          ]}
        >
          <Text style={styles.retryText}>Tap to Retry</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginVertical: 4,
    paddingHorizontal: 12,
    width: '100%',
  },
  rowOutgoing: {
    alignItems: 'flex-end',
  },
  rowIncoming: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: '78%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleOutgoing: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleIncoming: {
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bubbleFailed: {
    backgroundColor: '#991B1B',
  },
  senderName: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 4,
  },
  attachmentImage: {
    width: 210,
    height: 160,
    borderRadius: 12,
    marginBottom: 6,
    backgroundColor: colors.surfaceMuted,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 21,
    flexShrink: 1,
  },
  textOutgoing: {
    color: colors.textOnPrimary,
  },
  textIncoming: {
    color: colors.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  timestamp: {
    fontSize: 11,
  },
  timestampOutgoing: {
    color: '#E0E7FF',
  },
  timestampIncoming: {
    color: colors.textMuted,
  },
  statusText: {
    fontSize: 11,
    color: '#E0E7FF',
    fontWeight: '600',
  },
  statusSending: {
    color: '#FDE68A',
  },
  statusFailed: {
    color: '#FECACA',
  },
  retryButton: {
    marginTop: 4,
    backgroundColor: colors.errorBg,
    borderColor: colors.error,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  retryButtonPressed: {
    opacity: 0.75,
  },
  retryText: {
    color: colors.error,
    fontSize: 12,
    fontWeight: '700',
  },
});
