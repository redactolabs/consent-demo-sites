// The demo company's API. Four routes:
//
//   GET  /health
//   POST /api/auth/login    demo login: { email, name? } -> session token
//   GET  /api/me            who is signed in
//   POST /api/auth/logout
//
// Signed-in routes need `Authorization: Bearer <session token>`.

import cors from "cors";
import express, {
  type Application,
  type NextFunction,
  type Request,
  type Response,
} from "express";

import type { ServerConfig } from "./config.js";
import { type DemoUser, SessionStore, normaliseEmail } from "./users.js";

interface ErrorBody {
  error: string;
}

export type AuthedRequest = Request & { user?: DemoUser; sessionToken?: string };

const LOCALHOST_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const MAX_NAME_CHARS = 100;

export function createApp(
  config: ServerConfig,
  sessions: SessionStore = new SessionStore(),
): Application {
  const app = express();
  app.disable("x-powered-by");
  app.use(cors({ origin: corsOrigin(config.corsOrigins) }));
  app.use(express.json({ limit: "10kb" }));

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  // A demo login: no password. A real login verifies the email (or phone) before
  // it trusts it.
  app.post("/api/auth/login", (req, res) => {
    const email = normaliseEmail(req.body?.email);
    if (!email) {
      sendError(res, 400, { error: "A valid email is required." });
      return;
    }
    const rawName = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const name = rawName.slice(0, MAX_NAME_CHARS) || email.split("@")[0] || email;

    const { sessionToken, user } = sessions.signIn(email, name);
    log("login", { user_id: user.id });
    res.json({ session_token: sessionToken, user });
  });

  const requireLogin = (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const header = req.get("authorization") ?? "";
    const sessionToken = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    const user = sessionToken ? sessions.userFor(sessionToken) : undefined;
    if (!user) {
      sendError(res, 401, { error: "Not signed in. Log in again." });
      return;
    }
    req.user = user;
    req.sessionToken = sessionToken;
    next();
  };

  app.get("/api/me", requireLogin, (req: AuthedRequest, res) => {
    res.json({ user: req.user });
  });

  app.post("/api/auth/logout", requireLogin, (req: AuthedRequest, res) => {
    if (req.sessionToken) sessions.signOut(req.sessionToken);
    log("logout", { user_id: req.user?.id });
    res.status(204).end();
  });

  app.use((_req, res) => {
    sendError(res, 404, { error: "Not found." });
  });

  // Malformed JSON and anything unexpected end here, as JSON like every other error.
  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status = isHttpError(error) ? error.status : 500;
    if (status >= 500) log("unhandled error", { message: String(error) });
    sendError(res, status, { error: status < 500 ? "Bad request." : "Internal error." });
  });

  return app;
}

function sendError(res: Response, status: number, body: ErrorBody): void {
  res.status(status).json(body);
}

function corsOrigin(allowed: string[]) {
  return (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    // Native apps and curl send no Origin; CORS does not apply to them.
    if (!origin) return callback(null, true);
    const ok = allowed.length > 0 ? allowed.includes(origin) : LOCALHOST_ORIGIN.test(origin);
    callback(null, ok);
  };
}

function isHttpError(error: unknown): error is { status: number } {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof error.status === "number" &&
    error.status >= 400 &&
    error.status < 600
  );
}

// One JSON line per event. Never log session tokens or other secrets.
export function log(event: string, extra: Record<string, unknown> = {}): void {
  if (process.env.NODE_ENV === "test") return;
  console.log(JSON.stringify({ time: new Date().toISOString(), event, ...extra }));
}
