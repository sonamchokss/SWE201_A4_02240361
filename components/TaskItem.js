// components/TaskItem.js
// Renders a single task row in the HomeScreen list.
// Shows title, due date/time, priority badge, and notification indicator.

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/Colors';

const PRIORITY_CONFIG = {
  high:   { label: 'High',   color: Colors.danger,  bg: '#FFF0F0' },
  medium: { label: 'Medium', color: Colors.warning,  bg: '#FFF8E1' },
  low:    { label: 'Low',    color: Colors.success,  bg: '#F0FFF0' },
};

/**
 * Formats a Date-parseable string into "Jan 5 · 2:30 PM" style.
 */
function formatDue(dateString) {
  const d = new Date(dateString);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Returns true if the task is overdue (due date in the past and not completed).
 */
function isOverdue(task) {
  return !task.completed && task.dueDate && new Date(task.dueDate) < new Date();
}

export default function TaskItem({ task, onPress }) {
  const priority = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;
  const overdue = isOverdue(task);

  return (
    <TouchableOpacity
      style={[styles.card, task.completed && styles.cardCompleted]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      {/* Left accent bar by priority */}
      <View style={[styles.accent, { backgroundColor: priority.color }]} />

      <View style={styles.content}>
        {/* Title row */}
        <View style={styles.titleRow}>
          <Text
            style={[styles.title, task.completed && styles.titleDone]}
            numberOfLines={1}
          >
            {task.title}
          </Text>
          {task.notificationsEnabled && !task.completed && (
            <Ionicons
              name="notifications"
              size={14}
              color={Colors.primary}
              style={styles.bellIcon}
            />
          )}
        </View>

        {/* Description (optional) */}
        {!!task.description && (
          <Text style={styles.description} numberOfLines={1}>
            {task.description}
          </Text>
        )}

        {/* Footer: priority badge + due date */}
        <View style={styles.footer}>
          <View style={[styles.badge, { backgroundColor: priority.bg }]}>
            <Text style={[styles.badgeText, { color: priority.color }]}>
              {priority.label}
            </Text>
          </View>

          {task.dueDate && (
            <View style={styles.dueRow}>
              <Ionicons
                name="time-outline"
                size={12}
                color={overdue ? Colors.danger : Colors.textSecondary}
              />
              <Text
                style={[
                  styles.dueText,
                  overdue && styles.dueOverdue,
                ]}
              >
                {overdue ? 'Overdue · ' : ''}{formatDue(task.dueDate)}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Completed checkmark */}
      {task.completed && (
        <Ionicons name="checkmark-circle" size={24} color={Colors.success} style={styles.check} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    marginHorizontal: 12,
    marginVertical: 6,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
  },
  cardCompleted: { opacity: 0.7 },
  accent: { width: 6 },
  content: { flex: 1, paddingHorizontal: 14, paddingVertical: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  title: { flex: 1, fontSize: 16, fontWeight: '800', color: Colors.textPrimary },
  titleDone: { textDecorationLine: 'line-through', color: Colors.textSecondary },
  bellIcon: { marginLeft: 4 },
  description: { fontSize: 13, color: Colors.textSecondary, marginBottom: 8, lineHeight: 18 },
  footer: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  badgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.2 },
  dueRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  dueText: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  dueOverdue: { color: Colors.danger, fontWeight: '600' },
  check: { alignSelf: 'center', marginRight: 12 },
});
