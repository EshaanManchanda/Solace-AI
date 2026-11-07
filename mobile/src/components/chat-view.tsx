import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { fetch as expoFetch } from "expo/fetch";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Sol } from "./sol";
import { AffirmationCard, BreathingCard, ChallengeCard, CrisisCard, PlanCard, ReflectionCard, WellbeingCard } from "./tool-cards";
import { tap } from "./ui";
import { API_URL, authHeaders } from "@/lib/api";
import { colors } from "@/theme/tokens";
import { Icon } from "./icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { K_ANSWERS } from "@/lib/session";

const STARTERS = ["I’m feeling anxious", "I’m a bit low today", "I just want to talk", "Help me wind down"];
// Onboarding goal -> first conversation opener, so Sol's first screen reflects what the user said they came for.
const GOAL_STARTERS: Record<string, string> = {
  "Less stress": "I’ve been feeling stressed",
  "Calm anxiety": "I’m feeling anxious",
  "Better sleep": "I’m having trouble sleeping",
  Focus: "I’m struggling to focus",
  "Feeling low": "I’m a bit low today",
  "Self-love": "I want to be kinder to myself",
};

export function ChatView({ id, initial, seed }: { id: string; initial: UIMessage[]; seed?: string | null }) {
  const [input, setInput] = useState("");
  const [goal, setGoal] = useState<string | null>(null);
  useEffect(() => {
    AsyncStorage.getItem(K_ANSWERS)
      .then((r) => setGoal((JSON.parse(r ?? "{}").goals as string[] | undefined)?.find((g) => GOAL_STARTERS[g]) ?? null))
      .catch(() => {});
  }, []);
  const starters = goal ? [GOAL_STARTERS[goal], ...STARTERS.filter((s) => s !== GOAL_STARTERS[goal])].slice(0, 4) : STARTERS;
  const scroller = useRef<ScrollView>(null);

  const transport = useMemo(
    () => new DefaultChatTransport({ api: `${API_URL}/chat`, fetch: expoFetch as unknown as typeof fetch, headers: authHeaders }),
    [],
  );
  const { messages, sendMessage, status, error, clearError } = useChat({ id, messages: initial, transport });
  const busy = status === "submitted" || status === "streaming";
  const seeded = useRef(false);
  useEffect(() => {
    if (seed && !seeded.current && messages.length === 0) { seeded.current = true; sendMessage({ text: seed }); }
  }, [seed, messages.length, sendMessage]);

  useEffect(() => {
    scroller.current?.scrollToEnd({ animated: true });
  }, [messages, status]);

  const send = (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    clearError();
    sendMessage({ text: t });
    setInput("");
  };

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1">
      <ScrollView ref={scroller} keyboardShouldPersistTaps="handled" contentContainerClassName="gap-4 px-4 pb-4 pt-2">
        {messages.length === 0 && (
          <View className="items-center pt-8">
            <Sol size={120} level={3} />
            <Text className="mt-4 text-center font-heading text-2xl text-ink">Hi, I’m Sol.</Text>
            <Text className="mt-1 text-center font-body text-base text-muted">
              {goal ? `You came here for “${goal.toLowerCase()}”. Want to start there?` : "What’s on your mind today?"}
            </Text>
            <View className="mt-6 w-full gap-2">
              {starters.map((s) => (
                <Pressable key={s} accessibilityRole="button" onPress={() => { tap(); send(s); }} className="min-h-[48px] justify-center rounded-full border border-line bg-card px-5 active:opacity-70">
                  <Text className="font-medium text-base text-ink">{s}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
        {messages.map((m, i) => (
          <Message key={m.id} message={m} live={i === messages.length - 1 && m.role === "assistant"} />
        ))}
        {status === "submitted" && <Typing />}
        {error && (
          <Text accessibilityRole="alert" className="text-center font-body text-sm text-danger">
            {error.message?.includes("not_configured") ? "Sol is temporarily offline. Please try again in a moment." : "Sol had trouble answering. Try again in a moment."}
          </Text>
        )}
      </ScrollView>

      <View className="flex-row items-end gap-2 border-t border-line bg-cream px-3 py-2">
        <TextInput
          accessibilityLabel="Message Sol"
          value={input}
          onChangeText={setInput}
          placeholder="Tell Sol how you feel…"
          placeholderTextColor={colors.muted}
          multiline
          className="max-h-32 min-h-[48px] flex-1 rounded-3xl border border-line bg-card px-4 py-3 font-body text-base text-ink"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send message"
          disabled={!input.trim() || busy}
          onPress={() => send(input)}
          className={`h-12 w-12 items-center justify-center rounded-full bg-sage-dark ${!input.trim() || busy ? "opacity-40" : ""}`}
        >
          <Icon name="up" color={colors.card} size={22} />
        </Pressable>
      </View>
      <Text className="bg-cream px-4 pb-2 text-center font-body text-xs text-muted">Sol is AI and can be wrong. In crisis, call Tele-MANAS 14416.</Text>
    </KeyboardAvoidingView>
  );
}

function Typing() {
  return (
    <View className="flex-row items-center gap-2 self-start">
      <Sol size={32} level={1} />
      <Text className="font-body text-sm text-muted">Sol is thinking…</Text>
    </View>
  );
}

function Message({ message, live }: { message: UIMessage; live: boolean }) {
  const isUser = message.role === "user";
  const parts = message.parts
    .map((part, i) => {
      if (part.type === "text") {
        const text = part.text?.trim();
        if (!text) return null;
        return isUser ? (
          <View key={i} className="max-w-[85%] self-end rounded-3xl rounded-br-md bg-sage-soft px-4 py-3">
            <Text className="font-body text-base leading-6 text-ink">{text}</Text>
          </View>
        ) : (
          <View key={i} className="max-w-[88%] self-start rounded-3xl rounded-bl-md border border-line bg-card px-4 py-3">
            <Text className="font-body text-base leading-6 text-ink">{text}</Text>
          </View>
        );
      }
      if (part.type === "tool-suggestBreathing" && "output" in part && part.output) {
        return <BreathingCard key={i} reason={(part.output as { reason?: string }).reason} />;
      }
      if (part.type === "tool-suggestAffirmation" && "output" in part && part.output) {
        return <AffirmationCard key={i} affirmation={(part.output as { affirmation: string }).affirmation} />;
      }
      if (part.type === "tool-suggestReflection" && "output" in part && part.output) {
        return <ReflectionCard key={i} prompt={(part.output as { prompt: string }).prompt} />;
      }
      if (part.type === "tool-suggestChallenge" && "output" in part && part.output) {
        const o = part.output as { title: string; detail: string };
        return <ChallengeCard key={i} id={"toolCallId" in part ? part.toolCallId : undefined} title={o.title} detail={o.detail} />;
      }
      if (part.type === "tool-suggestPlan" && "output" in part && part.output) {
        const o = part.output as { title: string; steps: string[] };
        return <PlanCard key={i} id={"toolCallId" in part ? part.toolCallId : undefined} title={o.title} steps={o.steps} />;
      }
      if (part.type === "tool-suggestWellbeingCheck" && "output" in part && part.output) {
        return <WellbeingCard key={i} reason={(part.output as { reason?: string }).reason} />;
      }
      if (part.type === "tool-showCrisisResources" && "output" in part && part.output) {
        return <CrisisCard key={i} />;
      }
      return null;
    })
    .filter(Boolean);
  if (!parts.length) return null;
  const remembered = !isUser ? (message.metadata as { remembered?: string } | undefined)?.remembered : undefined;
  return (
    <View accessibilityLiveRegion={live ? "polite" : "none"} className="gap-2">
      {!!remembered && (
        <View className="flex-row items-center gap-2 self-start rounded-full bg-sage-soft px-3 py-1">
          <Icon name="heart" color={colors.sageDark} size={14} />
          <Text className="shrink font-body text-xs text-sage-dark">{remembered}</Text>
        </View>
      )}
      {parts.map((p, i) => (
        <Fragment key={i}>{p}</Fragment>
      ))}
    </View>
  );
}
