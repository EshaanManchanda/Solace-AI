// Generates local Supabase secrets and writes ./.env (read by docker-compose.yml). Safe to re-run: keeps existing values.
// Usage: node scripts/gen-keys.mjs
import { createHmac, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { networkInterfaces } from "node:os";

const path = new URL("../.env", import.meta.url);
const old = existsSync(path)
  ? Object.fromEntries(readFileSync(path, "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.split("=")[0], l.slice(l.indexOf("=") + 1)]))
  : {};

const b64 = (o) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
const sign = (role, secret) => {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ role, iss: "supabase", iat: now, exp: now + 10 * 365 * 86400 })}`;
  return `${body}.${createHmac("sha256", secret).update(body).digest("base64url")}`;
};

const lan =
  Object.values(networkInterfaces()).flat().find((n) => n && n.family === "IPv4" && !n.internal && /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))/.test(n.address))?.address ?? "localhost";

const jwt = old.JWT_SECRET || randomBytes(32).toString("hex");
const env = {
  POSTGRES_PASSWORD: old.POSTGRES_PASSWORD || randomBytes(16).toString("hex"),
  JWT_SECRET: jwt,
  ANON_KEY: old.ANON_KEY || sign("anon", jwt),
  SERVICE_ROLE_KEY: old.SERVICE_ROLE_KEY || sign("service_role", jwt),
  GEMINI_API_KEY: old.GEMINI_API_KEY ?? "",
  LAN_IP: lan,
};
writeFileSync(path, Object.entries(env).map(([k, v]) => `${k}=${v}`).join("\n") + "\n");

console.log("Wrote .env (gitignored). Add GEMINI_API_KEY to it, then: docker compose up -d --build\n");
console.log("Put these in mobile/.env for local dev (phone on the same Wi-Fi):");
console.log(`EXPO_PUBLIC_API_URL=http://${lan}:4000`);
console.log(`EXPO_PUBLIC_SUPABASE_URL=http://${lan}:8000`);
console.log(`EXPO_PUBLIC_SUPABASE_ANON_KEY=${env.ANON_KEY}`);
