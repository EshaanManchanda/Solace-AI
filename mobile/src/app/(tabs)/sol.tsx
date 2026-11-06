import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, FlatList, Pressable, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon, type IconName } from "@/components/icons";
import { Sol } from "@/components/sol";
import { Button, Chip, PressScale, Skeleton, rise, tap } from "@/components/ui";
import { api } from "@/lib/api";
import { startChatWith } from "@/lib/share-with-sol";
import { colors } from "@/theme/tokens";

const STARTERS = ["I’m having a rough day", "I can’t sleep", "I feel anxious", "I just need to talk", "I’m feeling okay today"];

type Conv = { id: string; title: string; updated_at: string };

const when = (iso: string) => {
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

export default function SolTab() {
  const router = useRouter();
  const [convs, setConvs] = useState<Conv[] | null>(null);
  const [error, setError] = useState(false);
  const [creating, setCreating] = useState(false);

  const load = useCallback(() => {
    setError(false);
    api<Conv[]>("/conversations").then(setConvs).catch(() => { setError(true); setConvs([]); });
  }, []);
  useFocusEffect(load);

  const start = async () => {
    setCreating(true);
    try {
      const c = await api<Conv>("/conversations", { method: "POST", body: {} });
      router.push(`/chat/${c.id}`);
    } catch {
      setError(true);
    } finally {
      setCreating(false);
    }
  };

  const remove = (c: Conv) =>
    Alert.alert("Delete this chat?", "This can’t be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => api(`/conversations/${c.id}`, { method: "DELETE" }).then(load).catch(() => setError(true)) },
    ]);

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={["top"]}>
      <View className="items-center px-6 pb-4 pt-4">
        <Sol size={96} level={3} />
        <Text accessibilityRole="header" className="mt-3 font-heading text-3xl text-ink">Talk to Sol</Text>
        <Text className="mt-1 text-center font-body text-base text-muted">A gentle space to say what’s on your mind. Sol is an AI companion.</Text>
        <View className="mt-4 w-full"><Button label="New conversation" onPress={start} loading={creating} /></View>
      </View>

      {error && (
        <Text accessibilityRole="alert" className="px-6 pb-2 text-center font-body text-sm text-muted">
          Can’t reach Sol right now. If the server is waking up, give it a few seconds.
        </Text>
      )}
      {convs === null ? (
        <View accessibilityLabel="Loading conversations" className="gap-2 px-4"><Skeleton className="h-16" /><Skeleton className="h-16" /><Skeleton className="h-16" /></View>
      ) : (
        <FlatList
          data={convs}
          keyExtractor={(c) => c.id}
          contentContainerClassName="gap-2 px-4 pb-6"
          ListHeaderComponent={convs.length ? <Text className="px-2 pb-1 font-bold text-sm text-muted">RECENT</Text> : null}
          ListEmptyComponent={!error ? (
            <View className="items-center px-2 pt-4">
              <Text className="font-body text-base text-muted">Not sure where to start? Try one:</Text>
              <View className="mt-3 flex-row flex-wrap justify-center gap-2">
                {STARTERS.map((s) => (
                  <Chip key={s} label={s} selected={false} onPress={() => startChatWith(s, router)} />
                ))}
              </View>
            </View>
          ) : null}
          renderItem={({ item, index }) => (
            // The delete button is a sibling of the row button, not a child: nested <button>s are invalid HTML on web.
            <Animated.View entering={rise(Math.min(index, 6))} className="min-h-[64px] flex-row items-center rounded-card border border-line bg-card pr-1">
              <PressScale
                accessibilityLabel={`${item.title}, ${when(item.updated_at)}`}
                onPress={() => { tap(); router.push(`/chat/${item.id}`); }}
                className="flex-1"
                inner="min-h-[64px] justify-center px-4"
              >
                <View className="items-start self-stretch py-3">
                  <Text numberOfLines={1} className="font-medium text-base text-ink">{item.title}</Text>
                  <Text className="mt-0.5 font-body text-sm text-muted">{when(item.updated_at)}</Text>
                </View>
              </PressScale>
              <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${item.title}`} hitSlop={8} onPress={() => remove(item)} className="h-11 w-11 items-center justify-center">
                <Icon name="trash" color={colors.muted} size={20} />
              </Pressable>
            </Animated.View>
          )}
        />
      )}
    </SafeAreaView>
  );
}
