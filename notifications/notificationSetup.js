// notifications/notificationSetup.js
// Handles all Expo Notifications setup: permissions, push token, Android channel,
// and scheduling/cancelling local notifications.

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

export function isExpoGoEnvironment() {
  return Constants.appOwnership === 'expo' || Constants.executionEnvironment === 'storeClient';
}

// ─── Android Notification Channel ────────────────────────────────────────────

/**
 * Creates the "task-reminders" Android notification channel.
 * Must be called once before any notifications are scheduled (Android only).
 * Channel importance = HIGH so notifications pop on screen with sound.
 */
export async function setupNotificationChannel() {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync('task-reminders', {
    name: 'Task Reminders',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#6C63FF',
    sound: 'default',
    description: 'Notifications for upcoming and overdue tasks',
    enableVibrate: true,
    showBadge: true,
  });
}

// ─── Permission & Push Token ─────────────────────────────────────────────────

/**
 * Requests notification permission (if not already granted) and returns the
 * Expo push token string, or null if denied / not a physical device.
 *
 * Physical device is required for remote push notifications.
 * Local notifications still work on emulators.
 */
export async function registerForPushNotificationsAsync() {
  const finalStatus = await ensureNotificationPermissionAsync();

  if (finalStatus !== 'granted') {
    // Caller is responsible for showing UI feedback
    return null;
  }

  // Expo Go on SDK 53+ does not support remote push tokens.
  // Local notifications still work, so we only skip the token request here.
  if (!Device.isDevice || isExpoGoEnvironment()) {
    return null;
  }

  // Retrieve the Expo push token – projectId is required for standalone builds
  try {
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId;

    const tokenResponse = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );

    return tokenResponse.data; // e.g. "ExponentPushToken[xxxx]"
  } catch (error) {
    console.error('getExpoPushTokenAsync failed:', error.message);
    return null;
  }
}

/**
 * Requests notification permission and returns the raw status string.
 * This does not attempt to fetch a remote push token, so it is safe in Expo Go.
 */
export async function ensureNotificationPermissionAsync() {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  if (existingStatus === 'granted') {
    return existingStatus;
  }

  const { status } = await Notifications.requestPermissionsAsync();
  return status;
}

/**
 * Returns the raw permission status string: 'granted' | 'denied' | 'undetermined'.
 */
export async function getPermissionStatus() {
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

// ─── Local Notification Scheduling ───────────────────────────────────────────

/**
 * Schedules a "Task Due!" notification at the task's exact due date/time.
 * Returns the Expo notification identifier, or null if the time is in the past.
 *
 * @param {object} task  - Task object with { id, title, dueDate }
 */
export async function scheduleDueNotification(task) {
  const dueDate = new Date(task.dueDate);

  if (dueDate <= new Date()) {
    console.log('Skipping due-notification: due date is in the past');
    return null;
  }

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: '⏰ Task Due!',
      body: task.title,
      sound: 'default',
      // data payload drives deep-link navigation when notification is tapped
      data: { taskId: task.id, screen: 'TaskDetail', type: 'due' },
      android: { channelId: 'task-reminders' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: dueDate.getTime(), // fire once at exact date/time
    },
  });

  return id;
}

/**
 * Schedules a "heads-up" reminder 10 minutes before the task due time.
 * Returns the Expo notification identifier, or null if the reminder time is past.
 *
 * @param {object} task  - Task object with { id, title, dueDate }
 */
export async function scheduleReminderNotification(task) {
  const dueDate = new Date(task.dueDate);
  const reminderDate = new Date(dueDate.getTime() - 10 * 60 * 1000); // -10 min

  if (reminderDate <= new Date()) {
    console.log('Skipping reminder-notification: reminder time is in the past');
    return null;
  }

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: '📋 Upcoming Task',
      body: `"${task.title}" is due in 10 minutes`,
      sound: 'default',
      data: { taskId: task.id, screen: 'TaskDetail', type: 'reminder' },
      android: { channelId: 'task-reminders' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: reminderDate.getTime(),
    },
  });

  return id;
}

/**
 * Cancels one or more scheduled notifications by their Expo identifiers.
 * Safe to call with an empty/null array.
 *
 * @param {string[]} notificationIds  - Array of Expo notification identifiers
 */
export async function cancelTaskNotifications(notificationIds = []) {
  for (const id of notificationIds) {
    if (id) {
      try {
        await Notifications.cancelScheduledNotificationAsync(id);
      } catch (e) {
        // Notification may have already fired – ignore silently
        console.log(`Could not cancel notification ${id}:`, e.message);
      }
    }
  }
}
