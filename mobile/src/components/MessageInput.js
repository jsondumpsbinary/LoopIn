import React from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import colors from '../styles/colors';

// Bottom message composer with optional gallery image preview, text box, and Send button.
export default function MessageInput({
  text,
  onChangeText,
  onSend,
  onPickImage,
  selectedImage,
  onClearImage,
  isSending,
}) {
  const canSend = (text.trim().length > 0 || Boolean(selectedImage)) && !isSending;

  return (
    <View style={styles.wrapper}>
      {selectedImage ? (
        <View style={styles.previewCard}>
          <Image
            source={{ uri: selectedImage.uri }}
            style={styles.previewImage}
            resizeMode="cover"
          />
          <View style={styles.previewDetails}>
            <Text style={styles.previewTitle}>Image ready to send</Text>
            <Text style={styles.previewSubtitle}>
              Add an optional caption or tap Send
            </Text>
          </View>
          <Pressable
            onPress={onClearImage}
            style={({ pressed }) => [
              styles.cancelImageButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.cancelImageText}>Cancel</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.inputRow}>
        <Pressable
          onPress={onPickImage}
          style={({ pressed }) => [
            styles.attachButton,
            pressed && styles.buttonPressed,
          ]}
        >
          <Text style={styles.attachButtonText}>Photo</Text>
        </Pressable>

        <TextInput
          style={styles.textInput}
          value={text}
          onChangeText={onChangeText}
          placeholder="Type a message..."
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={1000}
        />

        <Pressable
          onPress={onSend}
          disabled={!canSend}
          style={({ pressed }) => [
            styles.sendButton,
            !canSend && styles.sendButtonDisabled,
            pressed && canSend && styles.buttonPressed,
          ]}
        >
          <Text style={styles.sendButtonText}>
            {isSending ? '...' : 'Send'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    padding: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  previewImage: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: colors.surfaceMuted,
  },
  previewDetails: {
    flex: 1,
    marginHorizontal: 10,
  },
  previewTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  previewSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  cancelImageButton: {
    backgroundColor: colors.errorBg,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  cancelImageText: {
    color: colors.error,
    fontSize: 12,
    fontWeight: '700',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  attachButton: {
    backgroundColor: colors.primaryLight,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  attachButtonText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  textInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 110,
    backgroundColor: colors.surfaceMuted,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 15,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sendButton: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginLeft: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#CBD5E1',
  },
  sendButtonText: {
    color: colors.textOnPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.78,
  },
});
