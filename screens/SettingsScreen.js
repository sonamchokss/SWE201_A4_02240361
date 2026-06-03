// screens/SettingsScreen.js
// Displays:
//   • Notification permission status (with deep-link to device settings)
//   • Device's Expo push token (for testing)
//   • Button to re-request permission
//   • Panel to send a remote push notification via the backend (test/admin flow)
//   • Button to broadcast to all devices

import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, Clipboard, Linking, Switch,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { loadExpoPushToken } from '../services/taskStorage';
import { getPermissionStatus, registerForPushNotificationsAsync } from '../notifications/notificationSetup';
import { sendRemoteNotification, broadcastNotification } from '../services/api';
import Colors from '../constants/Colors';

const STATUS_COLOR = {
  granted: Colors.success,
  denied: Colors.danger,
  undetermined: Colors.warning,
};

const STATUS_ICON = {
  granted: 'checkmark-circle',
  denied: 'close-circle',
  undetermined: 'help-circle',
};

export default function SettingsScreen() {
  const [permStatus, setPermStatus] = useState(null);
  const [pushToken, setPushToken] = useState(null);
  const [permLoading, setPermLoading] = useState(false);

  // Remote notification test panel state
  const [remoteTitle, setRemoteTitle] = useState('Hello from backend!');
  const [remoteBody, setRemoteBody] = useState('This is a server-triggered notification.');
  const [sending, setSending] = useState(false);
  const [broadcasting, setBroadcasting] = useState(false);

  // Load permission status and push token whenever the tab is focused
  useFocusEffect(
    useCallback(() => {
      loadStatus();
    }, [])
  );

  const loadStatus = async () => {
    const [status, token] = await Promise.all([
      getPermissionStatus(),
      loadExpoPushToken(),
    ]);
    setPermStatus(status);
    setPushToken(token);
  };

  // ─── Re-request Permission ──────────────────────────────────────────────────

  const requestPermission = async () => {
    setPermLoading(true);
    try {
      const token = await registerForPushNotificationsAsync();
      if (token) {
        setPushToken(token);
        setPermStatus('granted');
        Alert.alert('✅ Permission Granted', 'Push notifications are enabled!');
      } else {
        const status = await getPermissionStatus();
        setPermStatus(status);
        if (status === 'denied') {
          Alert.alert(
            'Permission Denied',
            'Open device Settings and enable notifications for TaskRemindr.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open Settings', onPress: () => Linking.openSettings() },
            ]
          );
        }
      }
    } finally {
      setPermLoading(false);
    }
  };

  // ─── Copy Push Token ────────────────────────────────────────────────────────

  const copyToken = () => {
    if (pushToken) {
      Clipboard.setString(pushToken);
      Alert.alert('Copied!', 'Push token copied to clipboard.');
    }
  };

  // ─── Send Remote Notification (single device) ───────────────────────────────

  const handleSendRemote = async () => {
    if (!pushToken) {
      Alert.alert(
        'No Expo Push Token',
        'Remote push notifications need a real Expo push token. Use a physical device or development build, then reopen the app after granting permission.'
      );
      return;
    }
    if (!remoteTitle.trim() || !remoteBody.trim()) {
      Alert.alert('Required', 'Please enter both title and body.');
      return;
    }

    setSending(true);
    try {
      await sendRemoteNotification({
        token: pushToken,
        title: remoteTitle.trim(),
        body: remoteBody.trim(),
        data: { screen: 'Tasks', source: 'admin-panel' },
      });
      Alert.alert('✅ Sent!', 'Remote notification dispatched via backend.');
    } catch (error) {
      console.error('sendRemoteNotification error:', error);
      Alert.alert('Error', `Failed to send: ${error.message}`);
    } finally {
      setSending(false);
    }
  };

  // ─── Broadcast to All Devices ───────────────────────────────────────────────

  const handleBroadcast = async () => {
    Alert.alert(
      'Broadcast Notification',
      'Send this notification to ALL registered devices?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Broadcast',
          onPress: async () => {
            setBroadcasting(true);
            try {
              const res = await broadcastNotification({
                title: remoteTitle.trim() || 'Broadcast Message',
                body: remoteBody.trim() || 'Hello from TaskRemindr!',
                data: { source: 'broadcast' },
              });
              Alert.alert('✅ Broadcast Sent', `Delivered to ${res.count ?? 'all'} device(s).`);
            } catch (error) {
              Alert.alert('Error', `Broadcast failed: ${error.message}`);
            } finally {
              setBroadcasting(false);
            }
          },
        },
      ]
    );
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  const statusColor = STATUS_COLOR[permStatus] ?? Colors.textSecondary;
  const statusIcon = STATUS_ICON[permStatus] ?? 'help-circle';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <LinearGradient colors={['#101828', '#344054', '#4353FF']} style={styles.headerCard}>
        <Text style={styles.pageKicker}>Controls</Text>
        <Text style={styles.pageTitle}>Settings & Testing</Text>
        <Text style={styles.pageSubtitle}>Manage permissions, inspect tokens, and fire test notifications.</Text>
      </LinearGradient>

      {/* ── Permission Status Card ── */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Notification Permission</Text>
        <View style={styles.statusRow}>
          <Ionicons name={statusIcon} size={22} color={statusColor} />
          <Text style={[styles.statusText, { color: statusColor }]}>
            {permStatus ? permStatus.charAt(0).toUpperCase() + permStatus.slice(1) : 'Checking...'}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.btn, styles.btnSecondary, permLoading && styles.btnDisabled]}
          onPress={requestPermission}
          disabled={permLoading || permStatus === 'granted'}
        >
          {permLoading
            ? <ActivityIndicator color={Colors.primary} size="small" />
            : <Text style={styles.btnSecondaryText}>
                {permStatus === 'granted' ? '✓ Permission Granted' : 'Request Permission'}
              </Text>
          }
        </TouchableOpacity>
      </View>

      {/* ── Push Token Card ── */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Expo Push Token</Text>
        <Text style={styles.hint}>Required for server-triggered remote notifications.</Text>
        {pushToken ? (
          <>
            <Text style={styles.tokenText} numberOfLines={2} selectable>
              {pushToken}
            </Text>
            <TouchableOpacity style={[styles.btn, styles.btnSecondary]} onPress={copyToken}>
              <Ionicons name="copy-outline" size={15} color={Colors.primary} />
              <Text style={styles.btnSecondaryText}>Copy Token</Text>
            </TouchableOpacity>
          </>
        ) : (
          <Text style={styles.noToken}>
            No token yet. Remote push tokens require a development build or a physical device outside Expo Go.
          </Text>
        )}
      </View>

      {/* ── Remote Notification Test Panel ── */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🔧 Remote Notification Panel</Text>
        <Text style={styles.hint}>
          Triggers a server-sent push notification via the backend. Use this to test remote flows.
        </Text>

        <Text style={styles.inputLabel}>Title</Text>
        <TextInput
          style={styles.input}
          value={remoteTitle}
          onChangeText={setRemoteTitle}
          placeholder="Notification title"
          maxLength={100}
        />

        <Text style={styles.inputLabel}>Body</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={remoteBody}
          onChangeText={setRemoteBody}
          placeholder="Notification body"
          multiline
          numberOfLines={3}
          maxLength={250}
        />

        {/* Send to this device */}
        <TouchableOpacity
          style={[styles.btn, styles.btnPrimary, sending && styles.btnDisabled]}
          onPress={handleSendRemote}
          disabled={sending}
        >
          {sending
            ? <ActivityIndicator color="#fff" size="small" />
            : <>
                <Ionicons name="send" size={16} color="#fff" />
                <Text style={styles.btnPrimaryText}>Send to This Device</Text>
              </>
          }
        </TouchableOpacity>

        {/* Broadcast to all */}
        <TouchableOpacity
          style={[styles.btn, styles.btnBroadcast, broadcasting && styles.btnDisabled]}
          onPress={handleBroadcast}
          disabled={broadcasting}
        >
          {broadcasting
            ? <ActivityIndicator color="#fff" size="small" />
            : <>
                <Ionicons name="megaphone" size={16} color="#fff" />
                <Text style={styles.btnPrimaryText}>Broadcast to All Devices</Text>
              </>
          }
        </TouchableOpacity>
      </View>

      {/* ── Info Card ── */}
      <View style={[styles.card, styles.infoCard]}>
        <Ionicons name="information-circle-outline" size={18} color={Colors.primary} />
        <Text style={styles.infoText}>
          Remote notifications require a physical Android device and the backend to be running.
          Local notifications (schedule/reminder) work on both device and emulator.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, paddingBottom: 40 },
  headerCard: {
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
  },
  pageKicker: { fontSize: 12, fontWeight: '800', color: 'rgba(255,255,255,0.75)', textTransform: 'uppercase', letterSpacing: 1 },
  pageTitle: { fontSize: 26, fontWeight: '900', color: '#fff', marginTop: 6 },
  pageSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 8, lineHeight: 19 },

  card: {
    backgroundColor: Colors.surface, borderRadius: 20, padding: 16,
    marginBottom: 14, borderWidth: 1, borderColor: Colors.border,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary, marginBottom: 10 },
  hint: { fontSize: 12, color: Colors.textSecondary, marginBottom: 12, lineHeight: 17 },

  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  statusText: { fontSize: 16, fontWeight: '700' },

  tokenText: {
    fontSize: 12, fontFamily: 'monospace', color: Colors.textSecondary,
    backgroundColor: Colors.background, borderRadius: 12, padding: 10,
    marginBottom: 10, borderWidth: 1, borderColor: Colors.border,
  },
  noToken: { fontSize: 13, color: Colors.disabled, fontStyle: 'italic' },

  inputLabel: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginBottom: 4, marginTop: 8 },
  input: {
    backgroundColor: Colors.background, borderRadius: 12,
    borderWidth: 1, borderColor: Colors.border,
    paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: Colors.textPrimary,
  },
  multiline: { height: 70, textAlignVertical: 'top', marginBottom: 4 },

  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, borderRadius: 14, paddingVertical: 12, marginTop: 10,
  },
  btnPrimary: { backgroundColor: Colors.primary },
  btnBroadcast: { backgroundColor: Colors.warning },
  btnSecondary: { borderWidth: 1, borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  btnDisabled: { opacity: 0.5 },
  btnPrimaryText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  btnSecondaryText: { color: Colors.primary, fontWeight: '700', fontSize: 14 },

  infoCard: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: Colors.primaryLight },
  infoText: { flex: 1, fontSize: 12, color: Colors.textSecondary, lineHeight: 18 },
});
