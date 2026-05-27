// notifications/notificationHandlers.js
// Configures how the app reacts to notifications in foreground, background, and on tap.
// Import this module's setup function in App.js.

import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { Alert } from 'react-native';

// ─── Foreground Notification Display Behaviour ────────────────────────────────

/**
 * Call this ONCE at the module level (outside any component) to tell Expo how
 * to display notifications when the app is in the FOREGROUND.
 *
 * shouldShowAlert: true  → shows the system-level alert banner
 * shouldPlaySound: true  → plays the notification sound
 * shouldSetBadge: true   → updates the app badge count
 */
export function configureForegroundHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

// ─── Notification Listener Hook ───────────────────────────────────────────────

/**
 * React hook that wires up two listeners:
 *  1. onReceive  – fires when a notification arrives while the app is FOREGROUND
 *  2. onResponse – fires when the user TAPS a notification (any app state)
 *
 * The hook automatically removes both listeners on unmount to prevent leaks.
 *
 * @param {function} onReceive   - Called with (notification) on foreground receipt
 * @param {function} onResponse  - Called with (response) when user taps notification
 */
export function useNotificationListeners(onReceive, onResponse) {
  const receiveRef = useRef(null);
  const responseRef = useRef(null);

  useEffect(() => {
    // Foreground notification received
    receiveRef.current = Notifications.addNotificationReceivedListener(
      (notification) => {
        if (typeof onReceive === 'function') {
          onReceive(notification);
        }
      }
    );

    // Notification tapped (foreground, background, or killed app)
    responseRef.current = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        if (typeof onResponse === 'function') {
          onResponse(response);
        }
      }
    );

    return () => {
      // Cleanup listeners on unmount
      Notifications.removeNotificationSubscription(receiveRef.current);
      Notifications.removeNotificationSubscription(responseRef.current);
    };
  }, []); // empty deps – listeners are registered once
}

// ─── Utility: Extract navigation data from a tapped notification ──────────────

/**
 * Parses the data payload of a notification response and returns { taskId }
 * if present. Used by App.js to decide where to navigate after a tap.
 *
 * @param {object} response  - Expo NotificationResponse object
 * @returns {{ taskId: string } | null}
 */
export function getNavDataFromResponse(response) {
  const data = response?.notification?.request?.content?.data;
  if (data?.taskId) {
    return { taskId: data.taskId };
  }
  return null;
}
