import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Habit } from './types';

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
  } catch {}
}

export async function cancelReminders(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {}
}
