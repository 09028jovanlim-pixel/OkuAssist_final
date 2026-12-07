import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Alarm } from '../types';
import { fmtTime } from '../utils/date';

const CHANNEL = 'alarms';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureReady(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Alarms',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      vibrationPattern: [0, 500, 250, 500],
      enableVibrate: true,
    });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    ({ status } = await Notifications.requestPermissionsAsync());
  }
  return status === 'granted';
}

/** Schedules a daily notification. Returns its id, or undefined if it could not be scheduled. */
export async function scheduleAlarm(a: Alarm): Promise<string | undefined> {
  try {
    if (!(await ensureReady())) return undefined;
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: a.label || 'Alarm',
        body: `It is ${fmtTime(a.hour, a.minute)}`,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: a.hour,
        minute: a.minute,
        channelId: CHANNEL,
      },
    });
  } catch {
    return undefined;
  }
}

export async function cancelAlarm(notificationId?: string): Promise<void> {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // already gone
  }
}

export async function cancelAllAlarms(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // ignore
  }
}
