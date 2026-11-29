// SettingsScreen.js
// Shows account info and a logout button.
// Full implementation comes in Phase 10.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import colors from '../styles/colors';

export default function SettingsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Settings</Text>
      <Text style={styles.note}>Logout and preferences coming in Phase 10.</Text>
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
  note: {
    fontSize: 13,
    color: colors.textSubtle,
    fontStyle: 'italic',
    textAlign: 'center',
  },
});
