import { Alert } from "react-native";
import { startChat } from "./chat";

// The ONLY path by which private text leaves the phone. It always asks first; Cancel sends nothing.
// The text is handed over in memory (never in a URL) and sent once as the first chat message.
let pending: string | null = null;
export const takeSeed = () => {
  const t = pending;
  pending = null;
  return t;
};

/** Opens a new chat whose first message is a canned starter line the app wrote (nothing private, so no warning). */
export function startChatWith(text: string, router: { push: (href: any) => void }) {
  pending = text;
  return startChat(router);
}

export function askSolAbout(text: string, router: { push: (href: any) => void }) {
  Alert.alert(
    "Ask Sol about this?",
    "This text will be sent to Google Gemini so Sol can reply. It is no longer private once sent. Only this one note is shared.",
    [
      { text: "Keep it private", style: "cancel" },
      { text: "Send to Sol", onPress: () => { pending = text; startChat(router); } },
    ],
  );
}
