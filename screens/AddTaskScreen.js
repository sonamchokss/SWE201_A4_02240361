// screens/AddTaskScreen.js
// Form to create a new task. Lets the user set a title, description,
// priority, due date/time, and whether to schedule local notifications.

import React, { useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, ScrollView,
  TouchableOpacity, Switch, Alert, ActivityIndicator, Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import 'react-native-get-random-values'; // required before uuid
import { v4 as uuidv4 } from 'uuid';

import { addTask } from '../services/taskStorage';
import {
  scheduleDueNotification,
  scheduleReminderNotification,
  getPermissionStatus,
} from '../notifications/notificationSetup';
import Colors from '../constants/Colors';

const PRIORITIES = ['low', 'medium', 'high'];

export default function AddTaskScreen({ navigation }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 60 * 60 * 1000)); // 1 hr from now
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  // DateTimePicker visibility state (Android requires separate date/time pickers)
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const [saving, setSaving] = useState(false);

  // ─── Date/Time Picker Handlers ──────────────────────────────────────────────

  const onDateChange = (event, selected) => {
    setShowDatePicker(false);
    if (selected) {
      // Preserve the time from the current dueDate
      const updated = new Date(selected);
      updated.setHours(dueDate.getHours(), dueDate.getMinutes(), 0, 0);
      setDueDate(updated);
      // On Android, show time picker next after selecting date
      if (Platform.OS === 'android') setShowTimePicker(true);
    }
  };

  const onTimeChange = (event, selected) => {
    setShowTimePicker(false);
    if (selected) {
      const updated = new Date(dueDate);
      updated.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
      setDueDate(updated);
    }
  };

  // ─── Save Task ──────────────────────────────────────────────────────────────

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Title required', 'Please enter a task title.');
      return;
    }

    setSaving(true);

    try {
      // Build the new task object
      const task = {
        id: uuidv4(),
        title: title.trim(),
        description: description.trim(),
        priority,
        dueDate: dueDate.toISOString(),
        notificationsEnabled,
        completed: false,
        createdAt: new Date().toISOString(),
        notificationIds: [], // will store scheduled notification IDs
      };

      // Schedule local notifications if enabled
      if (notificationsEnabled) {
        const permStatus = await getPermissionStatus();
        if (permStatus !== 'granted') {
          Alert.alert(
            'Notifications Blocked',
            'Notification permission is not granted. Task saved without reminders.',
            [{ text: 'OK' }]
          );
        } else {
          // Schedule both: 10-min reminder + exact due notification
          const [reminderId, dueId] = await Promise.all([
            scheduleReminderNotification(task),
            scheduleDueNotification(task),
          ]);

          // Store notification IDs on the task so we can cancel them later
          task.notificationIds = [reminderId, dueId].filter(Boolean);
        }
      }

      await addTask(task);
      navigation.goBack();
    } catch (error) {
      console.error('handleSave error:', error);
      Alert.alert('Error', 'Failed to save task. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // ─── UI ─────────────────────────────────────────────────────────────────────

  const formatDate = (d) =>
    d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

  const formatTime = (d) =>
    d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <LinearGradient colors={['#F6F8FF', '#EEF2FF', '#F4F7FB']} style={styles.headerCard}>
        <Text style={styles.headerKicker}>New reminder</Text>
        <Text style={styles.headerTitle}>Build a task that stands out</Text>
        <Text style={styles.headerSubtitle}>Give it a clear title, a date, and a reminder path you can trust.</Text>
      </LinearGradient>

      <View style={styles.card}>
        <Text style={styles.label}>Task Title *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Submit assignment"
          value={title}
          onChangeText={setTitle}
          maxLength={80}
          returnKeyType="next"
        />

        <Text style={styles.label}>Description (optional)</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Add details..."
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
          maxLength={300}
        />

        <Text style={styles.label}>Priority</Text>
        <View style={styles.priorityRow}>
          {PRIORITIES.map((p) => (
            <TouchableOpacity
              key={p}
              style={[
                styles.priorityBtn,
                priority === p && styles.priorityBtnActive,
                priority === p && { backgroundColor: priorityColor(p) },
              ]}
              onPress={() => setPriority(p)}
            >
              <Text style={[styles.priorityText, priority === p && styles.priorityTextActive]}>
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Due Date & Time</Text>
        <View style={styles.dateRow}>
          <TouchableOpacity
            style={styles.dateBtn}
            onPress={() => setShowDatePicker(true)}
          >
            <Ionicons name="calendar-outline" size={16} color={Colors.primary} />
            <Text style={styles.dateBtnText}>{formatDate(dueDate)}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.dateBtn}
            onPress={() => setShowTimePicker(true)}
          >
            <Ionicons name="time-outline" size={16} color={Colors.primary} />
            <Text style={styles.dateBtnText}>{formatTime(dueDate)}</Text>
          </TouchableOpacity>
        </View>

        {showDatePicker && (
          <DateTimePicker
            value={dueDate}
            mode="date"
            display="default"
            minimumDate={new Date()}
            onChange={onDateChange}
          />
        )}
        {showTimePicker && (
          <DateTimePicker
            value={dueDate}
            mode="time"
            display="default"
            onChange={onTimeChange}
          />
        )}

        <View style={styles.toggleRow}>
          <View style={styles.toggleLabel}>
            <Ionicons name="notifications-outline" size={20} color={Colors.primary} />
            <View style={{ marginLeft: 10 }}>
              <Text style={styles.toggleTitle}>Enable Reminders</Text>
              <Text style={styles.toggleSubtitle}>
                10-min alert + reminder at due time
              </Text>
            </View>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
            trackColor={{ false: Colors.disabled, true: Colors.primaryLight }}
            thumbColor={notificationsEnabled ? Colors.primary : '#f4f3f4'}
          />
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={20} color="#fff" />
              <Text style={styles.saveBtnText}>Save Task</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

function priorityColor(p) {
  return { low: Colors.success, medium: Colors.warning, high: Colors.danger }[p];
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, paddingBottom: 40 },

  headerCard: {
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
  },
  headerKicker: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
  headerTitle: { fontSize: 24, fontWeight: '900', color: Colors.textPrimary, lineHeight: 30 },
  headerSubtitle: { fontSize: 13, color: Colors.textSecondary, lineHeight: 19, marginTop: 8 },

  card: {
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
  },

  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
    marginTop: 18,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  multiline: { height: 80, textAlignVertical: 'top' },

  priorityRow: { flexDirection: 'row', gap: 10 },
  priorityBtn: {
    flex: 1, paddingVertical: 11, borderRadius: 14,
    borderWidth: 1, borderColor: Colors.border,
    backgroundColor: Colors.surface, alignItems: 'center',
  },
  priorityBtnActive: { borderWidth: 0 },
  priorityText: { fontSize: 14, fontWeight: '700', color: Colors.textSecondary },
  priorityTextActive: { color: '#fff' },

  dateRow: { flexDirection: 'row', gap: 10 },
  dateBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.background, borderRadius: 14,
    borderWidth: 1, borderColor: Colors.border,
    paddingHorizontal: 12, paddingVertical: 12,
  },
  dateBtnText: { fontSize: 13, color: Colors.textPrimary, fontWeight: '700' },

  toggleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.background, borderRadius: 18, padding: 14,
    marginTop: 18, borderWidth: 1, borderColor: Colors.border,
  },
  toggleLabel: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  toggleTitle: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary },
  toggleSubtitle: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },

  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 15, marginTop: 28,
    elevation: 3,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
