// screens/TaskDetailScreen.js
// Shows full task information. User can:
//   • Mark task as complete / incomplete
//   • Delete the task (cancels its scheduled notifications)
//   • Toggle notifications on/off
// This screen is also the deep-link destination when the user taps a notification.

import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, ActivityIndicator, Switch,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { getTaskById, updateTask, deleteTask } from '../services/taskStorage';
import {
  scheduleDueNotification,
  scheduleReminderNotification,
  cancelTaskNotifications,
  getPermissionStatus,
} from '../notifications/notificationSetup';
import Colors from '../constants/Colors';

const PRIORITY_COLOR = {
  high: Colors.danger, medium: Colors.warning, low: Colors.success,
};

function formatFull(dateString) {
  return new Date(dateString).toLocaleString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long',
    day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

export default function TaskDetailScreen({ route, navigation }) {
  const { taskId } = route.params;

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Reload task data every time the screen focuses (e.g., after editing)
  useFocusEffect(
    useCallback(() => {
      loadTask();
    }, [taskId])
  );

  const loadTask = async () => {
    const t = await getTaskById(taskId);
    if (!t) {
      Alert.alert('Not Found', 'Task no longer exists.');
      navigation.goBack();
      return;
    }
    setTask(t);
    setLoading(false);
  };

  // ─── Mark Complete / Incomplete ─────────────────────────────────────────────

  const toggleComplete = async () => {
    setActionLoading(true);
    try {
      const updated = { ...task, completed: !task.completed };

      // Cancel notifications when marking complete; re-schedule when un-completing
      if (updated.completed) {
        await cancelTaskNotifications(task.notificationIds);
        updated.notificationIds = [];
      } else if (updated.notificationsEnabled) {
        const permStatus = await getPermissionStatus();
        if (permStatus === 'granted') {
          const [rId, dId] = await Promise.all([
            scheduleReminderNotification(updated),
            scheduleDueNotification(updated),
          ]);
          updated.notificationIds = [rId, dId].filter(Boolean);
        }
      }

      await updateTask(updated);
      setTask(updated);
    } catch (e) {
      console.error('toggleComplete error:', e);
      Alert.alert('Error', 'Could not update task status.');
    } finally {
      setActionLoading(false);
    }
  };

  // ─── Toggle Notifications On/Off ────────────────────────────────────────────

  const toggleNotifications = async (value) => {
    setActionLoading(true);
    try {
      const updated = { ...task, notificationsEnabled: value };

      if (!value) {
        // User disabled notifications – cancel existing scheduled ones
        await cancelTaskNotifications(task.notificationIds);
        updated.notificationIds = [];
      } else {
        // User re-enabled – schedule new notifications if not completed
        if (!task.completed) {
          const permStatus = await getPermissionStatus();
          if (permStatus !== 'granted') {
            Alert.alert('Permission Needed', 'Grant notification permission in Settings to enable reminders.');
            setActionLoading(false);
            return;
          }
          const [rId, dId] = await Promise.all([
            scheduleReminderNotification(updated),
            scheduleDueNotification(updated),
          ]);
          updated.notificationIds = [rId, dId].filter(Boolean);
        }
      }

      await updateTask(updated);
      setTask(updated);
    } catch (e) {
      console.error('toggleNotifications error:', e);
    } finally {
      setActionLoading(false);
    }
  };

  // ─── Delete Task ────────────────────────────────────────────────────────────

  const handleDelete = () => {
    Alert.alert('Delete Task', 'Are you sure? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setActionLoading(true);
          try {
            // Cancel any pending notifications before removing from storage
            await cancelTaskNotifications(task.notificationIds);
            await deleteTask(task.id);
            navigation.goBack();
          } catch (e) {
            Alert.alert('Error', 'Could not delete task.');
          } finally {
            setActionLoading(false);
          }
        },
      },
    ]);
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const overdue = !task.completed && task.dueDate && new Date(task.dueDate) < new Date();
  const prioColor = PRIORITY_COLOR[task.priority] || Colors.warning;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <LinearGradient
        colors={task.completed ? ['#1E9E67', '#38B37A'] : overdue ? ['#E55656', '#FF7A7A'] : ['#4353FF', '#7483FF']}
        style={styles.hero}
      >
        <View style={styles.statusRow}>
          <View style={[styles.statusPill, task.completed ? styles.pillDone : (overdue ? styles.pillOverdue : styles.pillPending)]}>
            <Text style={styles.pillText}>
              {task.completed ? 'Completed' : overdue ? 'Overdue' : 'Pending'}
            </Text>
          </View>
          <View style={[styles.priorityPill, { backgroundColor: 'rgba(255,255,255,0.18)' }]}>
            <Text style={styles.priorityText}>{task.priority.toUpperCase()} PRIORITY</Text>
          </View>
        </View>

        <Text style={styles.heroTitle}>{task.title}</Text>
        {!!task.description && <Text style={styles.heroDescription}>{task.description}</Text>}
      </LinearGradient>

      <View style={styles.cardStack}>
        {task.dueDate && (
          <View style={[styles.infoCard, overdue && styles.infoCardOverdue]}>
            <Ionicons
              name="time-outline"
              size={20}
              color={overdue ? Colors.danger : Colors.primary}
            />
            <View style={{ marginLeft: 10, flex: 1 }}>
              <Text style={styles.infoLabel}>{overdue ? 'Was due' : 'Due'}</Text>
              <Text style={[styles.infoValue, overdue && { color: Colors.danger }]}>
                {formatFull(task.dueDate)}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.toggleCard}>
          <View style={styles.toggleLeft}>
            <Ionicons name="notifications-outline" size={20} color={Colors.primary} />
            <View style={{ marginLeft: 10 }}>
              <Text style={styles.toggleTitle}>Reminders</Text>
              <Text style={styles.toggleSub}>
                {task.notificationIds?.length > 0
                  ? `${task.notificationIds.filter(Boolean).length} notification(s) scheduled`
                  : 'No notifications scheduled'}
              </Text>
            </View>
          </View>
          <Switch
            value={task.notificationsEnabled}
            onValueChange={toggleNotifications}
            disabled={actionLoading || task.completed}
            trackColor={{ false: Colors.disabled, true: Colors.primaryLight }}
            thumbColor={task.notificationsEnabled ? Colors.primary : '#f4f3f4'}
          />
        </View>

        <Text style={styles.meta}>
          Created: {new Date(task.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
        </Text>

        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionBtn, task.completed ? styles.btnUndo : styles.btnComplete]}
            onPress={toggleComplete}
            disabled={actionLoading}
          >
            {actionLoading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons name={task.completed ? 'arrow-undo' : 'checkmark'} size={18} color="#fff" />
                <Text style={styles.actionBtnText}>
                  {task.completed ? 'Mark Incomplete' : 'Mark Complete'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, styles.btnDelete]}
            onPress={handleDelete}
            disabled={actionLoading}
          >
            <Ionicons name="trash-outline" size={18} color="#fff" />
            <Text style={styles.actionBtnText}>Delete Task</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, paddingBottom: 40 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  hero: {
    borderRadius: 24,
    padding: 18,
    marginBottom: 14,
  },
  statusRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  statusPill: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  pillPending: { backgroundColor: 'rgba(255,255,255,0.18)' },
  pillDone: { backgroundColor: 'rgba(255,255,255,0.18)' },
  pillOverdue: { backgroundColor: 'rgba(255,255,255,0.18)' },
  priorityPill: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  priorityText: { fontSize: 12, fontWeight: '800', color: '#fff' },
  pillText: { fontSize: 12, fontWeight: '800', color: '#fff' },

  heroTitle: { fontSize: 28, fontWeight: '900', color: '#fff', lineHeight: 34 },
  heroDescription: { fontSize: 15, color: 'rgba(255,255,255,0.9)', lineHeight: 22, marginTop: 10 },

  cardStack: { gap: 12 },

  infoCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surface, borderRadius: 18, padding: 14,
    marginBottom: 10, borderWidth: 1, borderColor: Colors.border,
  },
  infoCardOverdue: { borderColor: Colors.danger, backgroundColor: '#FFF5F5' },
  infoLabel: { fontSize: 11, color: Colors.textSecondary, fontWeight: '600', textTransform: 'uppercase' },
  infoValue: { fontSize: 14, color: Colors.textPrimary, fontWeight: '700', marginTop: 2, lineHeight: 20 },

  toggleCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.surface, borderRadius: 18, padding: 14,
    marginBottom: 10, borderWidth: 1, borderColor: Colors.border,
  },
  toggleLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  toggleTitle: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary },
  toggleSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },

  meta: { fontSize: 12, color: Colors.disabled, marginBottom: 12, marginTop: 4 },

  actions: { gap: 10, marginTop: 4 },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, borderRadius: 16, paddingVertical: 14,
  },
  btnComplete: { backgroundColor: Colors.success },
  btnUndo: { backgroundColor: Colors.warning },
  btnDelete: { backgroundColor: Colors.danger },
  actionBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
