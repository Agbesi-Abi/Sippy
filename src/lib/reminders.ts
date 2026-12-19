import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Settings } from './store';

const CHANNEL_ID = 'reminders';

const MESSAGES = [
  'Time for a glass of water 💧',
  'Quick sip break? Your body will thank you.',
  'Stay on track — log a drink in Sippy.',
  'Hydration check! Have you had water lately?',
];

// Show reminders even if the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function ensureChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Water reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}

/** Asks for notification permission if needed. Returns true if granted. */
export async function requestPermission(): Promise<boolean> {
  await ensureChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** Hours between wake and sleep (inclusive of wake, exclusive of sleep), stepping by the interval. */
export function reminderHours(s: Pick<Settings, 'wakeHour' | 'sleepHour' | 'reminderEveryHours'>): number[] {
  const hours: number[] = [];
  const end = s.sleepHour > s.wakeHour ? s.sleepHour : s.sleepHour + 24;
  for (let h = s.wakeHour + s.reminderEveryHours; h < end; h += s.reminderEveryHours) {
    hours.push(h % 24);
  }
  return hours;
}

/** Cancels all reminders and, if enabled, schedules one daily notification per reminder hour. */
export async function syncReminders(s: Settings): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!s.remindersOn) return;
  await ensureChannel();
  const hours = reminderHours(s);
  await Promise.all(
    hours.map((hour, i) =>
      Notifications.scheduleNotificationAsync({
        content: { title: 'Sippy', body: MESSAGES[i % MESSAGES.length] },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute: 0,
          channelId: CHANNEL_ID,
        },
      }),
    ),
  );
}
