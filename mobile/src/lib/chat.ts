type Router = { push: (href: any) => void };
import { api } from "./api";

/** One tap from anywhere: create a conversation and open it. Falls back to the chat list if the server is unreachable. */
export async function startChat(router: Router) {
  try {
    const c = await api<{ id: string }>("/conversations", { method: "POST", body: {} });
    router.push(`/chat/${c.id}`);
  } catch {
    router.push("/(tabs)/sol");
  }
}
