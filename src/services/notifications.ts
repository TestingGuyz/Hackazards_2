import * as Device from "expo-device";
import * as Notifications from "expo-notifications";

export const parseReminder = (hhmm: string) => {
  const [hour, minute] = hhmm.split(":").map((x) => parseInt(x, 10));
  return { hour: Number.isNaN(hour) ? 20 : hour, minute: Number.isNaN(minute) ? 0 : minute };
};

export async function scheduleDailyReminder(hhmm: string) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const { status } = await Notifications.getPermissionsAsync();
  let finalStatus = status;
  if (status !== "granted") {
    const req = await Notifications.requestPermissionsAsync();
    finalStatus = req.status;
  }
  if (finalStatus !== "granted" || !Device.isDevice) return;
  const { hour, minute } = parseReminder(hhmm);
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "MindMate check-in",
      body: "How are you feeling today? Log your mood in under 30 seconds.",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

