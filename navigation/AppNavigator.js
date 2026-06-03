// navigation/AppNavigator.js
// Defines the app's screen hierarchy:
//   BottomTabs (Home, Settings)
//   └── Stack (AddTask, TaskDetail – pushed over tabs)

import React from 'react';
import { View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import HomeScreen from '../screens/HomeScreen';
import AddTaskScreen from '../screens/AddTaskScreen';
import TaskDetailScreen from '../screens/TaskDetailScreen';
import SettingsScreen from '../screens/SettingsScreen';
import Colors from '../constants/Colors';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

/** Bottom-tab group: Tasks list + Settings */
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarStyle: {
          borderTopColor: Colors.border,
          backgroundColor: Colors.surface,
          height: 62,
          paddingTop: 8,
          paddingBottom: 8,
          elevation: 12,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.08,
          shadowRadius: 12,
        },
        tabBarIcon: ({ focused, color, size }) => {
          const icons = {
            Tasks: focused ? 'checkmark-circle' : 'checkmark-circle-outline',
            Settings: focused ? 'settings' : 'settings-outline',
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Tasks" component={HomeScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

/** Root stack: tabs + modals pushed on top */
export default function AppNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: Colors.surface },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '800', color: Colors.textPrimary },
        headerShadowVisible: false,
      }}
    >
      {/* Main tab group – no header here */}
      <Stack.Screen
        name="Main"
        component={MainTabs}
        options={{ headerShown: false }}
      />

      {/* Pushed screens */}
      <Stack.Screen
        name="AddTask"
        component={AddTaskScreen}
        options={{ title: 'New Task', presentation: 'modal' }}
      />
      <Stack.Screen
        name="TaskDetail"
        component={TaskDetailScreen}
        options={{ title: 'Task Detail' }}
      />
    </Stack.Navigator>
  );
}
