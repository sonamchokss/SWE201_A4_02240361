// components/PermissionBanner.js
// Displays a dismissible banner when notification permission is denied or
// not yet determined, prompting the user to grant access.

import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Linking, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getPermissionStatus } from '../notifications/notificationSetup';
import Colors from '../constants/Colors';

export default function PermissionBanner() {
  const [status, setStatus] = useState(null); // null = loading
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    const s = await getPermissionStatus();
    setStatus(s);
  };

  // Don't render anything while loading or if permission is granted or dismissed
  if (!status || status === 'granted' || dismissed) return null;

  const isDenied = status === 'denied';

  return (
    <View style={[styles.banner, isDenied ? styles.denied : styles.undetermined]}>
      <Ionicons
        name={isDenied ? 'notifications-off' : 'notifications-outline'}
        size={18}
        color={isDenied ? Colors.danger : Colors.warning}
        style={styles.icon}
      />
      <Text style={styles.text} numberOfLines={2}>
        {isDenied
          ? 'Notifications are blocked. Enable them in device Settings.'
          : 'Notifications not enabled. Some reminders may not work.'}
      </Text>
      <View style={styles.actions}>
        {isDenied && (
          <TouchableOpacity
            onPress={() => Linking.openSettings()}
            style={styles.actionBtn}
          >
            <Text style={styles.actionText}>Open Settings</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity onPress={() => setDismissed(true)} style={styles.closeBtn}>
          <Ionicons name="close" size={16} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginHorizontal: 12,
    marginTop: 8,
    borderRadius: 16,
    borderWidth: 1,
  },
  denied: { backgroundColor: '#FFF5F5', borderColor: '#F5C7C7', borderLeftWidth: 4, borderLeftColor: Colors.danger },
  undetermined: { backgroundColor: '#FFF9EC', borderColor: '#F3D89A', borderLeftWidth: 4, borderLeftColor: Colors.warning },
  icon: { marginRight: 8 },
  text: { flex: 1, fontSize: 12, color: Colors.textPrimary, lineHeight: 18, fontWeight: '500' },
  actions: { flexDirection: 'row', alignItems: 'center', marginLeft: 8 },
  actionBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 6,
  },
  actionText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  closeBtn: { padding: 2 },
});
