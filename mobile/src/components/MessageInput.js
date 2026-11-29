// MessageInput.js
// The text input bar at the bottom of the chat screen.
// Contains: attachment button, text input, and send button.
// Receives onSend and onAttachImage callbacks from the parent screen.

import React from 'react';
import { View, TextInput, Pressable, Text, StyleSheet } from 'react-native';
import colors from '../styles/colors';

export default function MessageInput({
  value,
  onChangeText,
  onSend,
  onAttachImage,
  isSending,
  hasAttachment,
}) {
  // Prevent sending an empty message unless an image is attached
  const canSend = (value.trim().length > 0 || hasAttachment) && !isSending;

  return (
    <View style={styles.container}>
      {/* Attachment / gallery button */}
      <Pressable
        style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
        onPress={onAttachImage}
      >
        <Text style={styles.iconText}>📎</Text>
      </Pressable>

      {/* Message text input */}
      <TextInput
        style={styles.input}
        placeholder="Type a message..."
        placeholderTextColor={colors.textSubtle}
        value={value}
        onChangeText={onChangeText}
        multiline={true}
        maxLength={1000}
        returnKeyType="default"
      />

      {/* Send button */}
      <Pressable
        style={({ pressed }) => [
          styles.sendButton,
          canSend ? styles.sendButtonActive : styles.sendButtonInactive,
          pressed && canSend && styles.sendButtonPressed,
        ]}
        onPress={canSend ? onSend : null}
        disabled={!canSend}
      >
        <Text style={styles.sendButtonText}>➤</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  // Attachment icon
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    marginRight: 6,
  },
  iconButtonPressed: {
    backgroundColor: colors.border,
  },
  iconText: {
    fontSize: 20,
  },

  // Text input
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 15,
    color: colors.textDark,
    backgroundColor: colors.inputBackground,
  },

  // Send button
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  sendButtonActive: {
    backgroundColor: colors.primaryLight,
  },
  sendButtonInactive: {
    backgroundColor: colors.border,
  },
  sendButtonPressed: {
    backgroundColor: colors.primary,
  },
  sendButtonText: {
    fontSize: 16,
    color: colors.white,
  },
});
