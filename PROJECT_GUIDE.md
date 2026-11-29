# LoopIn — Student Viva & Codebase Guide (`PROJECT_GUIDE.md`)

This guide explains how LoopIn works internally so you can clearly walk through every file, React hook, API call, Socket.IO event, and mobile capability during your evaluation / viva.

---

## 1. Folder Structure Explained

- **`server/`** — Independent Node.js + Express + Socket.IO backend.
  - `server.js`: Creates the HTTP server, attaches Express REST routes, serves uploaded images at `/uploads`, and configures Socket.IO rooms (`join_chat`, `leave_chat`, `send_message`).
  - `data/demoData.js`: Holds in-memory `users`, `chats`, and `messages` arrays, plus helper functions such as `createAndStoreMessage()` that prevent duplicate retry inserts.
  - `routes/authRoutes.js`: Handles `POST /api/login`.
  - `routes/chatRoutes.js`: Handles `GET /api/chats` and `POST /api/chats/:chatId/read`.
  - `routes/messageRoutes.js`: Handles `GET /api/messages/:chatId`, `POST /api/messages`, and `POST /api/upload`.
  - `demoSender.js`: Small test script acting as another student client so you can demonstrate real-time incoming messages and notifications using only one phone.

- **`mobile/`** — Expo React Native frontend (plain JavaScript).
  - `App.js`: Root entry component wrapping the app in `SafeAreaProvider` and `StatusBar`.
  - `src/styles/colors.js`: Shared color constants (deep navy/indigo primary palette and light chat backgrounds).
  - `src/storage/storage.js`: All `AsyncStorage` wrappers (`JSON.stringify` / `JSON.parse` with safe error handling).
  - `src/services/api.js`: Central `fetch()` wrapper, backend URL auto-detection via `expo-constants`, timeout handling, and REST helper functions.
  - `src/services/socket.js`: Socket.IO client connection manager (`connectSocket`, `joinChatRoom`, `leaveChatRoom`, `disconnectSocket`).
  - `src/navigation/AppNavigator.js`: Stack Navigator, startup session check, global notification listener/scheduler, and `AppState` foreground/background listener.
  - `src/screens/`: `LoginScreen.js`, `ChatListScreen.js`, `ChatRoomScreen.js`, `SettingsScreen.js`.
  - `src/components/`: `ChatItem.js`, `MessageBubble.js`, `MessageInput.js`, `LoadingIndicator.js`.

---

## 2. Main Components & Screens

1. **`AppNavigator.js`**:
   - Decides whether to show `Login` or the authenticated stack (`ChatList`, `ChatRoom`, `Settings`) based on `currentUser` state.
   - Uses `createNavigationContainerRef()` so tapping a notification outside screen components can navigate to `ChatRoom`.
2. **`LoginScreen.js`**:
   - Validates email and password with `useState`, sends `POST /api/login` using `fetch()`, saves the user with `saveUserSession()`, and switches to `ChatList`.
3. **`ChatListScreen.js`**:
   - Renders conversations with `FlatList` and `ChatItem`.
   - Displays a **Last Opened Conversation** resume banner restored from `AsyncStorage`.
   - Handles loading spinner, empty list message, error banner + Retry, pull-to-refresh, and live `chat_updated` socket updates.
4. **`ChatRoomScreen.js`**:
   - Reads `{ chatId, userName, isOnline }` from `route.params`.
   - Loads initial messages over REST (`GET /api/messages/:chatId`) and restores unsent drafts from `AsyncStorage`.
   - Joins the Socket.IO room for `chatId` and updates messages in real time.
   - Implements optimistic `Sending...` -> `Sent` / `Failed` + `Tap to Retry`.
   - Handles gallery image selection and preview before sending.
5. **`SettingsScreen.js`**:
   - Displays logged-in user details, notification switch & OS permission check, last-opened chat info, backend server URL editor, About section, and **Log Out**.
6. **Reusable UI Components**:
   - `ChatItem.js`: Row showing circular initials avatar, green/gray online indicator dot, name, last message, timestamp, and unread count badge.
   - `MessageBubble.js`: Left/right aligned rounded bubbles (`maxWidth: '78%'`), optional uploaded image, timestamp, sending status, and Retry button.
   - `MessageInput.js`: Image preview strip (with Cancel button), Photo picker button, multiline `TextInput`, and Send button.
   - `LoadingIndicator.js`: Centered `ActivityIndicator` + message label.

---

## 3. Important React Hooks Used

- **`useState`**: Manages component data that changes over time and updates the UI (input text, loading flags, error messages, `chats`, `messages`, `selectedImage`, `socketStatus`).
- **`useEffect`**: Runs side effects when a screen mounts or dependencies change:
  - Fetching conversations/messages from the Express server.
  - Restoring session/drafts from `AsyncStorage`.
  - Attaching Socket.IO listeners (`socket.on`) and removing them in the cleanup function (`socket.off`).
  - Registering and cleaning up `AppState` and notification tap listeners.
- **`useRef`**: Stores mutable values that must stay up-to-date inside event callbacks without causing re-renders (`flatListRef` to scroll to bottom, `activeChatIdRef` and `appStateRef` for notification checks, `inFlightClientIdsRef` to prevent double sends).

---

## 4. REST API Calls (`fetch()`)

In `mobile/src/services/api.js`, `requestJson()` wraps `fetch()` with:
- `AbortController` + `setTimeout` (`8000` ms) so unreachable servers fail cleanly instead of hanging forever.
- `headers: { 'Content-Type': 'application/json' }` and `JSON.stringify(...)` for `POST` bodies.
- Checking `response.ok`: if the server returns `400`, `401`, `404`, or `500`, it reads `data.message` and throws an `Error` that the screen displays with a **Retry** button.

