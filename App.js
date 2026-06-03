// App.js
// Root component. Wires up:
//   • Expo Notifications foreground behaviour
//   • Android notification channel
//   • Push token registration + backend sync
//   • Notification tap → screen navigation (deep link)

import React, { useRef, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { Platform, Alert } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import AppNavigator from './navigation/AppNavigator';
import {
  setupNotificationChannel,
  registerForPushNotificationsAsync,
  ensureNotificationPermissionAsync,
  isExpoGoEnvironment,
} from './notifications/notificationSetup';
import {
  configureForegroundHandler,
  useNotificationListeners,
  getNavDataFromResponse,
} from './notifications/notificationHandlers';
import { saveExpoPushToken } from './services/taskStorage';
import { registerToken } from './services/api';

// ─── Configure foreground notification display (runs at module load) ──────────
// This must be called before any notification can be received.
configureForegroundHandler();

export default function App() {
  // navigationRef lets us navigate from outside React component tree
  const navigationRef = useRef(null);

  useEffect(() => {
    initApp();
  }, []);

  const initApp = async () => {
    // 1. Setup Android notification channel (no-op on iOS)
    if (Platform.OS === 'android') {
      await setupNotificationChannel();
    }

    // Expo Go cannot fetch remote push tokens on SDK 53+.
    // Keep local notification permission working, but skip remote token setup.
    if (isExpoGoEnvironment()) {
      await ensureNotificationPermissionAsync();
      return;
    }

    // 2. Request permission and get Expo push token
    const token = await registerForPushNotificationsAsync();

    if (token) {
      // 3. Save token locally for SettingsScreen to read
      await saveExpoPushToken(token);

      // 4. Register token with backend so server can trigger remote notifications
      try {
        await registerToken(token);
        console.log('Push token registered with backend:', token);
      } catch (error) {
        // Backend may be unreachable in dev – non-fatal
        console.warn('Backend token registration failed:', error.message);
      }
    }
  };

  // ─── Notification listeners via custom hook ───────────────────────────────

  useNotificationListeners(
    // onReceive: app is FOREGROUND – Expo already shows the system banner
    // (configured in configureForegroundHandler). We additionally show an
    // in-app Alert for immediate visual feedback.
    (notification) => {
      const { title, body } = notification.request.content;
      Alert.alert(
        title ?? 'Reminder',
        body ?? '',
        [{ text: 'View', onPress: () => navigateFromNotification(notification.request.content.data) },
         { text: 'Dismiss', style: 'cancel' }]
      );
    },

    // onResponse: user TAPPED a notification (any app state)
    (response) => {
      const navData = getNavDataFromResponse(response);
      if (navData?.taskId) {
        navigateFromNotification({ taskId: navData.taskId });
      }
    }
  );

  /**
   * Navigates to the TaskDetail screen for the given task.
   * Uses a small delay when the app was killed and navigation isn't ready yet.
   */
  const navigateFromNotification = (data) => {
    if (!data?.taskId) return;

    const navigate = () => {
      if (navigationRef.current?.isReady()) {
        navigationRef.current.navigate('TaskDetail', { taskId: data.taskId });
      }
    };

    // Try immediately; if nav isn't mounted yet, retry after mount
    if (navigationRef.current?.isReady()) {
      navigate();
    } else {
      setTimeout(navigate, 500);
    }
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#F4F7FB' }} edges={['top', 'bottom']}>
        <NavigationContainer ref={navigationRef}>
          <StatusBar style="auto" />
          <AppNavigator />
        </NavigationContainer>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
