# TaskRemindr 🗒️

A React Native (Expo SDK 54) task reminder app that demonstrates local and remote push notifications using **Expo Notifications**.

---

## Domain & User Scenario

**Domain:** Personal productivity / task management  
**Scenario:** A user creates tasks with due dates and receives:
1. A **10-minute early reminder** (local notification, scheduled on device)
2. A **due-time alert** (local notification, scheduled on device)
3. **Server-triggered notifications** (remote push via backend) — useful for team alerts, announcements, or admin broadcasts

Tapping any notification deep-links directly into the relevant Task Detail screen.

---

## Notification Types Implemented

| Type | Trigger | Description |
|------|---------|-------------|
| Local – Reminder | 10 min before due | "Upcoming Task" alert |
| Local – Due | Exactly at due time | "Task Due!" alert |
| Remote – Single | Backend endpoint | Sends to one specific device token |
| Remote – Broadcast | Backend endpoint | Sends to all registered devices |

### Foreground / Background / Tap Handling

- **Foreground:** `Notifications.setNotificationHandler` configured to show banner + play sound. App also shows an in-app `Alert` with a "View" button.
- **Background / Killed:** Android system tray shows the notification automatically.
- **Tap:** `addNotificationResponseReceivedListener` extracts `taskId` from the notification `data` payload and calls `navigationRef.current.navigate('TaskDetail', { taskId })`.

---

## Project Structure

```
TaskRemindr/
├── App.js                      # Root component – notification wiring + navigation
├── app.json                    # Expo config with expo-notifications plugin
├── .env.example                # Environment variable template
├── .gitignore
│
├── navigation/
│   └── AppNavigator.js         # Stack + BottomTab navigator
│
├── screens/
│   ├── HomeScreen.js           # Task list with pending/completed sections
│   ├── AddTaskScreen.js        # Create task + schedule local notifications
│   ├── TaskDetailScreen.js     # View/complete/delete task, toggle notifications
│   └── SettingsScreen.js       # Permission status, push token, remote test panel
│
├── components/
│   ├── TaskItem.js             # Task list row (priority, due date, notification badge)
│   └── PermissionBanner.js     # Banner shown when notifications are denied/undetermined
│
├── notifications/
│   ├── notificationSetup.js    # Channel setup, permission request, scheduling helpers
│   └── notificationHandlers.js # Foreground handler config + listener hook
│
├── services/
│   ├── taskStorage.js          # AsyncStorage CRUD for tasks and push token
│   └── api.js                  # HTTP client for backend endpoints
│
├── constants/
│   └── Colors.js               # Centralised colour palette
│
└── backend/
    ├── server.js               # Express server – token store + Expo push API
    ├── package.json
    └── .env.example
```

---

## Backend

**Technology:** Node.js + Express  
**Recommended hosting:** [Render.com](https://render.com) (free Web Service tier)

### Endpoints

| Method | URL | Purpose |
|--------|-----|---------|
| `GET` | `/` | Health check – returns device count |
| `POST` | `/api/register-token` | App registers its Expo push token |
| `POST` | `/api/send-notification` | Send to one specific device token |
| `POST` | `/api/broadcast` | Send to ALL registered devices |
| `GET` | `/api/devices` | List all registered tokens (debug) |

All endpoints require the `x-api-key` header matching `ADMIN_API_KEY` in `backend/.env`.

### Example cURL (trigger remote notification)
```bash
curl -X POST https://your-app.onrender.com/api/send-notification \
  -H "Content-Type: application/json" \
  -H "x-api-key: your_api_key" \
  -d '{
    "token": "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]",
    "title": "Hello from server!",
    "body": "This was triggered by the backend.",
    "data": { "taskId": "some-task-id" }
  }'
```

---

## Setup & Installation

### Prerequisites
- Node.js 18+
- Expo Go app (SDK 54) installed on your Android device
- Expo account at [expo.dev](https://expo.dev) (free)

---

### 1 – Clone & Install App Dependencies

```bash
git clone https://github.com/yourusername/task-remindr.git
cd task-remindr

npm install
# Or: yarn install
```

Install Expo-managed native packages:
```bash
npx expo install \
  expo-notifications \
  expo-device \
  expo-constants \
  @react-native-async-storage/async-storage \
  @react-native-community/datetimepicker \
  @react-navigation/native \
  @react-navigation/native-stack \
  @react-navigation/bottom-tabs \
  react-native-screens \
  react-native-safe-area-context \
  react-native-get-random-values \
  uuid
```

---

### 2 – Configure Environment Variables

```bash
cp .env.example .env
```

Edit `.env`:
```
EXPO_PUBLIC_BACKEND_URL=http://YOUR_PC_LOCAL_IP:3001   # or your Render URL
EXPO_PUBLIC_API_KEY=your_api_key_here
```

> **Local testing tip:** Find your PC's IP with `ipconfig` (Windows) or `ifconfig` (Mac/Linux).  
> Your phone and PC must be on the same Wi-Fi network.

---

### 3 – Set Up EAS Project ID (required for push token on physical device)

```bash
npm install -g eas-cli
eas init
```

This creates a project on expo.dev and adds the `projectId` to `app.json` automatically.

---

### 4 – Run the Expo App

```bash
npx expo start
```

Scan the QR code with Expo Go on your Android device.

---

### 5 – Run the Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env: set ADMIN_API_KEY to match EXPO_PUBLIC_API_KEY in the app's .env
node server.js
```

Backend starts on `http://localhost:3001`.

---

### 6 – Deploy Backend to Render.com (optional, for real remote push)

1. Push the `backend/` folder to a GitHub repo.
2. Go to [render.com](https://render.com) → New → Web Service.
3. Connect the repo.
4. Set:
   - **Build command:** `npm install`
   - **Start command:** `node server.js`
5. Add environment variable `ADMIN_API_KEY` in the Render dashboard.
6. Copy the `https://your-app.onrender.com` URL into the app's `.env` as `EXPO_PUBLIC_BACKEND_URL`.

---

## Testing Notifications

### Local notifications
1. Create a task with a due time 2–5 minutes from now.
2. Enable "Reminders" toggle.
3. Tap Save Task.
4. Put the app in the background — the reminder appears in the system tray.

### Remote notifications
1. Open the **Settings** tab in the app.
2. Copy the **Expo Push Token**.
3. Paste it in the "Send to This Device" panel and tap **Send to This Device**.
4. Or use the cURL example above with Postman.

---

## Limitations

- Tested on **Android physical device** only.
- iOS requires additional APNs certificates (not set up in this submission).
- Token store is **in-memory** — restarts the backend clears all tokens. Add a database (SQLite / Supabase) for production.
- Expo Go doesn't support custom notification sounds on Android; the default system sound is used.
