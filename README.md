# TaskRemindr

GitHub repository: [SWE201_A4_02240361](https://github.com/sonamchokss/SWE201_A4_02240361)

Deployed backend: [task-reminder-backend-4fil.onrender.com](https://task-reminder-backend-4fil.onrender.com/)

TaskRemindr is a React Native app built with Expo SDK 54 for Assignment 4. It demonstrates a real task-reminder workflow using Expo Notifications for both local reminders and server-triggered remote pushes.

---

## Overview

Domain: personal productivity and task tracking.

Main flow: a user creates a task with a due date, enables reminders, receives local notifications before and at the due time, and can also receive remote pushes from the backend. Tapping a notification opens the matching task detail screen.

---

## Assignment Requirements Covered

- Task creation and management with notification toggles per task.
- Runtime notification permission request and denied/restricted messaging.
- Local notifications scheduled from the task due date.
- Notification cancel/update when a task is completed, edited, or disabled.
- Expo push token registration on a physical device or development build.
- Backend storage of device tokens and protected send endpoints.
- Remote push testing to one device or all registered devices.
- Foreground, background, and tap handling with deep-link style navigation.
- Android notification channel configuration with high importance.
- Notification payload data used to open the correct task detail screen.

---

## Notification Behavior

| Type | Trigger | Result |
|------|-------|--------|
| Local reminder | 10 minutes before due time | "Upcoming Task" reminder |
| Local due alert | At the task due time | "Task Due!" alert |
| Remote single-device push | Backend `/api/send-notification` | Sends to one Expo push token |
| Remote broadcast push | Backend `/api/broadcast` | Sends to all registered devices |

### App State Handling

- Foreground: `expo-notifications` shows the banner and sound, and the app also shows an in-app alert for immediate feedback.
- Background or closed: the notification appears in the system tray.
- Tap: the notification data payload includes `taskId`, and the app navigates to the related task detail screen.

---

## Project Structure

```text
TaskRemindr/
├── App.js
├── app.json
├── package.json
├── README.md
├── backend/
├── components/
├── constants/
├── navigation/
├── notifications/
├── screens/
└── services/
```

Key files:

- [App.js](App.js) wires notification handlers, token registration, and tap navigation.
- [notifications/notificationSetup.js](notifications/notificationSetup.js) handles permissions, Android channels, scheduling, and cancellation.
- [notifications/notificationHandlers.js](notifications/notificationHandlers.js) configures foreground behavior and notification listeners.
- [backend/server.js](backend/server.js) stores Expo push tokens and triggers remote push notifications.
- [screens/SettingsScreen.js](screens/SettingsScreen.js) shows permission status, push token, and test-send controls.

---

## Backend

Technology: Node.js + Express.

The backend keeps an in-memory device token map and forwards notification payloads to Expo’s push service.

### Environment Variables

App `.env`:

```bash
EXPO_PUBLIC_BACKEND_URL=https://task-reminder-backend-4fil.onrender.com/
EXPO_PUBLIC_API_KEY=mySecretKey123
```

Backend `backend/.env`:

```bash
ADMIN_API_KEY=mySecretKey123
PORT=3001
```

### API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| `GET` | `/` | Health check |
| `POST` | `/api/register-token` | Register or update a device Expo push token |
| `POST` | `/api/send-notification` | Send a remote push to one device |
| `POST` | `/api/broadcast` | Send a remote push to all registered devices |
| `GET` | `/api/devices` | Debug view of registered device IDs and tokens |

All write endpoints require the `x-api-key` header.

### Example cURL Request

```bash
curl -X POST https://task-reminder-backend-4fil.onrender.com/api/send-notification \
  -H "Content-Type: application/json" \
  -H "x-api-key: your_shared_api_key" \
  -d "{
    \"token\": \"ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]\",
    \"title\": \"Task Reminder\",
    \"body\": \"Your task is due soon.\",
    \"data\": { \"taskId\": \"task-123\", \"screen\": \"TaskDetail\" }
  }"
```

---

## Setup

### Prerequisites

- Node.js 18+
- Expo CLI / `npx expo`
- Expo Go on Android, or a development build / physical device for remote pushes
- An Expo account and EAS project configuration for push token generation

### Install Dependencies

From the project root:

```bash
npm install
```

From the backend folder:

```bash
cd backend
npm install
```

### Run the App

```bash
npx expo start
```

If you want Android directly:

```bash
npx expo start --android
```

### Run the Backend

```bash
cd backend
node server.js
```

The backend runs on `http://localhost:3001` by default.

### Local Device Testing Note

If you are testing on a phone, make sure the phone and PC are on the same Wi-Fi network and set `EXPO_PUBLIC_BACKEND_URL` to your PC’s LAN IP address.

---

## Important Links

- GitHub repository: https://github.com/sonamchokss/SWE201_A4_02240361
- Deployed backend: https://task-reminder-backend-4fil.onrender.com/
- Expo Notifications docs: https://docs.expo.dev/versions/latest/sdk/notifications/
- Expo push notifications overview: https://docs.expo.dev/push-notifications/overview/
- Expo app config reference: https://docs.expo.dev/workflow/configuration/
- Expo EAS Build docs: https://docs.expo.dev/build/introduction/
- Render hosting: https://render.com/
- Expo push service endpoint reference: https://docs.expo.dev/push-notifications/sending-notifications/

---

## How To Test

### Local Notifications

1. Create a task with a due date a few minutes in the future.
2. Keep notifications enabled for that task.
3. Save the task.
4. Leave the app in the background and wait for the reminder or due-time alert.

### Remote Notifications

1. Open the Settings screen.
2. Grant notification permission on a physical device or development build.
3. Copy the Expo push token shown in the app.
4. Use the in-app remote notification panel, curl, or Postman to send a push.

### Tap Handling

1. Receive a notification.
2. Tap it from the system tray or use the in-app alert action.
3. The app navigates to the related task detail screen using the notification payload.

---

## Limitations

- Remote push token registration requires a physical device or development build.
- Expo Go is fine for local notifications, but it does not support the remote push token flow used here.
- The backend token store is in-memory, so registered tokens are lost when the backend restarts.
- The app was tested on Android.

---

## Screenshots 
1. Notification settings screen showing permission status and Expo push token.

<img src="screenshot/image1.png" alt="Alt text" width="200">

2. Task list screen showing a task with notifications enabled.

<img src="screenshot/image2.png" alt="Alt text" width="200">

3. A received notification in the Android system tray showing the task reminder alert.
  
<img src="screenshot/image3.png" alt="Alt text" width="200">

4. The add-task screen with reminder scheduling controls visible.

<img src="screenshot/image4.png" alt="Alt text" width="200">

5. The task detail screen after tapping the notification, showing the correct task opened from the payload.

<img src="screenshot/image5.png" alt="Alt text" width="200">
<img src="screenshot/image6.png" alt="Alt text" width="200">
<img src="screenshot/image7.png" alt="Alt text" width="200">
<img src="screenshot/image8.png" alt="Alt text" width="200">


6. Demo showing create, schedule, receive, and tap flow.

<video src="screenshot/Demo.mp4" width="200" controls autoplay loop muted></video>