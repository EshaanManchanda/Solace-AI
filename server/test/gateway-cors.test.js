// Medium test: needs the local stack (`docker compose up -d`). Skipped automatically when the gateway isn't reachable.
// Bug it guards: the web preview (browser) failed with "Failed to fetch" because the Supabase gateway sent no CORS headers.
import assert from "node:assert/strict";
import { test } from "node:test";

const GATEWAY = process.env.GATEWAY_URL || "http://localhost:8000";
const up = await fetch(`${GATEWAY}/healthz`, { signal: AbortSignal.timeout(1500) }).then((r) => r.ok, () => false);

const preflight = (path, method) =>
  fetch(`${GATEWAY}${path}`, {
    method: "OPTIONS",
    headers: {
      Origin: "http://localhost:8081",
      "Access-Control-Request-Method": method,
      "Access-Control-Request-Headers": "apikey,authorization,content-type,x-client-info",
    },
  });

test("gateway preflight for auth allows the browser origin and supabase-js headers", { skip: !up && "local stack not running" }, async () => {
  const res = await preflight("/auth/v1/signup", "POST");
  assert.equal(res.status, 204);
  assert.ok(res.headers.get("access-control-allow-origin"), "missing Access-Control-Allow-Origin");
  const headers = (res.headers.get("access-control-allow-headers") ?? "").toLowerCase();
  for (const h of ["apikey", "authorization", "content-type", "x-client-info"]) assert.ok(headers.includes(h), `allow-headers missing ${h}`);
});

test("gateway preflight for rest allows PATCH/DELETE", { skip: !up && "local stack not running" }, async () => {
  const res = await preflight("/rest/v1/profiles", "PATCH");
  const methods = (res.headers.get("access-control-allow-methods") ?? "").toUpperCase();
  for (const m of ["GET", "POST", "PATCH", "DELETE"]) assert.ok(methods.includes(m), `allow-methods missing ${m}`);
});

test("real responses (not only preflights) carry the CORS header", { skip: !up && "local stack not running" }, async () => {
  const res = await fetch(`${GATEWAY}/auth/v1/health`, { headers: { Origin: "http://localhost:8081" } });
  assert.ok(res.headers.get("access-control-allow-origin"), "missing Access-Control-Allow-Origin on a normal response");
});
