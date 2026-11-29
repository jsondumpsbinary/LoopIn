import Constants from 'expo-constants';
import { Platform } from 'react-native';

const BACKEND_PORT = 3001;
const REQUEST_TIMEOUT_MS = 8000;

let customServerUrl = '';

// Automatically picks up the Mac/PC LAN IP from Expo Go when running in dev mode.
// Falls back to Android emulator loopback (10.0.2.2) or localhost on iOS simulator.
export function getDefaultServerUrl() {
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri && typeof hostUri === 'string') {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:${BACKEND_PORT}`;
    }
  }

  if (Platform.OS === 'android') {
    return `http://10.0.2.2:${BACKEND_PORT}`;
  }

  return `http://localhost:${BACKEND_PORT}`;
}

export function setCustomServerUrl(url) {
  customServerUrl = typeof url === 'string' ? url.trim().replace(/\/+$/, '') : '';
}

export function getServerUrl() {
  return customServerUrl || getDefaultServerUrl();
}

export function resolveImageUrl(imagePath) {
  if (!imagePath) return null;
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://') || imagePath.startsWith('file://')) {
    return imagePath;
  }
  return `${getServerUrl()}${imagePath}`;
}

// Central fetch helper with timeout and clear error messages for students.
async function requestJson(endpoint, options = {}) {
  const baseUrl = getServerUrl();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${baseUrl}${endpoint}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      const errorMessage =
        (data && data.message) || `Server error (${response.status}). Please try again.`;
      throw new Error(errorMessage);
    }

    return data;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(
        `Request timed out connecting to ${baseUrl}. Make sure the Express server is running.`
      );
    }
    if (
      error.message === 'Network request failed' ||
      error.message.includes('Failed to fetch')
    ) {
      throw new Error(
        `Unable to reach LoopIn server at ${baseUrl}. Check that the server is running and both devices share the same Wi-Fi.`
      );
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function loginUser(email, password) {
  return requestJson('/api/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function fetchChats(userId) {
  const query = userId ? `?userId=${encodeURIComponent(userId)}` : '';
  return requestJson(`/api/chats${query}`);
}

export async function markChatAsRead(chatId, userId) {
  return requestJson(`/api/chats/${encodeURIComponent(chatId)}/read`, {
    method: 'POST',
    body: JSON.stringify({ userId }),
  });
}

export async function fetchMessages(chatId) {
  return requestJson(`/api/messages/${encodeURIComponent(chatId)}`);
}

export async function sendMessageRest(payload) {
  return requestJson('/api/messages', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function uploadImageAttachment(base64, mimeType) {
  return requestJson('/api/upload', {
    method: 'POST',
    body: JSON.stringify({ base64, mimeType }),
  });
}
