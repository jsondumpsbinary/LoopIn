// AppNavigator.js
// Sets up React Navigation for LoopIn.
// On startup, checks AsyncStorage for a saved session.
// If a session exists, navigates directly to ChatList (skipping Login).

import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoginScreen from '../screens/LoginScreen';
import ChatListScreen from '../screens/ChatListScreen';
import ChatRoomScreen from '../screens/ChatRoomScreen';
import SettingsScreen from '../screens/SettingsScreen';
import colors from '../styles/colors';
import { getUserSession } from '../storage/storage';

const Stack = createNativeStackNavigator();

// Shared navigation ref so notification tap listeners can navigate from outside a screen
export const navigationRef = createNavigationContainerRef();

export default function AppNavigator() {
  // null = still checking, 'Login' or 'ChatList' = decided
  const [initialRoute, setInitialRoute] = useState(null);
  const [savedUser, setSavedUser] = useState(null);

  // Check for a saved session when the app starts
  useEffect(() => {
    checkSession();
  }, []);

  async function checkSession() {
    try {
      const user = await getUserSession();
      if (user) {
        // User was logged in before — skip the login screen
        setSavedUser(user);
        setInitialRoute('ChatList');
      } else {
        setInitialRoute('Login');
      }
    } catch (error) {
      console.error('[Navigator] Session check failed:', error);
      setInitialRoute('Login');
    }
  }

  // Show a loading spinner while checking AsyncStorage
  if (!initialRoute) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary }}>
        <ActivityIndicator size="large" color={colors.white} />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{
          headerStyle: { backgroundColor: colors.primary },
          headerTintColor: colors.white,
          headerTitleStyle: { fontWeight: 'bold', fontSize: 18 },
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />

        <Stack.Screen
          name="ChatList"
          component={ChatListScreen}
          options={({ navigation }) => ({
            title: 'LoopIn',
            headerRight: () => (
              <Pressable
                onPress={() => navigation.navigate('Settings')}
                style={{ paddingHorizontal: 8, paddingVertical: 4 }}
              >
                <Text style={{ fontSize: 18, color: colors.white }}>⚙️</Text>
              </Pressable>
            ),
          })}
          initialParams={savedUser ? { user: savedUser } : undefined}
        />

        <Stack.Screen
          name="ChatRoom"
          component={ChatRoomScreen}
          options={({ route }) => ({
            title: route.params?.userName || 'Chat',
          })}
        />

        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ title: 'Settings' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
