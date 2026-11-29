// LoginScreen.js
// This is the first screen the user sees.
// It shows the LoopIn branding, email and password inputs,
// and a login button. It uses useState to manage what the user types.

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

export default function LoginScreen({ navigation }) {
  // State for the two input fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // State for showing a loading spinner and error messages
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Basic input validation before hitting the API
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
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return false;
    }
    return true;
  }

  // Called when the Login button is pressed
  function handleLogin() {
    // Clear any previous error
    setErrorMessage('');

    if (!validateInputs()) {
      return;
    }

    // Show spinner while we wait for the server
    setIsLoading(true);

    // We will connect this to the real API in Phase 5.
    // For now, simulate a 1-second delay and then navigate.
    setTimeout(() => {
      setIsLoading(false);
      // Placeholder — will be replaced with real fetch() call
      setErrorMessage('Backend not connected yet. Coming in Phase 5!');
    }, 1000);
  }

  return (
    // KeyboardAvoidingView moves the content up when the keyboard opens
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* ---- Branding Section ---- */}
        <View style={styles.brandContainer}>
          {/* Simple text-based logo */}
          <View style={styles.logoBox}>
            <Text style={styles.logoText}>L</Text>
          </View>
          <Text style={styles.appName}>LoopIn</Text>
          <Text style={styles.tagline}>Stay in the loop with your classmates</Text>
        </View>

        {/* ---- Login Form ---- */}
        <View style={styles.formContainer}>
          <Text style={styles.formTitle}>Welcome Back</Text>
          <Text style={styles.formSubtitle}>Sign in to continue</Text>

          {/* Email Input */}
          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="student@loopin.com"
              placeholderTextColor={colors.textSubtle}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                setErrorMessage(''); // clear error when user types
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {/* Password Input */}
          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Your password"
              placeholderTextColor={colors.textSubtle}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                setErrorMessage(''); // clear error when user types
              }}
              secureTextEntry={true}
            />
          </View>

          {/* Error Message — only shown when errorMessage is not empty */}
          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Login Button */}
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

          {/* Demo credentials hint */}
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

  // Branding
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

  // Form card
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

  // Input fields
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

  // Error box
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

  // Login button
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

  // Demo hint box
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
