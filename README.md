# LoopIn

LoopIn is a student-focused real-time mobile messaging application built with **React Native (Expo)** and **Node.js (Express + Socket.IO)**. It demonstrates the core Mobile Application Development concepts covered in Lectures 13–18 in a clean, readable JavaScript codebase.

---

## Project Objectives

- Build an incremental, understandable mobile messaging application using React Native fundamentals.
- Demonstrate client-server communication using both **REST APIs (`fetch()`)** and **WebSockets (`Socket.IO`)**.
- Persist user sessions, conversation history pointers, drafts, and preferences locally using **`AsyncStorage`**.
- Integrate device capabilities including the **Photo Gallery (`expo-image-picker`)**, **Local Notifications (`expo-notifications`)**, and **App Lifecycle (`AppState`)**.

---

## Features

- **Demo Login & Session Persistence**: Log in with the demo student account; session is saved in `AsyncStorage` so the app opens directly to the chat list on restart.
- **Conversation List (`FlatList`)**: Displays classmate avatars, online indicators, last message previews, timestamps, unread badges, pull-to-refresh, and a quick-resume banner for the last opened chat.
- **Real-Time Chat Room**:
  - Outgoing messages aligned right, incoming messages aligned left, with rounded bubbles and timestamps.
  - Keyboard-aware layout (`KeyboardAvoidingView`) keeping the input bar accessible.
  - Message lifecycle states: **Sending**, **Sent (`✓`)**, and **Failed (`✗`)** with a **Tap to retry** option.
  - Socket.IO room-based real-time messaging (`joinRoom`, `sendMessage`, `newMessage`, `messageAck`) with REST fallback and automatic re-sync on reconnect.
  - Per-conversation unsent message drafts saved automatically in `AsyncStorage`.
- **Gallery Image Picker & Preview**: Requests media library permissions, handles denied/revoked/canceled states gracefully, and previews selected images before sending (local device attachment demonstration).
- **Local Notifications**: Requests notification permissions, schedules local alerts for incoming messages when not viewing that conversation, and navigates to the target `ChatRoom` when tapped.
- **AppState Lifecycle Awareness**: Detects foreground/background transitions to reconnect the socket and refresh conversation data without creating duplicate listeners.
- **Settings Screen**: Displays logged-in user details, notification preference toggle, last-opened chat info, About section, and Logout (disconnects socket and clears session).

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Mobile App** | React Native, Expo (SDK 58), JavaScript |
| **Navigation** | `@react-navigation/native`, `@react-navigation/native-stack` |
| **Local Storage** | `@react-native-async-storage/async-storage` |
| **Real-Time Client** | `socket.io-client` |
| **Device APIs** | `expo-image-picker`, `expo-notifications`, `AppState` |
| **Backend** | Node.js, Express.js, Socket.IO, CORS |
| **Data Storage** | In-memory JavaScript arrays/objects (resets on server restart) |

---

## Project Folder Structure

```text
LoopIn/
├── mobile/
│   ├── App.js                        # Root component: Socket.IO init, notification tap & AppState listeners
│   ├── app.json                      # Expo configuration
│   ├── package.json
│   └── src/
│       ├── components/
│       │   ├── ChatItem.js           # Single conversation row in ChatListScreen
│       │   ├── LoadingIndicator.js   # Reusable loading spinner
│       │   ├── MessageBubble.js      # Left/right message bubble with timestamp, status & image preview
│       │   └── MessageInput.js       # Bottom input bar with gallery & send buttons
│       ├── navigation/
│       │   └── AppNavigator.js       # Stack Navigator & shared navigationRef
│       ├── screens/
│       │   ├── LoginScreen.js        # Login form, validation, POST /api/login
│       │   ├── ChatListScreen.js     # FlatList of conversations, error/empty/retry states
│       │   ├── ChatRoomScreen.js     # Real-time chat UI, drafts, image picker, message lifecycle
│       │   └── SettingsScreen.js     # User info, notification toggle, last chat, logout
│       ├── services/
│       │   ├── api.js                # fetch() wrappers for REST endpoints & SERVER_URL
│       │   ├── socket.js             # Socket.IO client singleton (connect, getSocket, disconnect)
│       │   └── notifications.js      # Local notification permissions, scheduling & activeChatId guard
│       ├── storage/
│       │   └── storage.js            # AsyncStorage helpers (session, lastChat, drafts, preferences)
│       └── styles/
│           └── colors.js             # Shared color palette
├── server/
│   ├── server.js                     # Express + Socket.IO server entry point
│   ├── package.json
│   ├── data/
│   │   └── demoData.js               # In-memory demo user, conversations, and messages
│   └── routes/
│       ├── authRoutes.js             # POST /api/login
│       ├── chatRoutes.js             # GET /api/chats
│       └── messageRoutes.js          # GET /api/messages/:chatId, POST /api/messages
├── PROJECT_GUIDE.md                  # Student viva & concept explanation guide
└── README.md
```

