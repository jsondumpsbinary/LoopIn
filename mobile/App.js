// App.js
// The root of the LoopIn app.
// Establishes the Socket.IO connection when the app starts.
// All screens share this same socket connection via the socket service.

import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import AppNavigator from './src/navigation/AppNavigator';
import { connectSocket } from './src/services/socket';

export default function App() {
  useEffect(() => {
    // Connect to the Socket.IO server when the app loads.
    // This runs once and the connection is shared across all screens.
    connectSocket();

    // Note: We don't disconnect here because the app stays connected
    // while running. We disconnect explicitly on logout instead.
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <AppNavigator />
    </>
  );
}
