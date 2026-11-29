import { io } from 'socket.io-client';
import { getServerUrl } from './api';

let socket = null;
let connectedServerUrl = null;
const pendingChatRooms = new Set();

// Creates (or returns) the Socket.IO client connection to the Express server.
export function connectSocket() {
  const targetUrl = getServerUrl();
  if (!targetUrl) {
    return null;
  }

  if (socket && connectedServerUrl === targetUrl) {
    if (!socket.connected) {
      socket.connect();
    }
    return socket;
  }

  // Clean up previous socket instance if the server URL changed.
  if (socket) {
    socket.disconnect();
    socket = null;
  }

  connectedServerUrl = targetUrl;
  socket = io(targetUrl, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1500,
    timeout: 25000,
  });

  socket.on('connect', () => {
    pendingChatRooms.forEach((chatId) => {
      socket.emit('join_chat', chatId);
    });
  });

  return socket;
}

export function getSocket() {
  return socket;
}

export function joinChatRoom(chatId) {
  if (!chatId) return;

  pendingChatRooms.add(chatId);
  if (socket && socket.connected) {
    socket.emit('join_chat', chatId);
  }
}

export function leaveChatRoom(chatId) {
  if (!chatId) return;

  pendingChatRooms.delete(chatId);
  if (socket && socket.connected) {
    socket.emit('leave_chat', chatId);
  }
}

// Disconnects cleanly when the user logs out.
export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
    connectedServerUrl = null;
  }
  pendingChatRooms.clear();
}