---

## Application Architecture & Core Distinctions

### 1. REST Request-Response vs. Socket.IO Real-Time Communication
- **REST API (`fetch`)**: Used for one-time request-response operations such as logging in (`POST /api/login`), loading the initial conversation list (`GET /api/chats`), and loading message history (`GET /api/messages/:chatId`) when opening a chat or re-syncing after a reconnect.
- **Socket.IO**: Maintains a persistent WebSocket connection (`io(SERVER_URL)`). Used for instant, bidirectional events (`sendMessage`, `newMessage`, `messageAck`, `incomingMessageAlert`) without repeatedly polling the server.

### 2. Component State vs. Remote API Data vs. Local AsyncStorage Data
- **Component State (`useState`)**: Temporary UI state held in memory while a screen is mounted (e.g., `inputText`, `isLoading`, `selectedImageUri`). Lost when the component unmounts or the app closes.
- **Remote API Data**: Stored on the Express backend (`demoData.js`). Shared across connected clients while the server is running, but resets when the Node.js server restarts because it is stored in memory.
- **Local `AsyncStorage` Data**: Persistent key-value storage on the user's phone (`JSON.stringify` / `JSON.parse`). Survives closing and reopening the app (used for login session, last-opened chat, unsent message drafts, and notification preference).

---

## REST API Documentation

Base URL: `http://<YOUR_LOCAL_IP>:3000/api`

| Method | Endpoint | Request Body / Params | Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | — | `{ "message": "LoopIn server is running!" }` |
| `POST` | `/api/login` | `{ "email": "...", "password": "..." }` | `200`: `{ success: true, user }` / `400` or `401`: `{ success: false, message }` |
| `GET` | `/api/chats` | — | `200`: `{ success: true, chats: [...] }` |
| `GET` | `/api/messages/:chatId` | URL param `chatId` | `200`: `{ success: true, messages: [...] }` / `404`: `{ success: false }` |
| `POST` | `/api/messages` | `{ chatId, senderId, text, timestamp }` | `201`: `{ success: true, message }` / `400`: `{ success: false }` |

---

## Socket.IO Event Flow

1. **Connect**: `App.js` calls `connectSocket()` (`io(SERVER_URL)`).
2. **Join Room**: `ChatRoomScreen` emits `joinRoom` with `chatId` so messages are scoped to that conversation.
3. **Send Message**: Client adds an optimistic message (`status: 'sending'`) and emits `sendMessage` with `{ chatId, senderId, text, timestamp, tempId }`.
4. **Server Broadcast & Ack**:
   - Server stores the message in memory.
   - Server emits `messageAck` back to the sender (`status: 'sent'`).
   - Server emits `newMessage` to other clients in the room (`socket.to(chatId)`), preventing duplicates for the sender.
   - Server emits `incomingMessageAlert` to other connected clients so `ChatListScreen` refreshes and local notifications can fire.
5. **Cleanup**: On unmount, `ChatRoomScreen` emits `leaveRoom` and removes listeners with `socket.off(...)`. On logout, `SettingsScreen` calls `disconnectSocket()`.

---

## AsyncStorage Usage

