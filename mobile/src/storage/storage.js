// storage.js
// Helper functions for AsyncStorage — persistent local storage on the device.
//
// AsyncStorage stores key-value pairs as strings.
// For objects, we use JSON.stringify() to convert to string before saving,
// and JSON.parse() to convert back when reading.
//
// Data stored here survives app restarts — unlike component state (useState)
// which resets every time the app closes.

import AsyncStorage from '@react-native-async-storage/async-storage';

// Keys used for AsyncStorage — using constants avoids typos
const KEYS = {
  USER_SESSION: 'loopin_user_session',
  LAST_CHAT: 'loopin_last_chat',
  DRAFT_PREFIX: 'loopin_draft_', // draft_{chatId} for per-conversation drafts
  NOTIFICATIONS_ENABLED: 'loopin_notifications_enabled',
};

// ---- A. Login Session ----

// Save user info after successful login
async function saveUserSession(user) {
  try {
    // Convert the user object to a JSON string before saving
    await AsyncStorage.setItem(KEYS.USER_SESSION, JSON.stringify(user));
  } catch (error) {
    console.error('[Storage] Failed to save user session:', error);
  }
}

// Read the saved user session when the app opens
async function getUserSession() {
  try {
    const value = await AsyncStorage.getItem(KEYS.USER_SESSION);
    if (value === null) {
      return null; // No session saved
    }
    // Convert the JSON string back to a JavaScript object
    return JSON.parse(value);
  } catch (error) {
    console.error('[Storage] Failed to read user session:', error);
    return null;
  }
}

// Remove the session on logout
async function clearUserSession() {
  try {
    await AsyncStorage.removeItem(KEYS.USER_SESSION);
  } catch (error) {
    console.error('[Storage] Failed to clear user session:', error);
  }
}

// ---- B. Last-Opened Conversation ----

// Save the most recently opened chat
async function saveLastChat(chatId, userName) {
  try {
    await AsyncStorage.setItem(KEYS.LAST_CHAT, JSON.stringify({ chatId, userName }));
  } catch (error) {
    console.error('[Storage] Failed to save last chat:', error);
  }
}

// Read which chat was last opened
async function getLastChat() {
  try {
    const value = await AsyncStorage.getItem(KEYS.LAST_CHAT);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error('[Storage] Failed to read last chat:', error);
    return null;
  }
}

// ---- C. Message Drafts ----

// Save the unsent draft text for a specific conversation
async function saveDraft(chatId, draftText) {
  try {
    await AsyncStorage.setItem(KEYS.DRAFT_PREFIX + chatId, draftText);
  } catch (error) {
    console.error('[Storage] Failed to save draft:', error);
  }
}

// Read the saved draft for a conversation
async function getDraft(chatId) {
  try {
    const value = await AsyncStorage.getItem(KEYS.DRAFT_PREFIX + chatId);
    return value || ''; // Return empty string if no draft exists
  } catch (error) {
    console.error('[Storage] Failed to read draft:', error);
    return '';
  }
}

// Clear the draft after a message is successfully sent
async function clearDraft(chatId) {
  try {
    await AsyncStorage.removeItem(KEYS.DRAFT_PREFIX + chatId);
  } catch (error) {
    console.error('[Storage] Failed to clear draft:', error);
  }
}

// ---- D. Notification Preference ----

async function saveNotificationsEnabled(enabled) {
  try {
    await AsyncStorage.setItem(KEYS.NOTIFICATIONS_ENABLED, JSON.stringify(enabled));
  } catch (error) {
    console.error('[Storage] Failed to save notifications preference:', error);
  }
}

async function getNotificationsEnabled() {
  try {
    const value = await AsyncStorage.getItem(KEYS.NOTIFICATIONS_ENABLED);
    // Default to true if no preference is saved
    return value !== null ? JSON.parse(value) : true;
  } catch (error) {
    return true;
  }
}

export {
  saveUserSession,
  getUserSession,
  clearUserSession,
  saveLastChat,
  getLastChat,
  saveDraft,
  getDraft,
  clearDraft,
  saveNotificationsEnabled,
  getNotificationsEnabled,
};
