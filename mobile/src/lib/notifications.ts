import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Linking, Platform } from "react-native";
import { api } from "./api";
import { colors } from "@/theme/tokens";

export const CHANNEL = "solace-reminders";
const K_PREFS = "solace.reminders";

export type Slot = { on: boolean; time: string }; // "HH:MM"
export type Custom = { id: string; label: string; time: string };
export type Prefs = { checkin: Slot; affirmation: Slot; breathe: Slot; selfcare: Slot; evening: Slot; custom: Custom[] };

export const DEFAULT_PREFS: Prefs = {
  checkin: { on: false, time: "09:00" },
  affirmation: { on: false, time: "08:00" },
  breathe: { on: false, time: "15:00" },
  selfcare: { on: false, time: "20:00" },
  evening: { on: false, time: "20:00" },
  custom: [],
};

/** Copy + where a tap lands. Sol's voice: gentle, never naggy. */
const COPY = {
  checkin: { title: "How is your heart today?", body: "A quick check-in with Sol takes under a minute.", url: "/checkin" },
  affirmation: { title: "A little note from Sol", body: "Your affirmation for today is ready.", url: "/(tabs)/home" },
  breathe: { title: "Time for a slow breath", body: "Four gentle cycles. You’ve earned the pause.", url: "/breathe" },
  selfcare: { title: "Be kind to yourself tonight", body: "Water, stretch, or a few words with Sol.", url: "/(tabs)/sol" },
  evening: { title: "How was your day?", body: "A few private words with Sol. They stay on this phone.", url: "/friend" },
} as const;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** Android 13+ needs a channel (for heads-up banners) AND the POST_NOTIFICATIONS permission before anything is scheduled. */
export async function ensureNotificationsReady(): Promise<boolean> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: "Gentle reminders",
      importance: Notifications.AndroidImportance.MAX,
      lightColor: colors.sage,
    });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") ({ status } = await Notifications.requestPermissionsAsync());
  return status === "granted";
}

export const openSettings = () => Linking.openSettings();

export async function loadPrefs(): Promise<Prefs> {
  try {
    const raw = await AsyncStorage.getItem(K_PREFS);
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

const hm = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return { hour: h || 0, minute: m || 0 };
};

/** Replaces all scheduled reminders with the enabled ones. Daily triggers fire with the app closed. */
export async function applyPrefs(prefs: Prefs): Promise<boolean> {
  await AsyncStorage.setItem(K_PREFS, JSON.stringify(prefs)).catch(() => {});
  api("/reminders", { method: "PUT", body: prefs }).catch(() => {}); // best-effort sync
  const anyOn = (["checkin", "affirmation", "breathe", "selfcare", "evening"] as const).some((k) => prefs[k].on) || prefs.custom.length > 0;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!anyOn) return true;
  if (!(await ensureNotificationsReady())) return false;

  const daily = (time: string) => ({ type: Notifications.SchedulableTriggerInputTypes.DAILY, ...hm(time), channelId: CHANNEL }) as const;
  for (const k of ["checkin", "affirmation", "breathe", "selfcare", "evening"] as const) {
    if (!prefs[k].on) continue;
    const c = COPY[k];
    await Notifications.scheduleNotificationAsync({ content: { title: c.title, body: c.body, data: { url: c.url } }, trigger: daily(prefs[k].time) });
  }
  for (const c of prefs.custom) {
    await Notifications.scheduleNotificationAsync({
      content: { title: "A reminder from Sol", body: c.label, data: { url: "/(tabs)/home" } },
      trigger: daily(c.time),
    });
  }
  return true;
}

/** Demo/judge helper: fires in 5 s so you can background the app and tap it. */
export async function sendTestNudge(): Promise<boolean> {
  if (!(await ensureNotificationsReady())) return false;
  await Notifications.scheduleNotificationAsync({
    content: { title: COPY.checkin.title, body: "Tap to check in with Sol.", data: { url: COPY.checkin.url } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: CHANNEL },
  });
  return true;
}

/** Route target stored in a notification's data, if any. */
export const urlOf = (r: Notifications.NotificationResponse | null | undefined) => {
  const u = r?.notification.request.content.data?.url;
  return typeof u === "string" ? u : null;
};