| Key | Purpose |
| :--- | :--- |
| `loopin_user_session` | Persists logged-in user object (`id`, `name`, `email`) across app restarts. |
| `loopin_last_chat` | Stores `{ chatId, userName }` of the most recently opened conversation. |
| `loopin_draft_<chatId>` | Saves unsent text drafts per conversation; restored on return and cleared on send. |
| `loopin_notifications_enabled` | Stores boolean notification preference from `SettingsScreen`. |

---

## Gallery & Permission Flow

1. User taps the attachment button (`📎`) in `MessageInput`.
2. `ChatRoomScreen` checks `ImagePicker.getMediaLibraryPermissionsAsync()` and requests permission if needed.
3. **Denied / Revoked**: Shows an alert explaining why permission is needed with an option to open device Settings.
4. **Granted**: Launches `ImagePicker.launchImageLibraryAsync()`.
5. **Canceled / Empty**: Returns safely without crashing.
6. **Selected**: Displays a thumbnail preview bar above the input with **Cancel** and **Send** buttons.

---

## Notification Flow (Local vs. Remote Push)

- **Local Notifications vs. Remote Push Notifications**:
  - LoopIn implements **local notifications** using `expo-notifications` (`scheduleNotificationAsync`). When the app receives an `incomingMessageAlert` via Socket.IO, the device itself schedules an immediate local notification.
  - **Remote push notifications** (via APNs/FCM and Expo Push Service) require a custom development build (not Expo Go on SDK 53+) and server-stored push tokens. LoopIn intentionally uses reliable local notifications for the Expo Go college demo.
- **Tap Navigation**: Tapping a notification triggers `Notifications.addNotificationResponseReceivedListener` in `App.js`, which navigates via `navigationRef` to `ChatRoom` with `{ chatId, userName }`.
- **Duplicate Prevention**: `notifications.js` tracks `activeChatId` so notifications are suppressed when the user is already viewing that conversation.

---

## Installation & Running Instructions

### 1. Start the Backend
```bash
cd server
npm install
npm start
```
The Express + Socket.IO server runs on port `3000` (`http://localhost:3000`).

### 2. Configure the Server IP for Mobile
Open `mobile/src/services/api.js` and update `SERVER_URL` to your Mac's local Wi-Fi IP address (find it with `ipconfig getifaddr en0`):
```js
const SERVER_URL = 'http://192.168.1.XXX:3000';
```
*(Do not use `localhost` when testing on a physical Android phone with Expo Go.)*

### 3. Start the Mobile Application
```bash
cd mobile
npm install
npx expo start
```
Scan the QR code using **Expo Go** on your Android device (on the same Wi-Fi network as your Mac).

---

## Demo Credentials

- **Email**: `student@loopin.com`
- **Password**: `loopin123`

---

## Testing Instructions

- **REST APIs**: Use `curl` or Postman against `http://localhost:3000/api/login`, `/api/chats`, `/api/messages/chat1`, and `POST /api/messages`.
- **Real-Time Socket.IO**: Connect the mobile app to a chat room and run a second Socket.IO client script (or another device) to emit `sendMessage` to `chat1` and observe instant updates and local notifications.
- **Persistence**: Log in, type a draft in a chat, close Expo Go completely, and reopen — session, last-opened chat banner, and draft are restored.
- **Permissions**: Deny gallery/notification permissions on first prompt to verify graceful alerts and Settings deep-linking.

---

## Known Limitations

- **In-memory backend**: All messages and conversation updates are stored in JavaScript arrays in `demoData.js` and reset when `server.js` restarts.
- **Local image attachments only**: Selected images from the gallery are previewed and displayed locally on the sender's device; they are not uploaded to a file server or shared across devices.
- **Local notifications only**: Notifications are triggered locally while the app's Socket.IO connection is active, rather than via remote FCM/APNs push servers.

---

## Screenshots

*(Add screenshots from your Android device running Expo Go here before submission:)*
- Login Screen
- Chat List Screen
- Chat Room Screen (with message bubbles & image preview)
- Settings Screen
