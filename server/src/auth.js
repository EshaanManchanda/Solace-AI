import { createRemoteJWKSet, decodeProtectedHeader, jwtVerify } from "jose";
import { config, isSupabaseConfigured } from "./config.js";

let jwks;

/** Verify a Supabase access token locally (no network round-trip per request). Returns the user id (sub). */
export async function verifyToken(token, c = config()) {
  const { alg } = decodeProtectedHeader(token);
  let payload;
  if (alg === "HS256") {
    if (!c.jwtSecret) throw new Error("HS256 token but SUPABASE_JWT_SECRET not set");
    ({ payload } = await jwtVerify(token, new TextEncoder().encode(c.jwtSecret), { algorithms: ["HS256"] }));
  } else {
    jwks ??= createRemoteJWKSet(new URL(`${c.supabaseUrl}/auth/v1/.well-known/jwks.json`));
    ({ payload } = await jwtVerify(token, jwks, { algorithms: ["ES256", "RS256"] }));
  }
  if (!payload.sub) throw new Error("token has no sub");
  if (payload.role && payload.role !== "authenticated") throw new Error("not a user token");
  if (payload.aud && ![].concat(payload.aud).includes("authenticated")) throw new Error("wrong audience");
  return { id: payload.sub, isAnonymous: !!payload.is_anonymous };
}

export function requireAuth(verify = verifyToken) {
  return async (req, res, next) => {
    if (!isSupabaseConfigured()) return res.status(503).json({ error: "not_configured" });
    const m = /^Bearer (.+)$/.exec(req.headers.authorization || "");
    if (!m) return res.status(401).json({ error: "unauthorized" });
    try {
      req.user = await verify(m[1]);
      req.token = m[1];
      next();
    } catch {
      res.status(401).json({ error: "unauthorized" });
    }
  };
}
