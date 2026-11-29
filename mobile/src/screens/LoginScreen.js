import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getServerUrl, loginUser, setCustomServerUrl } from '../services/api';
import { saveServerUrlOverride, saveUserSession } from '../storage/storage';
import colors from '../styles/colors';

export default function LoginScreen({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Optional server URL editor for testing across different campus Wi-Fi networks
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverInput, setServerInput] = useState(getServerUrl());

  function handleFillDemo() {
    setEmail('student@loopin.com');
    setPassword('loopin123');
    setErrorMessage('');
  }

  async function handleSaveServerUrl() {
    setCustomServerUrl(serverInput);
    await saveServerUrlOverride(serverInput);
    setShowServerConfig(false);
    setErrorMessage('');
  }

  async function handleLogin() {
    const trimmedEmail = email.trim();
    setErrorMessage('');

    if (!trimmedEmail) {
      setErrorMessage('Please enter your student email address.');
      return;
    }

    if (!trimmedEmail.includes('@') || !trimmedEmail.includes('.')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await loginUser(trimmedEmail, password);
      if (response && response.success && response.user) {
        await saveUserSession(response.user);
        onLoginSuccess(response.user);
      } else {
        setErrorMessage('Unexpected response from server.');
      }
    } catch (error) {
      setErrorMessage(error.message || 'Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandSection}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoText}>LI</Text>
          </View>
          <Text style={styles.appTitle}>LoopIn</Text>
          <Text style={styles.appSubtitle}>
            Campus Student Messaging • MAD Lab Project
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Welcome back</Text>
          <Text style={styles.cardSubtitle}>
            Sign in with your demo student account to view your chats.
          </Text>

          {errorMessage ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Student Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="student@loopin.com"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
            autoCorrect={false}
          />

          <Text style={styles.label}>Password</Text>
          <View style={styles.passwordRow}>
            <TextInput
              style={styles.passwordInput}
              value={password}
              onChangeText={setPassword}
              placeholder="Enter password"
              placeholderTextColor={colors.textMuted}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
            <Pressable
              onPress={() => setShowPassword((prev) => !prev)}
              style={styles.togglePasswordBtn}
            >
              <Text style={styles.togglePasswordText}>
                {showPassword ? 'Hide' : 'Show'}
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={handleLogin}
            disabled={isLoading}
            style={({ pressed }) => [
              styles.loginButton,
              isLoading && styles.loginButtonDisabled,
              pressed && !isLoading && styles.pressed,
            ]}
          >
            {isLoading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={colors.textOnPrimary} />
                <Text style={styles.loginButtonText}>Signing In...</Text>
              </View>
            ) : (
              <Text style={styles.loginButtonText}>Log In</Text>
            )}
          </Pressable>

          <View style={styles.demoBox}>
            <Text style={styles.demoTitle}>Demo Student Credentials</Text>
            <Text style={styles.demoLine}>Email: student@loopin.com</Text>
            <Text style={styles.demoLine}>Password: loopin123</Text>
            <Pressable
              onPress={handleFillDemo}
              style={({ pressed }) => [
                styles.fillDemoBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.fillDemoText}>Fill Demo Account</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.serverFooter}>
          <Pressable onPress={() => setShowServerConfig((prev) => !prev)}>
            <Text style={styles.serverLink}>
              {showServerConfig
                ? 'Hide Backend Server URL'
                : `Server: ${getServerUrl()} (Tap to change)`}
            </Text>
          </Pressable>

          {showServerConfig ? (
            <View style={styles.serverBox}>
              <Text style={styles.serverHint}>
                Enter your computer’s local IP URL if running on a physical phone:
              </Text>
              <TextInput
                style={styles.serverInput}
                value={serverInput}
                onChangeText={setServerInput}
                placeholder="http://192.168.1.10:3001"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Pressable
                onPress={handleSaveServerUrl}
                style={({ pressed }) => [
                  styles.saveServerBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.saveServerText}>Save Server URL</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.primaryDark,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  brandSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoBadge: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#818CF8',
  },
  logoText: {
    color: colors.textOnPrimary,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 1,
  },
  appTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.textOnPrimary,
    letterSpacing: 0.5,
  },
  appSubtitle: {
    fontSize: 13,
    color: '#C7D2FE',
    marginTop: 4,
    textAlign: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
  },
  cardTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  cardSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: 16,
  },
  errorBanner: {
    backgroundColor: colors.errorBg,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    color: colors.error,
    fontSize: 13,
    fontWeight: '600',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.textPrimary,
    marginBottom: 14,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    marginBottom: 18,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.textPrimary,
  },
  togglePasswordBtn: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  togglePasswordText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  loginButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loginButtonText: {
    color: colors.textOnPrimary,
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
  demoBox: {
    marginTop: 18,
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  demoTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
    marginBottom: 4,
  },
  demoLine: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  fillDemoBtn: {
    marginTop: 8,
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  fillDemoText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  serverFooter: {
    marginTop: 16,
    alignItems: 'center',
  },
  serverLink: {
    color: '#C7D2FE',
    fontSize: 12,
    textAlign: 'center',
  },
  serverBox: {
    width: '100%',
    backgroundColor: '#312E81',
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
  },
  serverHint: {
    color: '#E0E7FF',
    fontSize: 12,
    marginBottom: 8,
  },
  serverInput: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  saveServerBtn: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  saveServerText: {
    color: colors.textOnPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
