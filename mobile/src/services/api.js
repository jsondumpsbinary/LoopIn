// api.js
// Centralized API service for all fetch() calls to the LoopIn backend.
//
// IMPORTANT: Replace SERVER_URL with your machine's local IP address
// when testing on a physical Android device via Expo Go.
// Example: 'http://192.168.1.100:3000'
// You can NOT use 'localhost' on a phone — it refers to the phone itself.

// Your computer's local IP address (run `ipconfig getifaddr en0` on Mac to find it)
const SERVER_URL = 'http://192.168.1.100:3000'; // <-- UPDATE THIS

// ---- Login ----
// POST /api/login
// Sends email and password, returns user info on success.
async function loginUser(email, password) {
  const response = await fetch(`${SERVER_URL}/api/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  // Parse the JSON response
  const data = await response.json();
  return data;
}

// ---- Fetch Conversations ----
// GET /api/chats
// Returns the list of all demo conversations.
async function fetchChats() {
  const response = await fetch(`${SERVER_URL}/api/chats`);
  const data = await response.json();
  return data;
}

// ---- Fetch Messages ----
// GET /api/messages/:chatId
// Returns the message history for a specific conversation.
async function fetchMessages(chatId) {
  const response = await fetch(`${SERVER_URL}/api/messages/${chatId}`);
  const data = await response.json();
  return data;
}

// ---- Send Message ----
// POST /api/messages
// Sends a new message to the backend and returns the saved message.
async function sendMessage(chatId, senderId, text) {
  const response = await fetch(`${SERVER_URL}/api/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      chatId,
      senderId,
      text,
      timestamp: new Date().toISOString(),
    }),
  });

  const data = await response.json();
  return data;
}

export { SERVER_URL, loginUser, fetchChats, fetchMessages, sendMessage };
