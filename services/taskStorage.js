// services/taskStorage.js
// Persists tasks and the device push token to AsyncStorage (on-device storage).

import AsyncStorage from '@react-native-async-storage/async-storage';

const TASKS_KEY = '@TaskRemindr:tasks';
const TOKEN_KEY = '@TaskRemindr:pushToken';

// ─── Task CRUD ────────────────────────────────────────────────────────────────

/**
 * Loads all tasks from storage. Returns an empty array if none exist.
 * @returns {Promise<object[]>}
 */
export async function loadTasks() {
  try {
    const json = await AsyncStorage.getItem(TASKS_KEY);
    return json ? JSON.parse(json) : [];
  } catch (error) {
    console.error('loadTasks failed:', error);
    return [];
  }
}

/**
 * Saves the full task list, replacing whatever was stored.
 * @param {object[]} tasks
 */
export async function saveTasks(tasks) {
  try {
    await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error('saveTasks failed:', error);
  }
}

/**
 * Adds a new task to storage. The task object should already have a unique `id`.
 * @param {object} task
 */
export async function addTask(task) {
  const existing = await loadTasks();
  await saveTasks([task, ...existing]);
}

/**
 * Replaces a task with the same `id` in storage.
 * @param {object} updatedTask
 */
export async function updateTask(updatedTask) {
  const existing = await loadTasks();
  const updated = existing.map((t) =>
    t.id === updatedTask.id ? updatedTask : t
  );
  await saveTasks(updated);
}

/**
 * Removes a task by id from storage.
 * @param {string} taskId
 */
export async function deleteTask(taskId) {
  const existing = await loadTasks();
  await saveTasks(existing.filter((t) => t.id !== taskId));
}

/**
 * Returns a single task by id, or null if not found.
 * @param {string} taskId
 * @returns {Promise<object|null>}
 */
export async function getTaskById(taskId) {
  const tasks = await loadTasks();
  return tasks.find((t) => t.id === taskId) ?? null;
}

// ─── Push Token Storage ───────────────────────────────────────────────────────

/**
 * Persists the Expo push token locally so it can be retrieved by SettingsScreen.
 * @param {string} token
 */
export async function saveExpoPushToken(token) {
  try {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } catch (error) {
    console.error('saveExpoPushToken failed:', error);
  }
}

/**
 * Returns the locally saved Expo push token, or null if not yet registered.
 * @returns {Promise<string|null>}
 */
export async function loadExpoPushToken() {
  try {
    return await AsyncStorage.getItem(TOKEN_KEY);
  } catch (error) {
    console.error('loadExpoPushToken failed:', error);
    return null;
  }
}
