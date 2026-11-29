# LoopIn — Student Real-Time Messaging App

LoopIn is a student-focused mobile messaging application built with **React Native (Expo)**, **React Navigation**, **AsyncStorage**, **Socket.IO**, and a lightweight **Node.js + Express** backend. It is designed to demonstrate core mobile application development concepts (navigation, REST APIs, real-time sockets, local persistence, device media permissions, local notifications, and app lifecycle awareness) in a clean, readable JavaScript codebase.

---

## Project Objectives

1. Demonstrate mobile screen design and stack navigation in React Native using plain JavaScript.
2. Separate frontend UI/services from an Express REST API and Socket.IO backend.
3. Combine initial REST data loading with real-time Socket.IO room messaging and deduplication.
4. Persist user session, last-opened conversation, message drafts, and preferences on the device with `AsyncStorage`.
5. Handle real-world device flows cleanly: permissions, gallery image selection and preview, local notifications, `AppState` foreground/background transitions, and network/message retry handling.

---

## Feature List

- **Login & Session Persistence**: Demo login (`POST /api/login`) with email/password validation, loading/error states, and automatic session restoration via `AsyncStorage`.
- **Chat List**: `FlatList`-based conversation list with online/offline status dots, unread message badges, timestamps, pull-to-refresh, retry on error, and a **Resume Last Opened Chat** card.
- **Real-Time Chat Room**: Left/right rounded message bubbles, timestamps, keyboard-aware layout (`KeyboardAvoidingView`), automatic scroll to latest message, and live Socket.IO room updates.
- **Message Lifecycle & Retry**: Optimistic `Sending...` state, `Sent` confirmation via Socket.IO acknowledgement (or REST fallback), `Failed` status when unreachable, and one-tap **Retry** without creating duplicate messages.
- **Persistent Drafts**: Unsent text per conversation is saved in `AsyncStorage`, restored on reopen, and cleared once the message is successfully sent.
- **Gallery Image Picker & Upload Preview**: Uses `expo-image-picker` with full permission handling (granted, denied, revoked, cancelled), displays a local preview with a **Cancel** option before sending, and uploads approved images to the Express server (`POST /api/upload`) so connected peers can view them.
- **Local Notifications & Tap Navigation**: Schedules local notifications (`expo-notifications`) for incoming messages when the user is not already viewing that active chat in the foreground; tapping a notification navigates straight to that `ChatRoom`.
- **AppState Awareness**: Detects background-to-foreground transitions (`AppState`), ensures the socket stays connected, and refreshes chat/message data automatically.
- **Settings Screen**: Displays logged-in profile, notification toggle + permission check + 2-second test notification button, last-opened chat info, configurable Backend Server URL, About details, and **Log Out**.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Mobile App | React Native `0.88.1`, Expo SDK `58`, Plain JavaScript |
| Navigation | `@react-navigation/native`, `@react-navigation/native-stack` |
| Local Storage | `@react-native-async-storage/async-storage` |
| Real-Time Client | `socket.io-client` |
| Device APIs | `expo-image-picker`, `expo-notifications`, `expo-constants` |
| Backend Server | Node.js, Express `5.x`, Socket.IO `4.x`, CORS |
| Data Storage | In-memory JavaScript arrays/objects on server + `AsyncStorage` on device |

---

## Project Folder Structure

```text
LoopIn/
├── mobile/
│   ├── App.js
│   ├── app.json
│   ├── package.json
│   └── src/
│       ├── components/
│       │   ├── ChatItem.js
│       │   ├── LoadingIndicator.js
│       │   ├── MessageBubble.js
│       │   └── MessageInput.js
│       ├── navigation/
│       │   └── AppNavigator.js
│       ├── screens/
│       │   ├── ChatListScreen.js
│       │   ├── ChatRoomScreen.js
│       │   ├── LoginScreen.js
│       │   └── SettingsScreen.js
│       ├── services/
│       │   ├── api.js
│       │   └── socket.js
│       ├── storage/
│       │   └── storage.js
│       └── styles/
│           └── colors.js
├── server/
│   ├── server.js
│   ├── demoSender.js
│   ├── package.json
│   ├── data/
│   │   └── demoData.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── chatRoutes.js
│   │   └── messageRoutes.js
│   └── uploads/
├── PROJECT_GUIDE.md
├── README.md
└── .gitignore
```

