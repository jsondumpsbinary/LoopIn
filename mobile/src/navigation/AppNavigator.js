// AppNavigator.js
// Sets up React Navigation Stack Navigator for LoopIn.
// All screens are registered here. Navigation between them uses
// navigation.navigate('ScreenName', { params }) and route.params to receive them.

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoginScreen from '../screens/LoginScreen';
import ChatListScreen from '../screens/ChatListScreen';
import ChatRoomScreen from '../screens/ChatRoomScreen';
import SettingsScreen from '../screens/SettingsScreen';
import colors from '../styles/colors';

// createNativeStackNavigator gives us the Stack and Screen components
const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    // NavigationContainer manages the navigation tree and state
    <NavigationContainer>
      <Stack.Navigator
        // Start on the Login screen
        initialRouteName="Login"
        screenOptions={{
          // Shared header style for all screens
          headerStyle: {
            backgroundColor: colors.primary,
          },
          headerTintColor: colors.white,
          headerTitleStyle: {
            fontWeight: 'bold',
            fontSize: 18,
          },
          // Android back button color
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        {/* Login screen — no header needed here */}
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />

        {/* Chat list screen */}
        <Stack.Screen
          name="ChatList"
          component={ChatListScreen}
          options={{ title: 'LoopIn' }}
        />

        {/* Chat room — the title is set dynamically from route.params.userName */}
        <Stack.Screen
          name="ChatRoom"
          component={ChatRoomScreen}
          options={({ route }) => ({
            title: route.params?.userName || 'Chat',
          })}
        />

        {/* Settings screen */}
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ title: 'Settings' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
