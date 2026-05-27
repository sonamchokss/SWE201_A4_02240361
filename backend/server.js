// backend/server.js
// Minimal Express backend for TaskRemindr.
// Responsibilities:
//   1. Store Expo push tokens sent by the app (in-memory; swap for a DB in production).
//   2. Expose authenticated endpoints to trigger remote push notifications via Expo's HTTP API.
//   3. Support single-device and broadcast sends.
//
// Security: All write endpoints require the x-api-key header to match ADMIN_API_KEY in .env.

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// ─── In-memory token store ────────────────────────────────────────────────────
// Maps deviceId → Expo push token. Replace with a real DB for production.
const tokenStore = new Map(); // deviceId → token

// ─── API Key Middleware ───────────────────────────────────────────────────────
const ADMIN_API_KEY = process.env.ADMIN_API_KEY || 'changeme';

function requireApiKey(req, res, next) {
  const key = req.headers['x-api-key'];
  if (!key || key !== ADMIN_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized: invalid or missing x-api-key header' });
  }
  next();
}

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    service: 'TaskRemindr Backend',
    status: 'running',
    registeredDevices: tokenStore.size,
  });
});

// ─── Register Push Token ──────────────────────────────────────────────────────
/**
 * POST /api/register-token
 * Body: { token: string, deviceId: string }
 * Saves or updates the push token for a device.
 * Protected by API key.
 */
app.post('/api/register-token', requireApiKey, (req, res) => {
  const { token, deviceId } = req.body;

  if (!token || !deviceId) {
    return res.status(400).json({ error: 'Missing token or deviceId' });
  }

  if (!token.startsWith('ExponentPushToken')) {
    return res.status(400).json({ error: 'Invalid Expo push token format' });
  }

  tokenStore.set(deviceId, token);
  console.log(`[Register] deviceId=${deviceId}  token=${token}`);

  res.json({ success: true, message: 'Token registered', deviceId, deviceCount: tokenStore.size });
});

// ─── Send Notification to a Single Device ────────────────────────────────────
/**
 * POST /api/send-notification
 * Body: { token, title, body, data? }
 * Sends a push notification to the given Expo push token via Expo's HTTP Push API.
 * Protected by API key.
 */
app.post('/api/send-notification', requireApiKey, async (req, res) => {
  const { token, title, body, data = {} } = req.body;

  if (!token || !title || !body) {
    return res.status(400).json({ error: 'Missing required fields: token, title, body' });
  }

  try {
    const result = await sendExpoPush([{ to: token, title, body, data, sound: 'default' }]);
    console.log(`[Send] to=${token}  title="${title}"`);
    res.json({ success: true, result });
  } catch (error) {
    console.error('[Send] Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// ─── Broadcast to All Registered Devices ─────────────────────────────────────
/**
 * POST /api/broadcast
 * Body: { title, body, data? }
 * Sends a push notification to every registered device.
 * Protected by API key.
 */
app.post('/api/broadcast', requireApiKey, async (req, res) => {
  const { title, body, data = {} } = req.body;

  if (!title || !body) {
    return res.status(400).json({ error: 'Missing required fields: title, body' });
  }

  const tokens = Array.from(tokenStore.values());

  if (tokens.length === 0) {
    return res.json({ success: true, count: 0, message: 'No devices registered' });
  }

  // Build one message per registered token
  const messages = tokens.map((token) => ({
    to: token,
    title,
    body,
    data,
    sound: 'default',
  }));

  try {
    // Expo accepts up to 100 messages per request – chunk if needed
    const results = await sendExpoPush(messages);
    console.log(`[Broadcast] sent to ${tokens.length} device(s)  title="${title}"`);
    res.json({ success: true, count: tokens.length, results });
  } catch (error) {
    console.error('[Broadcast] Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// ─── List Registered Devices (debug/admin) ────────────────────────────────────
/**
 * GET /api/devices
 * Returns the list of registered device IDs and their tokens.
 * Protected by API key.
 */
app.get('/api/devices', requireApiKey, (req, res) => {
  const devices = [];
  tokenStore.forEach((token, deviceId) => {
    devices.push({ deviceId, token });
  });
  res.json({ count: devices.length, devices });
});

// ─── Expo Push API Helper ──────────────────────────────────────────────────────
/**
 * Sends an array of push notification messages to Expo's push service.
 * Expo batches up to 100 messages per request; this function chunks automatically.
 *
 * @param {object[]} messages  Array of Expo push message objects
 * @returns {Promise<object>}  Expo API response
 */
async function sendExpoPush(messages) {
  // Chunk into groups of 100 (Expo limit)
  const chunks = chunkArray(messages, 100);
  const allResults = [];

  for (const chunk of chunks) {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'Accept-Encoding': 'gzip, deflate',
      },
      body: JSON.stringify(chunk),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Expo push API error ${response.status}: ${text}`);
    }

    const json = await response.json();
    allResults.push(...(json.data || []));
  }

  return allResults;
}

function chunkArray(arr, size) {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`TaskRemindr backend running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/`);
});
