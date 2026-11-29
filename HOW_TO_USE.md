# How to Use LoopIn (After Unzipping)

Follow these steps right after extracting `LoopIn.zip`.

---

## 1. Extract the Folder

If you have not extracted the archive yet:

```bash
unzip LoopIn.zip
cd LoopIn
```

Inside `LoopIn/`, you will find:
- `server/` — Node.js + Express + Socket.IO backend
- `mobile/` — Expo React Native mobile app
- `README.md` — Full technical documentation & API reference
- `PROJECT_GUIDE.md` — Viva preparation guide

---

## 2. Start the Backend Server (Terminal 1)

Open a terminal inside `LoopIn/server` and run:

```bash
cd server
npm install
npm start
```

You should see:
```text
LoopIn backend running at http://localhost:3001
```

Optional quick health check in a browser or another terminal:
```bash
curl http://localhost:3001/api/health
```

> **Note**: Keep Terminal 1 running while using the mobile app. Because this demo uses in-memory arrays (`server/data/demoData.js`), new messages reset whenever the server restarts.

---

## 3. Start the Mobile App (Terminal 2)

Open a **second** terminal inside `LoopIn/mobile` and run:

```bash
cd mobile
npm install
npx expo start
```

Wait for the Metro QR code to appear.

---

## 4. Run on Your Device or Emulator

- **Physical Android Phone (Expo Go)**:
  1. Connect your phone and computer to the **same Wi-Fi network** (or your phone's hotspot).
  2. Open **Expo Go** on Android and scan the QR code from Terminal 2.
- **Physical iPhone (Expo Go)**:
  1. Connect to the same Wi-Fi network.
  2. Scan the QR code using the iOS Camera app to open in **Expo Go**.
- **Android Emulator**: Press `a` in Terminal 2.
- **iOS Simulator (macOS)**: Press `i` in Terminal 2.

### Troubleshooting Connection Errors ("Unable to reach LoopIn server")
1. Confirm Terminal 1 (`npm start` in `server/`) is still running.
2. Confirm both devices are on the same Wi-Fi (some college/public Wi-Fi networks isolate devices; using your phone's mobile hotspot avoids this).
3. Find your computer's local IP address:
   - **macOS**: `ipconfig getifaddr en0`
   - **Windows**: `ipconfig` (look for IPv4 Address)
4. On the **Login** screen, tap **"Server: ... (Tap to change)"** (or go to **Settings -> Backend Server URL**), enter:
   ```text
   http://<YOUR_COMPUTER_IP>:3001
   ```
   and tap **Save Server URL**.

---

## 5. Demo Login & Feature Testing Checklist

### Demo Credentials
- **Email**: `student@loopin.com`
- **Password**: `loopin123`  
*(Tip: Tap **Fill Demo Account** on the Login screen.)*

Optional second student account (for two-phone testing):
- **Email**: `ananya@loopin.com`
- **Password**: `loopin123`

### Step-by-Step Demo Flow
1. **Login & Session Persistence**:
   - Log in with `student@loopin.com` / `loopin123`.
   - Completely close Expo Go and reopen it — the app restores your session from `AsyncStorage` and opens **LoopIn Chats** directly.
2. **Last-Opened Conversation & Drafts**:
   - Open **Ananya Patel** (`chat-1`), type a message without sending, go back to the chat list, and reopen `chat-1` — your draft is restored.
   - Reopening the app also shows the **Last Opened Conversation — Resume** banner.
3. **Real-Time Messaging (Single Phone + Computer)**:
   - Open a **third** terminal in `LoopIn/server` and run:
     ```bash
     node demoSender.js chat-1 "Hey! Testing live Socket.IO!"
     ```
   - While inside `chat-1`, the message appears instantly without a duplicate notification.
4. **Local Notifications & Tap Navigation**:
   - Return to **LoopIn Chats** (or open a different chat, or minimize the app) and run:
     ```bash
     node demoSender.js chat-1 "Tap this notification to open chat-1!"
     ```
   - Or open **Settings -> Send Test Local Notification (2s delay)** and minimize the app.
   - Tap the notification to jump directly to `ChatRoom`.
5. **Failed Message & Retry**:
   - Stop Terminal 1 (`Ctrl + C`), send a message in any chat (status moves from `Sending...` to `Failed`), restart `npm start` in Terminal 1, and tap **Tap to Retry**.
6. **Gallery Image Permission & Preview**:
   - Inside a chat, tap **Photo**, accept (or test denying) gallery permission, inspect the preview bar (tap **Cancel** or **Send**).
7. **Logout**:
   - Open **Settings -> Log Out** to disconnect Socket.IO, clear saved session data, and return to the Login screen.
