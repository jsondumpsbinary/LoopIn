const REQUEST_TIMEOUT_MS = 30000; // 30s so Render free-tier cold starts do not time out

let customServerUrl = '';

function normalizeServerUrl(url) {
  return typeof url === 'string'
    ? url.trim().replace(/\/+$/, '').replace(/\/api$/i, '')
    : '';
}

function getConfiguredServerUrl() {
  return normalizeServerUrl(process.env.EXPO_PUBLIC_API_URL);
}

// Use EXPO_PUBLIC_API_URL when set (e.g. EAS Preview), otherwise default to Render.
export function getDefaultServerUrl() {
  return getConfiguredServerUrl() || 'https://loopin-1a12.onrender.com';
}

export function setCustomServerUrl(url) {
  customServerUrl = normalizeServerUrl(url);
}

export function getServerUrl() {
  return normalizeServerUrl(customServerUrl || getDefaultServerUrl());
}

export function resolveImageUrl(imagePath) {
  if (!imagePath) return null;
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://') || imagePath.startsWith('file://')) {
    return imagePath;
  }
  const serverUrl = getServerUrl();
  return serverUrl ? `${serverUrl}${imagePath}` : null;
}

// Central fetch helper with timeout and clear error messages for students.
async function requestJson(endpoint, options = {}) {
  const baseUrl = getServerUrl();
  if (!baseUrl) {
    throw new Error(
      'Backend URL is not configured. Set EXPO_PUBLIC_API_URL to the public backend URL or enter a server URL in LoopIn.'
    );
  }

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
        (data && data.message) ||
        `Server error (${response.status}) from ${baseUrl}${endpoint}. Check your backend URL.`;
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