---

## Application Architecture & Key Distinctions

### 1. REST Request-Response vs. Socket.IO Real-Time Communication
- **REST API (`fetch()`)**: Used for one-off requests where the client asks the server for data and waits for an HTTP response — e.g., logging in (`POST /api/login`), fetching the chat list (`GET /api/chats`), loading past messages (`GET /api/messages/:chatId`), uploading an image (`POST /api/upload`), and re-syncing history after reconnecting.
- **Socket.IO (`io()`, `emit`, `on`, `off`)**: Maintains a persistent two-way connection so the server can immediately push new messages (`receive_message`, `chat_updated`) to connected clients inside a room (`join_chat`) without the mobile app repeatedly polling.

### 2. Component State vs. Remote API Data vs. Local AsyncStorage Data
- **Component State (`useState`)**: Temporary UI data while a screen is mounted (e.g., loading spinners, error banners, `messages` rendered on screen, `selectedImage` preview).
- **Remote API Data (Express Memory)**: Shared conversation history and users stored on the backend server so multiple clients see the same messages. *Resets when the backend server restarts.*
- **Local AsyncStorage Data**: Key-value data persisted on the user's phone across app restarts (logged-in user session, last-opened conversation, unsent message drafts per chat, notification preference, and optional custom server URL).

### 3. Local Notifications vs. Remote Push Notifications
- **Local Notifications (Implemented in LoopIn)**: Scheduled directly on the device by the running app using `expo-notifications` (`scheduleNotificationAsync`) when a Socket.IO message event arrives and the user is not actively viewing that chat. Works directly inside **Expo Go** on Android and iOS without Firebase/APNs setup.
- **Remote Push Notifications (Not Implemented)**: Delivered through external push services (FCM for Android, APNs for iOS) even when an app is completely closed/killed. Since Expo SDK 53+, Android remote push notifications are no longer supported in Expo Go and require a custom **development build** and push credentials.

---

## REST API Documentation

Base URL (default): `http://localhost:3001` (or `http://<your-mac-lan-ip>:3001` for physical phones).

| Method | Endpoint | Description | Request Body / Params |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Check if server is running | None |
| `POST` | `/api/login` | Validate demo student credentials | `{ "email", "password" }` |
| `GET` | `/api/chats` | List conversations for user | Optional `?userId=student-1` |
| `POST` | `/api/chats/:chatId/read` | Reset unread count for a chat | `{ "userId" }` |
| `GET` | `/api/messages/:chatId` | Fetch message history for chat | URL param `chatId` |
| `POST` | `/api/messages` | Validate, save, & broadcast message | `{ "chatId", "senderId", "text", "imagePath", "timestamp", "clientId" }` |
| `POST` | `/api/upload` | Save base64 gallery image to `/uploads` | `{ "base64", "mimeType" }` |

---

## Socket.IO Event Flow

1. Client connects via `io(SERVER_URL)` after login (`AppNavigator.js` / `socket.js`).
2. Opening a chat calls `socket.emit('join_chat', chatId)` to join that conversation's room.
3. Sending a message emits `socket.emit('send_message', payload, ackCallback)`.
4. Server validates and stores the message (deduplicating retries by `clientId`), broadcasts `io.to(chatId).emit('receive_message', savedMessage)`, emits `io.emit('chat_updated', ...)` for chat list & notifications, and acknowledges success via `ackCallback`.
5. Leaving `ChatRoomScreen` runs cleanup (`socket.off(...)` and `socket.emit('leave_chat', chatId)`).
6. Logging out calls `socket.disconnect()`.

---

## AsyncStorage Usage

Managed cleanly in `mobile/src/storage/storage.js` using `JSON.stringify()` / `JSON.parse()` with error-safe fallbacks:

