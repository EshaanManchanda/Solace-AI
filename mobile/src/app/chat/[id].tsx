import type { UIMessage } from "ai";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChatView } from "@/components/chat-view";
import { Button } from "@/components/ui";
import { api } from "@/lib/api";
import { takeSeed } from "@/lib/share-with-sol";
import { colors } from "@/theme/tokens";
import { Icon } from "@/components/icons";

type Row = { id: string; role: UIMessage["role"]; parts: UIMessage["parts"] };

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [initial, setInitial] = useState<UIMessage[] | null>(null);
  const [failed, setFailed] = useState(false);
  const seed = useRef(takeSeed()).current;

  const load = () => {
    setFailed(false);
    api<Row[]>(`/conversations/${id}/messages`)
      .then((rows) => setInitial(rows.map((r) => ({ id: r.id, role: r.role, parts: r.parts }))))
      .catch(() => setFailed(true));
  };
  useEffect(load, [id]);

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={["top", "bottom"]}>
      <View className="flex-row items-center gap-1 px-2 py-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" hitSlop={8} onPress={() => router.back()} className="h-11 w-11 items-center justify-center">
          <Icon name="back" color={colors.ink} size={22} />
        </Pressable>
        <Text accessibilityRole="header" className="font-heading text-xl text-ink">Sol · AI companion</Text>
      </View>
      {failed ? (
        <View className="flex-1 items-center justify-center gap-4 px-8">
          <Text className="text-center font-body text-base text-muted">Sol is waking up. This can take a few seconds.</Text>
          <Button variant="soft" label="Try again" onPress={load} />
        </View>
      ) : initial === null ? (
        <View className="flex-1 items-center justify-center"><ActivityIndicator color={colors.sageDark} /></View>
      ) : (
        <ChatView id={id} initial={initial} seed={seed} />
      )}
    </SafeAreaView>
  );
}
