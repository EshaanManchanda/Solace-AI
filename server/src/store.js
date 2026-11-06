import { userClient } from "./supabase.js";

/** Last few things the user said in OTHER conversations, trimmed. */
export const pastFrom = (rows) =>
  rows
    .map((r) => ({ date: String(r.created_at).slice(0, 10), text: (r.parts ?? []).filter((x) => x.type === "text").map((x) => x.text).join(" ").trim().slice(0, 140) }))
    .filter((r) => r.text.length > 8)
    .slice(0, 4);

/** Supabase-backed persistence for chat. All queries run as the user (RLS). */
export const supabaseStore = {
  async context(req, conversationId, limit = 7) {
    const sb = userClient(req.token);
    const [p, c, m] = await Promise.all([
      sb.from("profiles").select("name,goals,memory_consent,style,wellbeing").eq("user_id", req.user.id).maybeSingle(),
      sb.from("mood_checkins").select("mood,emotions,note,local_date").order("local_date", { ascending: false }).limit(limit),
      sb.from("messages").select("parts,created_at").eq("role", "user").neq("conversation_id", conversationId).order("created_at", { ascending: false }).limit(6),
    ]);
    return { profile: p.data ?? null, checkins: c.data ?? [], past: pastFrom(m.data ?? []) };
  },

  /** Shared presets (user_id null) plus this user's own AI lines for one mood bucket; RLS does the filtering. */
  async cheers(req, bucket) {
    const { data, error } = await userClient(req.token)
      .from("cheer_messages")
      .select("id,body,tags,source,created_at")
      .eq("bucket", bucket)
      .order("created_at", { ascending: false })
      .limit(80);
    if (error) throw new Error(error.message);
    return data;
  },

  async addCheers(req, rows) {
    const { error } = await userClient(req.token).from("cheer_messages").insert(rows.map((r) => ({ ...r, user_id: req.user.id })));
    if (error) throw new Error(error.message);
  },

  /** Idempotent: replaces the conversation's messages with the full list the client holds. */
  async save(req, conversationId, messages) {
    const sb = userClient(req.token);
    const first = messages.find((m) => m.role === "user");
    const text = (first?.parts ?? []).filter((p) => p.type === "text").map((p) => p.text).join(" ").trim();
    const conv = await sb.from("conversations").select("title").eq("id", conversationId).maybeSingle();
    if (conv.error || !conv.data) throw new Error("conversation not found");
    const patch = { updated_at: new Date().toISOString() };
    if (conv.data.title === "New chat" && text) patch.title = text.length > 40 ? `${text.slice(0, 40)}…` : text;
    await sb.from("conversations").update(patch).eq("id", conversationId);
    // Insert the new copy first, then drop the old one, so a failed insert never loses the chat.
    const base = Date.now();
    const { error } = await sb.from("messages").insert(
      messages.map((m, i) => ({
        conversation_id: conversationId,
        user_id: req.user.id,
        role: m.role,
        parts: m.parts,
        created_at: new Date(base + i).toISOString(),
      })),
    );
    if (error) throw new Error(error.message);
    await sb.from("messages").delete().eq("conversation_id", conversationId).lt("created_at", new Date(base).toISOString());
  },
};
