// services/api.js
// HTTP client for all communication with the TaskRemindr backend.
// Base URL and API key are loaded from .env (EXPO_PUBLIC_ prefix makes them
// accessible in Expo's managed environment without extra config).

const BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://10.0.2.2:3001';
const API_KEY = process.env.EXPO_PUBLIC_API_KEY || 'changeme';

// Shared headers sent with every request
const headers = {
  'Content-Type': 'application/json',
  'x-api-key': API_KEY,
};

// ─── Token Registration ───────────────────────────────────────────────────────

/**
 * Sends the device's Expo push token to the backend so it can send remote
 * push notifications to this device later.
 *
 * @param {string} token      - Expo push token e.g. "ExponentPushToken[xxx]"
 * @param {string} [deviceId] - Optional stable device identifier
 */
export async function registerToken(token, deviceId = 'default-device') {
  const response = await fetch(`${BASE_URL}/api/register-token`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ token, deviceId }),
  });

  if (!response.ok) {
    throw new Error(`registerToken failed: ${response.status}`);
  }

  return response.json();
}

// ─── Send Remote Notification ─────────────────────────────────────────────────

/**
 * Asks the backend to send a remote push notification to a specific device token.
 * Useful for the admin/test panel in SettingsScreen.
 *
 * @param {object} params
 * @param {string} params.token   - Target Expo push token
 * @param {string} params.title   - Notification title
 * @param {string} params.body    - Notification body text
 * @param {object} [params.data]  - Optional data payload (for navigation, IDs, etc.)
 */
export async function sendRemoteNotification({ token, title, body, data = {} }) {
  const response = await fetch(`${BASE_URL}/api/send-notification`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ token, title, body, data }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`sendRemoteNotification failed: ${response.status} ${errText}`);
  }

  return response.json();
}

/**
 * Asks the backend to broadcast a notification to ALL registered devices.
 * Demonstrates the "group send" capability required by the assignment.
 *
 * @param {object} params
 * @param {string} params.title
 * @param {string} params.body
 * @param {object} [params.data]
 */
export async function broadcastNotification({ title, body, data = {} }) {
  const response = await fetch(`${BASE_URL}/api/broadcast`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ title, body, data }),
  });

  if (!response.ok) {
    throw new Error(`broadcastNotification failed: ${response.status}`);
  }

  return response.json();
}