- `@loopin_user_session`: Restores logged-in user on app launch.
- `@loopin_last_chat`: Saves `{ chatId, userName, isOnline, openedAt }` for quick resume on `ChatListScreen` and `SettingsScreen`.
- `@loopin_draft_<chatId>`: Saves/restores unsent message text per chat and clears it after successful sending.
- `@loopin_notifications_enabled`: Persists the notification switch setting.
- `@loopin_server_url`: Optional manual override for backend URL.

---

## Gallery & Notification Flows

### Gallery Flow (`expo-image-picker`)
1. User taps **Photo** inside `MessageInput`.
2. App checks `getMediaLibraryPermissionsAsync()` and requests permission if needed.
3. Denied, permanently denied (`Linking.openSettings()`), cancelled, and empty selections are handled with clear feedback instead of crashing.
4. Selected image appears in a preview bar above the text input with a **Cancel** button.
5. On **Send**, the app uploads base64 image data to `POST /api/upload`, receives `/uploads/<filename>`, and sends the message over Socket.IO.

### Notification Flow (`expo-notifications`)
1. After login, the app requests notification permission (if undetermined) and configures the Android `messages` channel.
2. When `chat_updated` arrives for a message sent by another user, `AppNavigator` checks whether the user is already viewing that `chatId` in the foreground (`AppState === 'active'`).
3. If not viewing that chat, `Notifications.scheduleNotificationAsync()` displays a local notification with the sender's name and message preview.
4. Tapping the notification fires `addNotificationResponseReceivedListener` (or cold-start `getLastNotificationResponseAsync`) and navigates to `ChatRoom` with `{ chatId, userName }`.

---

## Installation & Setup

### Prerequisites
- Node.js (v18+ or v20+ recommended)
- npm
- Expo Go app installed on your Android or iOS smartphone (must be on the same Wi-Fi network as your computer)

### 1. Configure the Backend URL

The mobile app reads one backend base URL from `EXPO_PUBLIC_API_URL` for REST calls, Socket.IO, image uploads, and uploaded image display. Copy `mobile/.env.example` to `mobile/.env` and set the URL:

```env
EXPO_PUBLIC_API_URL=https://your-public-loopin-backend.example.com
```

For development only, the app can auto-detect the Expo host or use the local Android emulator address when this variable is empty. A submission APK must use a publicly reachable HTTPS backend; a developer computer's `localhost` or private Wi-Fi IP will not work on another device. The backend in this repository is an Express/Socket.IO server and must be deployed to a host that supports persistent WebSocket connections and file uploads. Keep the local `.env` file private; it is ignored by Git.

### 2. Start the Backend Server (local development)

```bash
cd server
npm install
npm start
```

The backend runs on port `3001` (`http://0.0.0.0:3001`). Verify it in your browser or terminal:
```bash
curl http://localhost:3001/api/health
```

### 3. Start the Mobile Application

In a new terminal:

```bash
cd mobile
npm install
npx expo start
```

- **Physical Android/iOS Phone**: Scan the QR code shown in the terminal using **Expo Go** (Android) or the Camera app (iOS). `api.js` automatically reads your computer's LAN IP from Expo's `hostUri` (`http://<YOUR_LAN_IP>:3001`).
- **If campus Wi-Fi blocks mDNS / auto-detection**: Tap **"Server: ... (Tap to change)"** on the Login screen (or open **Settings -> Backend Server URL**) and enter `http://<YOUR_COMPUTER_LOCAL_IP>:3001`.
- **Android Emulator**: Uses `http://10.0.2.2:3001` automatically.
- **iOS Simulator**: Uses `http://localhost:3001` automatically.

### Build an installable Android APK

The Android application ID is `com.jsondumpsbinary.loopin`. The EAS `preview` profile in `mobile/eas.json` creates an installable APK (not an AAB and not an Expo Go session).

