import { Tabs } from 'expo-router/js-tabs';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef } from 'react';
import { AdsProvider } from '../ads/AdsProvider';
import { ChartIcon, DropIcon, GearIcon } from '../components/Icons';
import { syncReminders } from '../lib/reminders';
import { StoreProvider, useStore } from '../lib/store';
import { colors } from '../theme';

/** Re-schedules reminders whenever reminder settings change. */
function ReminderSync() {
  const { state } = useStore();
  const { remindersOn, reminderEveryHours, wakeHour, sleepHour } = state.settings;
  const first = useRef(true);
  useEffect(() => {
    if (!state.loaded) return;
    // On first load only re-sync if reminders are on (keeps schedules fresh after updates).
    if (first.current) {
      first.current = false;
      if (!remindersOn) return;
    }
    syncReminders(state.settings).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.loaded, remindersOn, reminderEveryHours, wakeHour, sleepHour]);
  return null;
}

export default function RootLayout() {
  return (
    <StoreProvider>
      <AdsProvider>
        <StatusBar style="dark" />
        <ReminderSync />
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.muted,
            tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
            sceneStyle: { backgroundColor: colors.bg },
          }}
        >
          <Tabs.Screen
            name="index"
            options={{ title: 'Today', tabBarIcon: ({ color, size }) => <DropIcon color={color} size={size} /> }}
          />
          <Tabs.Screen
            name="history"
            options={{ title: 'History', tabBarIcon: ({ color, size }) => <ChartIcon color={color} size={size} /> }}
          />
          <Tabs.Screen
            name="settings"
            options={{ title: 'Settings', tabBarIcon: ({ color, size }) => <GearIcon color={color} size={size} /> }}
          />
        </Tabs>
      </AdsProvider>
    </StoreProvider>
  );
}
