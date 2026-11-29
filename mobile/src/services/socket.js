// socket.js
// Manages the Socket.IO connection for real-time messaging.
//
// We keep a single socket instance here (module-level variable).
// All screens that need real-time updates import and use this same instance.
//
// Key Socket.IO concepts used:
// - io()          : creates the socket connection
// - socket.emit() : sends an event to the server
// - socket.on()   : listens for events from the server
// - socket.off()  : removes a specific event listener
// - socket.disconnect() : closes the connection

import { io } from 'socket.io-client';
import { SERVER_URL } from './api';

// The single shared socket instance — null until connectSocket() is called
let socket = null;

// Connect to the Socket.IO server
function connectSocket() {
  // Don't create a new connection if one already exists
  if (socket && socket.connected) {
    console.log('[Socket] Already connected');
    return socket;
  }

  console.log('[Socket] Connecting to:', SERVER_URL);

  // Create the socket connection
  socket = io(SERVER_URL, {
    transports: ['websocket'], // Use WebSocket directly (more reliable on mobile)
    reconnection: true,       // Automatically try to reconnect if disconnected
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
  });

  // Log connection events for debugging
  socket.on('connect', () => {
    console.log('[Socket] Connected. ID:', socket.id);
  });

  socket.on('disconnect', (reason) => {
    console.log('[Socket] Disconnected. Reason:', reason);
  });

  socket.on('connect_error', (error) => {
    console.error('[Socket] Connection error:', error.message);
  });

  socket.on('reconnect', (attemptNumber) => {
    console.log('[Socket] Reconnected after', attemptNumber, 'attempt(s)');
  });

  return socket;
}

// Get the existing socket instance (used by screens)
function getSocket() {
  return socket;
}

// Disconnect the socket — called on logout
function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
    console.log('[Socket] Disconnected by user');
  }
}

export { connectSocket, getSocket, disconnectSocket };
