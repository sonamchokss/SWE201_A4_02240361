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

      {/* Title */}
      <Text style={styles.label}>Task Title *</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Submit assignment"
        value={title}
        onChangeText={setTitle}
        maxLength={80}
        returnKeyType="next"
      />

      {/* Description */}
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

      {/* Priority selector */}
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

      {/* Due Date */}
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

      {/* Native date/time pickers (visible only when triggered) */}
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

      {/* Notification toggle */}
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

      {/* Save button */}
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
    </ScrollView>
  );
}

function priorityColor(p) {
  return { low: Colors.success, medium: Colors.warning, high: Colors.danger }[p];
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, paddingBottom: 40 },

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
    borderRadius: 10,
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
    flex: 1, paddingVertical: 10, borderRadius: 8,
    borderWidth: 1, borderColor: Colors.border,
    backgroundColor: Colors.surface, alignItems: 'center',
  },
  priorityBtnActive: { borderWidth: 0 },
  priorityText: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
  priorityTextActive: { color: '#fff' },

  dateRow: { flexDirection: 'row', gap: 10 },
  dateBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.surface, borderRadius: 10,
    borderWidth: 1, borderColor: Colors.border,
    paddingHorizontal: 12, paddingVertical: 12,
  },
  dateBtnText: { fontSize: 13, color: Colors.textPrimary, fontWeight: '500' },

  toggleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.surface, borderRadius: 12, padding: 14,
    marginTop: 18, borderWidth: 1, borderColor: Colors.border,
  },
  toggleLabel: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  toggleTitle: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  toggleSubtitle: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },

  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, backgroundColor: Colors.primary, borderRadius: 12,
    paddingVertical: 15, marginTop: 28,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
