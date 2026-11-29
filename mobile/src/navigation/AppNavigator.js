// AppNavigator.js
// Sets up React Navigation for LoopIn.
// On startup, checks AsyncStorage for a saved session.
// If a session exists, navigates directly to ChatList (skipping Login).

import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoginScreen from '../screens/LoginScreen';
import ChatListScreen from '../screens/ChatListScreen';
import ChatRoomScreen from '../screens/ChatRoomScreen';
import SettingsScreen from '../screens/SettingsScreen';
import colors from '../styles/colors';
import { getUserSession } from '../storage/storage';

const Stack = createNativeStackNavigator();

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
    <NavigationContainer>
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
              <View style={{ marginRight: 4 }}>
                {/* Settings icon (text-based for simplicity) */}
                <View
                  style={{ padding: 4 }}
                  onTouchEnd={() => navigation.navigate('Settings')}
                >
                  {/* Using a simple ⚙ symbol via Text inside View */}
                </View>
              </View>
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
