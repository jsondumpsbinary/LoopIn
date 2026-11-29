// MessageBubble.js
// Renders a single message in the chat.
// Outgoing messages (sent by the current user) appear on the RIGHT.
// Incoming messages (from others) appear on the LEFT.
// Shows message text, timestamp, and sending status.

import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import colors from '../styles/colors';

export default function MessageBubble({ message, currentUserId }) {
  // Determine if this message was sent by the current user
  const isOutgoing = message.senderId === currentUserId;

  // Format the ISO timestamp into a readable time (e.g. "10:35 AM")
  function formatTime(timestamp) {
    if (!timestamp) return '';
    try {
      const date = new Date(timestamp);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }

  // Show the sending status for outgoing messages
  function renderStatus() {
    if (!isOutgoing) return null;

    if (message.status === 'sending') {
      return <Text style={styles.statusSending}>Sending...</Text>;
    } else if (message.status === 'failed') {
      return <Text style={styles.statusFailed}>Failed ✗</Text>;
    } else {
      return <Text style={styles.statusSent}>✓</Text>;
    }
  }

  return (
    // Align the whole row left or right depending on who sent it
    <View style={[styles.row, isOutgoing ? styles.rowOutgoing : styles.rowIncoming]}>
      <View
        style={[
          styles.bubble,
          isOutgoing ? styles.bubbleOutgoing : styles.bubbleIncoming,
        ]}
      >
        {/* Image preview — if the message has a local image URI */}
        {message.imageUri ? (
          <View style={styles.imageContainer}>
            <Image
              source={{ uri: message.imageUri }}
              style={styles.messageImage}
              resizeMode="cover"
            />
            <Text
              style={[
                styles.imageNote,
                isOutgoing ? styles.imageNoteOutgoing : styles.imageNoteIncoming,
              ]}
            >
              Local image preview (stored on this device)
            </Text>
          </View>
        ) : null}

        {/* Message text — wraps to multiple lines if long */}
        {message.text ? (
          <Text
            style={[
              styles.messageText,
              isOutgoing ? styles.messageTextOutgoing : styles.messageTextIncoming,
            ]}
          >
            {message.text}
          </Text>
        ) : null}

        {/* Timestamp and status row */}
        <View style={styles.metaRow}>
          <Text
            style={[
              styles.timestamp,
              isOutgoing ? styles.timestampOutgoing : styles.timestampIncoming,
            ]}
          >
            {formatTime(message.timestamp)}
          </Text>
          {renderStatus()}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 12,
    paddingVertical: 3,
    flexDirection: 'row',
  },
  rowOutgoing: {
    justifyContent: 'flex-end',
  },
  rowIncoming: {
    justifyContent: 'flex-start',
  },

  bubble: {
    maxWidth: '75%', // Bubbles don't go full width — leaves room on the other side
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  bubbleOutgoing: {
    backgroundColor: colors.sentBubble,
    borderBottomRightRadius: 4, // Slight point toward the right
  },
  bubbleIncoming: {
    backgroundColor: colors.receivedBubble,
    borderBottomLeftRadius: 4,  // Slight point toward the left
    borderWidth: 1,
    borderColor: colors.border,
  },

  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  messageTextOutgoing: {
    color: colors.white,
  },
  messageTextIncoming: {
    color: colors.textDark,
  },

  imageContainer: {
    marginBottom: 6,
  },
  messageImage: {
    width: 200,
    height: 150,
    borderRadius: 10,
    backgroundColor: '#E0E0E0',
  },
  imageNote: {
    fontSize: 10,
    fontStyle: 'italic',
    marginTop: 4,
  },
  imageNoteOutgoing: {
    color: '#BBDEFB',
  },
  imageNoteIncoming: {
    color: colors.textGray,
  },

  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  timestamp: {
    fontSize: 11,
  },
  timestampOutgoing: {
    color: 'rgba(255,255,255,0.7)',
  },
  timestampIncoming: {
    color: colors.textSubtle,
  },

  // Message status indicators
  statusSending: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.6)',
    fontStyle: 'italic',
  },
  statusSent: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.8)',
  },
  statusFailed: {
    fontSize: 11,
    color: '#FF8A80',
    fontWeight: 'bold',
  },
});
