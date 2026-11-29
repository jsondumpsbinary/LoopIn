# LoopIn — Project & Viva Preparation Guide

This guide explains how **LoopIn** works, why each piece is structured the way it is, and how every concept from Mobile Application Development Lectures 13–18 is applied.

---

## 1. Folder Structure Explained

- **`mobile/`**: The React Native (Expo) Android/iOS client.
  - `App.js`: Entry point. Connects the Socket.IO client, registers the notification tap listener, and listens for `AppState` (foreground/background) changes.
  - `src/navigation/AppNavigator.js`: Configures the React Navigation Stack (`Login`, `ChatList`, `ChatRoom`, `Settings`) and checks `AsyncStorage` on startup to skip Login if a session exists.
  - `src/screens/`: Full-screen components (`LoginScreen.js`, `ChatListScreen.js`, `ChatRoomScreen.js`, `SettingsScreen.js`).
  - `src/components/`: Reusable UI building blocks (`ChatItem.js`, `MessageBubble.js`, `MessageInput.js`, `LoadingIndicator.js`).
  - `src/services/`: External communication modules (`api.js` for REST `fetch()`, `socket.js` for Socket.IO, `notifications.js` for `expo-notifications`).
  - `src/storage/storage.js`: Wrapper around `AsyncStorage` for persistent local data.
  - `src/styles/colors.js`: Shared color constants.
- **`server/`**: The Node.js + Express + Socket.IO backend.
  - `server.js`: Starts the HTTP server, mounts Express REST routes, and attaches Socket.IO event handlers.
  - `routes/`: Separate route files (`authRoutes.js`, `chatRoutes.js`, `messageRoutes.js`).
  - `data/demoData.js`: In-memory JavaScript arrays/objects for demo users, conversations, and messages.

---

## 2. Main Components

- **`LoginScreen`**: Collects email and password using `TextInput`, validates them, sends `POST /api/login`, saves the returned user to `AsyncStorage`, connects Socket.IO, and navigates to `ChatList`.
- **`ChatListScreen`**: Fetches conversations from `GET /api/chats` and renders them using `FlatList` and `ChatItem`. Handles loading, empty, and error states with a Retry button.
- **`ChatRoomScreen`**: Displays message history in a `FlatList`, aligns outgoing messages right and incoming left via `MessageBubble`, handles keyboard avoidance, manages message status (`sending`, `sent`, `failed` + Retry), persists drafts, and integrates `expo-image-picker` for local image previews.
- **`SettingsScreen`**: Shows the current user, notification preference `Switch`, last-opened chat, About info, and Logout button.

---

## 3. Important React Hooks Used

- **`useState(initialValue)`**: Holds component-level state that triggers a re-render when updated (e.g., `messages`, `inputText`, `isLoading`, `error`).
- **`useEffect(callback, [deps])`**: Runs side effects when a screen mounts or when dependencies change — such as fetching API data, restoring `AsyncStorage` values, and registering/cleaning up Socket.IO, `Notifications`, and `AppState` listeners in the returned cleanup function.
- **`useRef(initialValue)`**: Holds mutable values that do **not** trigger re-renders when changed — used for `flatListRef` (scrolling to bottom), `appState` (comparing previous vs. next state), and `inputTextRef` (saving the latest draft on unmount).

---

## 4. REST API Calls (`fetch()`)

- Used for **one-time request-response** data loading:
  - `loginUser(email, password)` → `POST /api/login`
  - `fetchChats()` → `GET /api/chats`
  - `fetchMessages(chatId)` → `GET /api/messages/:chatId`
  - `sendMessage(chatId, senderId, text)` → `POST /api/messages` (used as fallback when Socket.IO is offline)
- Every call uses `async/await`, `JSON.stringify()` for request bodies, `response.json()` to parse responses, and `try/catch/finally` to handle network errors and stop loading spinners.

---

## 5. Socket.IO Real-Time Messaging

- **Connection**: `connectSocket()` calls `io(SERVER_URL, { transports: ['websocket'] })`.
- **Rooms**: When entering `ChatRoomScreen`, the client emits `joinRoom` with `chatId`. The server calls `socket.join(chatId)` so messages are only broadcast to clients in that conversation.
- **Sending & Duplicate Prevention**:
  1. The sender immediately adds an optimistic message with `tempId` and `status: 'sending'`.
  2. The server saves the message and emits `messageAck` back to **only the sender** (updating `tempId` to the real `id` and `status: 'sent'`).
  3. The server uses `socket.to(chatId).emit('newMessage', newMessage)` to broadcast to **other** clients in the room, avoiding duplicates for the sender.
  4. `handleIncomingMessage` also checks `prev.some((m) => m.id === msg.id)` before appending.
- **Cleanup & Reconnection**: `ChatRoomScreen` calls `socket.off(...)` on unmount so listeners never stack up. On `connect` (reconnect), it re-joins the room and re-fetches messages via REST. On logout, `disconnectSocket()` calls `socket.disconnect()`.

---

## 6. `AsyncStorage` Persistence

`AsyncStorage` only stores strings. Objects are serialized with `JSON.stringify()` before `AsyncStorage.setItem()` and restored with `JSON.parse()` after `AsyncStorage.getItem()`. All reads/writes are wrapped in `try/catch` to handle missing or invalid data safely.
- **Session**: `saveUserSession`, `getUserSession`, `clearUserSession`
- **Last-opened chat**: `saveLastChat`, `getLastChat`
- **Drafts**: `saveDraft`, `getDraft`, `clearDraft` (keyed per `chatId`)
- **Preferences**: `saveNotificationsEnabled`, `getNotificationsEnabled`

---

## 7. Navigation & `route.params`

- Configured with `createNativeStackNavigator()` in `AppNavigator.js`.
- `navigation.navigate('ChatRoom', { chatId: chat.id, userName: chat.userName })` passes parameters from `ChatListScreen` to `ChatRoomScreen`.
- `ChatRoomScreen` reads them via `const { chatId, userName } = route.params;`.
- `navigation.replace('ChatList')` after login and `navigation.reset(...)` on logout prevent the Android hardware back button from returning to a screen the user shouldn't re-enter.

---

## 8. Permissions (Gallery & Notifications)

- **Gallery (`expo-image-picker`)**: Calls `getMediaLibraryPermissionsAsync()`, then `requestMediaLibraryPermissionsAsync()` if needed. If denied or revoked, shows an alert with a button to open device Settings (`Linking.openSettings()`). If the user cancels (`result.canceled`), it exits cleanly.
- **Notifications (`expo-notifications`)**: Calls `getPermissionsAsync()` and `requestPermissionsAsync()`, and sets up an Android notification channel (`messages`). Denied permissions are handled gracefully without crashing.

---

## 9. `AppState` Lifecycle

- `AppState.addEventListener('change', nextAppState => ...)` detects transitions between `active` (foreground) and `background` / `inactive`.
- In `App.js`, returning to `active` reconnects the Socket.IO client if it dropped while backgrounded.
- In `ChatListScreen.js`, returning to `active` refreshes the conversation list.
- Both listeners are cleaned up with `subscription.remove()` in `useEffect` return functions.

---

## 10. Notifications & Important Functions

- `scheduleMessageNotification({ chatId, senderName, text })` in `notifications.js` checks:
  1. Is `activeChatId === chatId`? If yes, skip (no redundant alert for the open chat).
  2. Are notifications enabled in `SettingsScreen`?
  3. Is OS permission granted?
- When tapped, `Notifications.addNotificationResponseReceivedListener` in `App.js` uses `navigationRef.navigate('ChatRoom', { chatId, userName })` to open the exact conversation.
