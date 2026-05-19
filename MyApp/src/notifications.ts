import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Habit } from './types';
import { COACHING_NUDGE_CACHE_KEY } from './lib/aiCoach';

const COACHING_NOTIF_ID_KEY = '@coaching_notif_id';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('habits', {
        name: 'Habit Reminders',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

// Schedules a personalized coaching notification for 3pm today (or tomorrow if past 3pm).
// Reads the cached nudge text from AsyncStorage. Safe to call even if no cache exists.
export async function showNudgeToast(message: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const body = message.length > 150 ? message.slice(0, 147) + '...' : message;
    await Notifications.scheduleNotificationAsync({
      content: { title: '🤖 AI Coach', body },
      trigger: null as any,
    });
  } catch {}
}

export async function scheduleCoachingNotification(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const raw = await AsyncStorage.getItem(COACHING_NUDGE_CACHE_KEY);
    if (!raw) return;
    const { message } = JSON.parse(raw) as { message: string };

    // Cancel the previous coaching notification by its stored ID
    const prevId = await AsyncStorage.getItem(COACHING_NOTIF_ID_KEY);
    if (prevId) {
      await Notifications.cancelScheduledNotificationAsync(prevId).catch(() => {});
    }

    // Target 3pm local time — today if before 3pm, else tomorrow
    const now = new Date();
    const target = new Date(now);
    target.setHours(15, 0, 0, 0);
    if (target <= now) target.setDate(target.getDate() + 1);

    const body = message.length > 150 ? message.slice(0, 147) + '...' : message;

    const id = await Notifications.scheduleNotificationAsync({
      content: { title: '🤖 Your AI Coach', body },
      trigger: { date: target, type: 'date' } as any,
    });

    await AsyncStorage.setItem(COACHING_NOTIF_ID_KEY, id);
  } catch {}
}

export async function scheduleAllNotifications(
  habits: Habit[],
  morningTime: string,
  eveningTime: string,
): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();

    const [mH, mM] = morningTime.split(':').map(Number);
    const [eH, eM] = eveningTime.split(':').map(Number);

    // Global morning reminder
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Good morning! 🌅', body: "Time to start today's habits." },
      trigger: { type: 'daily', hour: mH, minute: mM } as any,
    });

    // Global evening reminder
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Evening check-in 🌙', body: "Don't forget your habits today!" },
      trigger: { type: 'daily', hour: eH, minute: eM } as any,
    });

    // Per-habit reminders
    for (const habit of habits) {
      if (!habit.notificationTime) continue;
      const [h, m] = habit.notificationTime.split(':').map(Number);
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `${habit.emoji} ${habit.name}`,
          body: 'Time to check this habit off!',
        },
        trigger: { type: 'daily', hour: h, minute: m } as any,
      });
    }

    // Re-schedule coaching notification (reads from AsyncStorage internally)
    await scheduleCoachingNotification();
  } catch {}
}

export async function cancelReminders(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {}
}
