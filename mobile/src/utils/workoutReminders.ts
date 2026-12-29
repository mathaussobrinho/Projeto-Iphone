import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermission(): Promise<boolean> {
  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted) {
    return true;
  }

  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function scheduleWorkoutIdleReminder(daysSince: number, thresholdDays: number) {
  await Notifications.cancelScheduledNotificationAsync('workout-idle-reminder').catch(() => {});

  if (thresholdDays <= 0 || daysSince < thresholdDays) {
    return;
  }

  const allowed = await ensureNotificationPermission();
  if (!allowed) {
    return;
  }

  await Notifications.scheduleNotificationAsync({
    identifier: 'workout-idle-reminder',
    content: {
      title: 'Hora de se mover?',
      body: `Faz ${daysSince} dia(s) desde o último treino registrado.`,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 90,
      repeats: false,
    },
  });
}