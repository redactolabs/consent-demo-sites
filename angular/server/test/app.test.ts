process.env.NODE_ENV = "test";

import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";

import { createApp } from "../src/app.js";
import { ConfigError, loadConfig } from "../src/config.js";
import { SessionStore, userIdFor } from "../src/users.js";

let app: Server;
let api = "";

before(async () => {
  app = createServer(createApp({ port: 0, corsOrigins: [] }));
  api = await new Promise<string>((resolve) =>
    app.listen(0, "127.0.0.1", () => {
      resolve(`http://127.0.0.1:${(app.address() as AddressInfo).port}`);
    }),
  );
});

after(() => {
  app.close();
});

async function call(path: string, init: { method?: string; body?: unknown; session?: string } = {}) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (init.session) headers.Authorization = `Bearer ${init.session}`;
  const res = await fetch(`${api}${path}`, {
    method: init.method ?? (init.body === undefined ? "GET" : "POST"),
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : undefined, headers: res.headers };
}

async function login(email = "Asha@Example.com"): Promise<string> {
  const res = await call("/api/auth/login", { body: { email, name: "Asha" } });
  assert.equal(res.status, 200);
  return res.body.session_token;
}

describe("GET /health", () => {
  it("answers ok", async () => {
    const res = await call("/health");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { ok: true });
  });
});

describe("POST /api/auth/login", () => {
  it("signs in with a normalised email and a stable user ID", async () => {
    const res = await call("/api/auth/login", { body: { email: "  Asha@Example.com " } });
    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, "asha@example.com");
    assert.equal(res.body.user.id, userIdFor("asha@example.com"));
    assert.equal(res.body.user.name, "asha");
    assert.ok(res.body.session_token.length > 20);
  });

  it("keeps a given name", async () => {
    const res = await call("/api/auth/login", { body: { email: "a@b.co", name: " Asha Rao " } });
    assert.equal(res.body.user.name, "Asha Rao");
  });

  it("rejects an invalid email", async () => {
    const res = await call("/api/auth/login", { body: { email: "not-an-email" } });
    assert.equal(res.status, 400);
    assert.equal(res.body.error, "A valid email is required.");
  });

  it("answers malformed JSON with a JSON 400", async () => {
    const res = await fetch(`${api}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{oops",
    });
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: "Bad request." });
  });
});

describe("GET /api/me", () => {
  it("returns the signed-in user", async () => {
    const session = await login();
    const res = await call("/api/me", { session });
    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, "asha@example.com");
  });

  it("refuses without a session", async () => {
    const res = await call("/api/me");
    assert.equal(res.status, 401);
  });

  it("refuses an unknown session", async () => {
    const res = await call("/api/me", { session: "made-up" });
    assert.equal(res.status, 401);
  });
});

describe("POST /api/auth/logout", () => {
  it("ends the session", async () => {
    const session = await login();
    const out = await call("/api/auth/logout", { method: "POST", session });
    assert.equal(out.status, 204);
    const res = await call("/api/me", { session });
    assert.equal(res.status, 401);
  });
});

describe("unknown routes", () => {
  it("answer a JSON 404", async () => {
    const res = await call("/api/nope");
    assert.equal(res.status, 404);
    assert.deepEqual(res.body, { error: "Not found." });
  });
});

describe("CORS", () => {
  it("allows a localhost origin and refuses others by default", async () => {
    const ok = await fetch(`${api}/health`, { headers: { Origin: "http://localhost:5173" } });
    assert.equal(ok.headers.get("access-control-allow-origin"), "http://localhost:5173");
    const no = await fetch(`${api}/health`, { headers: { Origin: "https://evil.example" } });
    assert.equal(no.headers.get("access-control-allow-origin"), null);
  });
});

describe("SessionStore", () => {
  it("expires a session after its lifetime", () => {
    let now = 0;
    const store = new SessionStore(() => now);
    const { sessionToken } = store.signIn("a@b.co", "A");
    assert.ok(store.userFor(sessionToken));
    now += 13 * 60 * 60 * 1000;
    assert.equal(store.userFor(sessionToken), undefined);
  });
});

describe("loadConfig", () => {
  it("runs with no environment at all", () => {
    assert.deepEqual(loadConfig({}), { port: 3000, corsOrigins: [] });
  });

  it("reads the port and the CORS list", () => {
    assert.deepEqual(loadConfig({ PORT: "4000", CORS_ORIGINS: "http://a.test, http://b.test" }), {
      port: 4000,
      corsOrigins: ["http://a.test", "http://b.test"],
    });
  });

  it("rejects a bad port", () => {
    assert.throws(() => loadConfig({ PORT: "abc" }), ConfigError);
  });
});
