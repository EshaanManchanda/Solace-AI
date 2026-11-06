import * as Notifications from "expo-notifications";
import { useRouter, type Href } from "expo-router";
import { useEffect } from "react";
import { urlOf } from "./notifications";

/** Tapping a reminder (app open, backgrounded or killed) lands on the relevant screen. */
export function useNotificationLinks(enabled: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!enabled) return;
    const go = (r: Notifications.NotificationResponse | null) => {
      const url = urlOf(r);
      if (url) setTimeout(() => router.push(url as Href), 300);
    };
    Notifications.getLastNotificationResponseAsync().then((r) => {
      if (r) go(r);
    }).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(go);
    return () => sub.remove();
  }, [enabled, router]);
}
