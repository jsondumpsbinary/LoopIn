// ChatRoomScreen.js
// The main chat interface. Receives chatId and userName via route.params.
// This is a placeholder — full implementation comes in Phase 6.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import colors from '../styles/colors';

export default function ChatRoomScreen({ route }) {
  // route.params contains the values passed from ChatListScreen
  const { chatId, userName } = route.params;

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Chat Room</Text>
      <Text style={styles.subText}>Talking to: {userName}</Text>
      <Text style={styles.subText}>Chat ID: {chatId}</Text>
      <Text style={styles.note}>Full chat interface coming in Phase 6.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: 24,
  },
  text: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.textDark,
    marginBottom: 12,
  },
  subText: {
    fontSize: 15,
    color: colors.textGray,
    marginBottom: 6,
  },
  note: {
    marginTop: 20,
    fontSize: 13,
    color: colors.textSubtle,
    fontStyle: 'italic',
    textAlign: 'center',
  },
});