---

## 5. Socket.IO Architecture

- **Connecting**: `io(SERVER_URL)` runs in `socket.js` when a user logs in.
- **Rooms**: When `ChatRoomScreen` opens, it calls `socket.emit('join_chat', chatId)`. The Express server uses `io.to(chatId).emit('receive_message', message)` so messages only go to clients viewing that conversation.
- **Sending & Acknowledgements**: `socket.emit('send_message', payload, ackCallback)` gets confirmation back from the server so the bubble changes from `Sending...` to `Sent`.
- **Preventing Duplicates**:
  - Every outgoing message gets a unique `clientId` on the client.
  - The server ignores duplicate `clientId` retries in `createAndStoreMessage()`.
  - The client's `upsertSingleMessage()` updates an existing message if `id` or `clientId` matches instead of appending a second copy.
- **Reconnection Sync**: When `socket.on('connect')` fires after a reconnect, `ChatRoomScreen` re-joins the room and calls `fetchMessages(chatId)` via REST so any messages sent while offline are synced.
- **Cleanup & Disconnect**: `useEffect` return functions call `socket.off(...)` and `leaveChatRoom(chatId)`. Logout calls `socket.disconnect()`.

---

## 6. AsyncStorage Persistence

In `mobile/src/storage/storage.js`:
- Strings (`@loopin_draft_<chatId>`) are saved directly with `AsyncStorage.setItem(key, value)`.
- JavaScript objects (`user`, `lastOpenedChat`, boolean `notificationsEnabled`) are converted to strings using `JSON.stringify()` before saving and converted back with `JSON.parse()` inside `safeJsonParse()`.
- `try/catch` guards prevent corrupted or missing storage data from crashing the app.

---

## 7. Navigation & `route.params`

- Configured in `AppNavigator.js` with `createNativeStackNavigator()`.
- **Passing data**: `ChatListScreen` calls:
  ```js
  navigation.navigate('ChatRoom', {
    chatId: chat.chatId,
    userName: chat.participantName,
    isOnline: Boolean(chat.isOnline),
  });
  ```
- **Reading data**: `ChatRoomScreen` reads `const { chatId, userName, isOnline } = route.params;`.
- **Back navigation**: Native Stack automatically handles both the top-left header Back button and Android's physical/gesture Back button.

---

## 8. Permissions (`ImagePicker` & `Notifications`)

- **Gallery (`ChatRoomScreen.js` -> `handlePickImage`)**:
  - Calls `ImagePicker.getMediaLibraryPermissionsAsync()`, then `ImagePicker.requestMediaLibraryPermissionsAsync()` if needed.
  - Handles `granted: false` by showing a clear message (and offering `Linking.openSettings()` if `canAskAgain === false`).
  - Handles `result.canceled` without treating cancellation as a crash or failure.
- **Notifications (`AppNavigator.js` & `SettingsScreen.js`)**:
  - Uses `Notifications.getPermissionsAsync()` and `Notifications.requestPermissionsAsync()`.
  - If denied, notifications are skipped gracefully and the user can enable them later in `SettingsScreen`.

---

## 9. `AppState` Lifecycle Awareness

In `AppNavigator.js`:
- `AppState.addEventListener('change', nextAppState => ...)` watches transitions between `'active'` and `'background'` / `'inactive'`.
- When returning to `'active'` while logged in, it ensures Socket.IO is connected and increments `foregroundRefreshTick`, causing `ChatListScreen` and `ChatRoomScreen` to refresh from the Express API.
- Cleaned up via `subscription.remove()` in the `useEffect` cleanup function.

---

## 10. Important Functions Quick Reference

| Function | File | Purpose |
| --- | --- | --- |
| `createAndStoreMessage` | `server/data/demoData.js` | Validates, deduplicates by `clientId`, stores message in memory, updates chat preview |
| `requestJson` | `mobile/src/services/api.js` | Timeout-protected `fetch()` helper for REST endpoints |
| `connectSocket` / `disconnectSocket` | `mobile/src/services/socket.js` | Manages the singleton Socket.IO connection |
| `saveUserSession` / `getUserSession` | `mobile/src/storage/storage.js` | Persists and restores demo login across app restarts |
| `saveMessageDraft` / `getMessageDraft` | `mobile/src/storage/storage.js` | Saves and restores unsent message text per conversation |
| `upsertSingleMessage` | `mobile/src/screens/ChatRoomScreen.js` | Updates or inserts a message without duplicates |
| `deliverMessage` | `mobile/src/screens/ChatRoomScreen.js` | Uploads optional image, sends via Socket.IO/REST, handles `Sending`/`Sent`/`Failed` |
| `handlePickImage` | `mobile/src/screens/ChatRoomScreen.js` | Requests gallery permission and sets image preview |
| `handleChatUpdated` | `mobile/src/navigation/AppNavigator.js` | Schedules a local notification if incoming message is not for the active foreground chat |

---

## 11. Reliability and Validation Details

- `joinChatRoom()` keeps chat IDs in a small pending set until the Socket.IO client connects. This prevents a room join from being lost when the room opens while the socket is still reconnecting.
- `createAndStoreMessage()` checks that `chatId`, `senderId`, text/image content, and conversation membership are valid before storing a message. The same helper is used by REST and Socket.IO sending.
- `clientId` acts as a simple retry identifier. Reusing it returns the existing message instead of creating a duplicate.
- After image upload succeeds, `ChatRoomScreen` stores the returned `/uploads/...` path on the local failed message item. A retry sends that server path instead of uploading the local file again.
- Upload requests validate MIME type, base64 format, and a 5 MB server-side byte limit.