1. Deploy the Express/Socket.IO backend and verify its HTTPS health endpoint from a network outside the development computer.
2. Set `EXPO_PUBLIC_API_URL` to that public HTTPS base URL in the Expo project's **Preview** environment variables. This variable is embedded in the mobile bundle and is not a password or API secret.
3. From `mobile/`, sign in to EAS and build:

   ```bash
   npx eas-cli login
   npx eas-cli build --platform android --profile preview
   ```

4. If prompted to link or create an EAS project, use the Expo account that owns this project. Wait for the EAS build to finish and open its build page/download URL.
5. Download the generated `.apk` from that page and install it on the Android device (or use `adb install LoopIn.apk` with Android platform tools).

For local development, create `mobile/.env` from `.env.example` and set `EXPO_PUBLIC_API_URL` to the reachable backend. The preview EAS build uses the Expo **Preview** environment; configure the variable there as well. If the backend has not been deployed, the app can still be built, but login, messaging, Socket.IO, and uploaded images will not work on an external device until it has a reachable server URL. Local notifications are on-device notifications only; remote push delivery is not implemented.

---

## Demo Credentials

- **Primary Student Account**:
  - **Email**: `student@loopin.com`
  - **Password**: `loopin123`
- **Optional Second Student Account (for two-phone testing)**:
  - **Email**: `ananya@loopin.com`
  - **Password**: `loopin123`

---

## Testing Instructions

1. **Login & Session Persistence**: Sign in with `student@loopin.com` / `loopin123`, force-close Expo Go, and reopen the app — you should land directly on **LoopIn Chats** without seeing the login screen.
2. **Real-Time Messaging (Single Phone + Mac)**:
   - Open **Ananya Patel** (`chat-1`) in the mobile app.
   - In a terminal inside `server/`, run:
     ```bash
     node demoSender.js chat-1 "Hey! Testing live Socket.IO reply!"
     ```
   - The message appears immediately in `ChatRoomScreen`.
3. **Notification & Tap Navigation**:
   - Stay on `ChatListScreen` (or open another chat like `chat-2`, or minimize the app), then run:
     ```bash
     node demoSender.js chat-1 "Tap this notification to open chat-1!"
     ```
   - Or go to **Settings -> Send Test Local Notification (2s delay)** and minimize the app. Tap the notification to jump straight into that conversation.
4. **Message Failure & Retry**:
   - Stop the backend server (`Ctrl + C` in `server/`), send a message in the mobile app — it displays `Sending...` and then `Failed` with a **Tap to Retry** button.
   - Restart `npm start` in `server/` and tap **Tap to Retry** — it delivers cleanly without duplicating the message.
5. **Draft Persistence**: Type an unsent message inside a chat, press Back, reopen the chat (or restart the app) — the draft is restored; send it and the draft clears.

---

## Known Limitations

- **In-Memory Backend**: Users, conversations, and messages live in `server/data/demoData.js` arrays in RAM. Restarting the Express server resets messages back to the starter demo conversation set.
- **Local Notifications Only**: Incoming notifications rely on the Socket.IO client receiving an event while the app process is active or recently backgrounded; fully killed-app push delivery requires FCM/APNs with an Expo development build.
- **Demo Authentication**: Login checks a hardcoded list of demo student accounts without password hashing or JWT tokens, strictly for educational demonstration.

## Backend Validation

- REST and Socket.IO message creation require the sender to participate in the conversation.
- New messages require text or an allowed image attachment.
- Reused `clientId` values return the existing message instead of storing duplicates.
- Gallery uploads accept only JPEG, PNG, and WebP data and enforce a 5 MB size limit.
- Invalid base64 image data and unsupported MIME types are rejected before a file is written.

## Socket and Retry Reliability

- Chat room joins are queued and emitted after the Socket.IO connection succeeds or reconnects.
- Outgoing bubbles appear optimistically as `Sending...` and change to `Sent` only after acknowledgement or REST success.
- Failed message retries reuse the original `clientId`.
- When an image upload succeeds before message delivery fails, `/uploads/<filename>` is retained on the failed bubble so retry does not upload the image again.
