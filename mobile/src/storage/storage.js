import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage keys used across the LoopIn app
const KEYS = {
  USER_SESSION: '@loopin_user_session',
  LAST_CHAT: '@loopin_last_chat',
  NOTIFICATIONS_ENABLED: '@loopin_notifications_enabled',
  SERVER_URL_OVERRIDE: '@loopin_server_url',
  DRAFT_PREFIX: '@loopin_draft_',
};

// Safely parse JSON strings so corrupted or missing data never crashes the app.
function safeJsonParse(rawValue, fallback = null) {
  if (!rawValue) return fallback;
  try {
    return JSON.parse(rawValue);
  } catch (error) {
    console.warn('AsyncStorage JSON parse error:', error);
    return fallback;
  }
}

// --- A. Login Session ---
export async function saveUserSession(user) {
  try {
    await AsyncStorage.setItem(KEYS.USER_SESSION, JSON.stringify(user));
  } catch (error) {
    console.warn('Failed to save user session:', error);
  }
}

export async function getUserSession() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.USER_SESSION);
    const parsed = safeJsonParse(raw, null);
    // Validate expected fields so incomplete objects are treated as no session.
    if (parsed && parsed.id && parsed.email) {
      return parsed;
    }
    return null;
  } catch (error) {
    console.warn('Failed to read user session:', error);
    return null;
  }
}

export async function clearUserSession() {
  try {
    await AsyncStorage.removeItem(KEYS.USER_SESSION);
    await AsyncStorage.removeItem(KEYS.LAST_CHAT);
  } catch (error) {
    console.warn('Failed to clear user session:', error);
  }
}

// --- B. Last-Opened Conversation ---
export async function saveLastOpenedChat(chatInfo) {
  try {
    await AsyncStorage.setItem(KEYS.LAST_CHAT, JSON.stringify(chatInfo));
  } catch (error) {
    console.warn('Failed to save last opened chat:', error);
  }
}

export async function getLastOpenedChat() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.LAST_CHAT);
    const parsed = safeJsonParse(raw, null);
    if (parsed && parsed.chatId && parsed.userName) {
      return parsed;
    }
    return null;
  } catch (error) {
    console.warn('Failed to load last opened chat:', error);
    return null;
  }
}

// --- C. Message Drafts (per conversation) ---
export async function saveMessageDraft(chatId, text) {
  if (!chatId) return;
  const key = `${KEYS.DRAFT_PREFIX}${chatId}`;
  try {
    if (!text || text.length === 0) {
      await AsyncStorage.removeItem(key);
    } else {
      await AsyncStorage.setItem(key, text);
    }
  } catch (error) {
    console.warn('Failed to save message draft:', error);
  }
}

export async function getMessageDraft(chatId) {
  if (!chatId) return '';
  const key = `${KEYS.DRAFT_PREFIX}${chatId}`;
  try {
    const draft = await AsyncStorage.getItem(key);
    return draft || '';
  } catch (error) {
    console.warn('Failed to load message draft:', error);
    return '';
  }
}

export async function clearMessageDraft(chatId) {
  if (!chatId) return;
  try {
    await AsyncStorage.removeItem(`${KEYS.DRAFT_PREFIX}${chatId}`);
  } catch (error) {
    console.warn('Failed to clear message draft:', error);
  }
}

// --- D. Preferences (Notifications & Optional Server URL) ---
export async function saveNotificationPreference(enabled) {
  try {
    await AsyncStorage.setItem(
      KEYS.NOTIFICATIONS_ENABLED,
      JSON.stringify(Boolean(enabled))
    );
  } catch (error) {
    console.warn('Failed to save notification preference:', error);
  }
}

export async function getNotificationPreference() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.NOTIFICATIONS_ENABLED);
    if (raw === null) return true; // Enabled by default
    const parsed = safeJsonParse(raw, true);
    return typeof parsed === 'boolean' ? parsed : true;
  } catch (error) {
    console.warn('Failed to load notification preference:', error);
    return true;
  }
}

export async function saveServerUrlOverride(url) {
  try {
    const trimmed = typeof url === 'string' ? url.trim() : '';
    if (!trimmed) {
      await AsyncStorage.removeItem(KEYS.SERVER_URL_OVERRIDE);
    } else {
      await AsyncStorage.setItem(KEYS.SERVER_URL_OVERRIDE, trimmed);
    }
  } catch (error) {
    console.warn('Failed to save server URL:', error);
  }
}

export async function getServerUrlOverride() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SERVER_URL_OVERRIDE);
    return raw || '';
  } catch (error) {
    console.warn('Failed to read server URL:', error);
    return '';
  }
}
