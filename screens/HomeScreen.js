// screens/HomeScreen.js
// Main screen: shows pending and completed tasks grouped into sections.
// Refreshes whenever the tab gains focus (useFocusEffect).

import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { loadTasks } from '../services/taskStorage';
import TaskItem from '../components/TaskItem';
import PermissionBanner from '../components/PermissionBanner';
import Colors from '../constants/Colors';

export default function HomeScreen({ navigation }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Reload tasks every time this tab comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchTasks();
    }, [])
  );

  const fetchTasks = async () => {
    const stored = await loadTasks();
    setTasks(stored);
    setLoading(false);
    setRefreshing(false);
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchTasks();
  };

  // Build flat-list data with section headers
  const buildListData = () => {
    const pending = tasks.filter((t) => !t.completed);
    const completed = tasks.filter((t) => t.completed);
    const data = [];

    if (pending.length > 0) {
      data.push({ type: 'header', id: 'h-pending', title: `Pending  (${pending.length})` });
      pending.forEach((t) => data.push({ type: 'task', ...t }));
    }
    if (completed.length > 0) {
      data.push({ type: 'header', id: 'h-done', title: `Completed  (${completed.length})` });
      completed.forEach((t) => data.push({ type: 'task', ...t }));
    }

    return data;
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#4353FF', '#6B7CFF', '#8B93FF']} style={styles.hero}>
        <View style={styles.header}>
          <View style={styles.heroCopy}>
            <Text style={styles.kicker}>Today</Text>
            <Text style={styles.greeting}>TaskRemindr</Text>
            <Text style={styles.subtitle}>
              {tasks.filter((t) => !t.completed).length} task(s) pending
            </Text>
          </View>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => navigation.navigate('AddTask')}
            accessibilityLabel="Add new task"
          >
            <Ionicons name="add" size={26} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryPill}>
            <Text style={styles.summaryValue}>{tasks.length}</Text>
            <Text style={styles.summaryLabel}>Total</Text>
          </View>
          <View style={styles.summaryPill}>
            <Text style={styles.summaryValue}>{tasks.filter((t) => !t.completed).length}</Text>
            <Text style={styles.summaryLabel}>Open</Text>
          </View>
          <View style={styles.summaryPill}>
            <Text style={styles.summaryValue}>{tasks.filter((t) => t.completed).length}</Text>
            <Text style={styles.summaryLabel}>Done</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Permission warning if notifications are not granted */}
      <PermissionBanner />

      {/* Task list */}
      {tasks.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="sparkles-outline" size={34} color={Colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>All clear!</Text>
          <Text style={styles.emptySubtitle}>Create your first reminder to turn this page into a focused plan.</Text>
        </View>
      ) : (
        <FlatList
          data={buildListData()}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            if (item.type === 'header') {
              return <Text style={styles.sectionHeader}>{item.title}</Text>;
            }
            return (
              <TaskItem
                task={item}
                onPress={() =>
                  navigation.navigate('TaskDetail', { taskId: item.id })
                }
              />
            );
          }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />
          }
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  hero: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 18,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroCopy: { flex: 1, paddingRight: 12 },
  kicker: { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase', letterSpacing: 1 },
  greeting: { fontSize: 28, fontWeight: '900', color: '#fff', marginTop: 4 },
  subtitle: { fontSize: 13, color: 'rgba(255,255,255,0.88)', marginTop: 6, lineHeight: 18 },
  addBtn: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  summaryRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  summaryPill: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 18,
    paddingVertical: 12,
    alignItems: 'center',
  },
  summaryValue: { fontSize: 22, fontWeight: '900', color: '#fff' },
  summaryLabel: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.78)', marginTop: 3, textTransform: 'uppercase', letterSpacing: 0.7 },

  sectionHeader: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 6,
  },
  listContent: { paddingBottom: 24 },

  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40, marginTop: 16 },
  emptyIconWrap: {
    width: 84,
    height: 84,
    borderRadius: 28,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary, marginTop: 16 },
  emptySubtitle: {
    fontSize: 14, color: Colors.textSecondary, textAlign: 'center', marginTop: 8, lineHeight: 21,
  },
});
