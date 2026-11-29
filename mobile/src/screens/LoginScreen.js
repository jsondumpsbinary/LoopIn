// LoginScreen.js
// First screen the user sees.
// Connects to the Express backend via POST /api/login.
// On success, saves the session using AsyncStorage and navigates to ChatList.
// On app restart, the session is checked in AppNavigator — user skips this screen.

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import colors from '../styles/colors';
import { loginUser } from '../services/api';
import { saveUserSession } from '../storage/storage';
import { connectSocket } from '../services/socket';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  function validateInputs() {
    if (!email.trim()) {
      setErrorMessage('Please enter your email.');
      return false;
    }
    if (!email.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return false;
    }
    if (!password.trim()) {
      setErrorMessage('Please enter your password.');
      return false;
    }
    return true;
  }

  async function handleLogin() {
    setErrorMessage('');

    if (!validateInputs()) {
      return;
    }

    setIsLoading(true);

    try {
      // Call the Express backend using fetch()
      const result = await loginUser(email.trim(), password);

      if (result.success) {
        // Save the user's info locally so the session survives an app restart
        await saveUserSession(result.user);

        // Ensure Socket.IO is connected (especially after a previous logout)
        connectSocket();

        // Navigate to the chat list, replacing the login screen in the stack
        // (so back button doesn't go back to login)
        navigation.replace('ChatList', { user: result.user });
      } else {
        // Show the error message from the server
        setErrorMessage(result.message || 'Login failed. Please try again.');
      }
    } catch (error) {
      // This catches network errors (server offline, no Wi-Fi, etc.)
      console.error('[Login] Error:', error);
      setErrorMessage(
        'Cannot connect to the server. Make sure the backend is running and the IP address in api.js is correct.'
      );
    } finally {
      // Always stop the loading spinner, whether success or failure
      setIsLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Branding */}
        <View style={styles.brandContainer}>
          <View style={styles.logoBox}>
            <Text style={styles.logoText}>L</Text>
          </View>
          <Text style={styles.appName}>LoopIn</Text>
          <Text style={styles.tagline}>Stay in the loop with your classmates</Text>
        </View>

        {/* Form */}
        <View style={styles.formContainer}>
          <Text style={styles.formTitle}>Welcome Back</Text>
          <Text style={styles.formSubtitle}>Sign in to continue</Text>

          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="student@loopin.com"
              placeholderTextColor={colors.textSubtle}
              value={email}
              onChangeText={(text) => { setEmail(text); setErrorMessage(''); }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Your password"
              placeholderTextColor={colors.textSubtle}
              value={password}
              onChangeText={(text) => { setPassword(text); setErrorMessage(''); }}
              secureTextEntry={true}
            />
          </View>

          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          <Pressable
            style={({ pressed }) => [
              styles.loginButton,
              pressed && styles.loginButtonPressed,
              isLoading && styles.loginButtonDisabled,
            ]}
            onPress={handleLogin}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.white} size="small" />
            ) : (
              <Text style={styles.loginButtonText}>Log In</Text>
            )}
          </Pressable>

          <View style={styles.hintBox}>
            <Text style={styles.hintTitle}>Demo Credentials</Text>
            <Text style={styles.hintText}>Email: student@loopin.com</Text>
            <Text style={styles.hintText}>Password: loopin123</Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  logoText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: colors.white,
  },
  appName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.white,
    letterSpacing: 1,
  },
  tagline: {
    fontSize: 14,
    color: '#C5CAE9',
    marginTop: 6,
    textAlign: 'center',
  },
  formContainer: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  formTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.textDark,
    marginBottom: 4,
  },
  formSubtitle: {
    fontSize: 14,
    color: colors.textGray,
    marginBottom: 24,
  },
  inputWrapper: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textDark,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.textDark,
    backgroundColor: colors.inputBackground,
  },
  errorBox: {
    backgroundColor: '#FFEBEE',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
  },
  errorText: {
    color: colors.error,
    fontSize: 13,
  },
  loginButton: {
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  loginButtonPressed: {
    backgroundColor: colors.primary,
    opacity: 0.9,
  },
  loginButtonDisabled: {
    backgroundColor: colors.textSubtle,
  },
  loginButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  hintBox: {
    marginTop: 20,
    backgroundColor: '#E8EAF6',
    borderRadius: 10,
    padding: 12,
  },
  hintTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: colors.primaryLight,
    marginBottom: 4,
  },
  hintText: {
    fontSize: 12,
    color: colors.textGray,
    lineHeight: 18,
  },
});
