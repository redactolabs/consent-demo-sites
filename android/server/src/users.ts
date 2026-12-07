// The demo company's own users and login sessions, kept in memory.
//
// A real app has a database and a proper login (password, OTP, SSO).

import { createHash, randomBytes } from "node:crypto";

export interface DemoUser {
  /** Stable user ID: the same email always gets the same ID. */
  id: string;
  email: string;
  name: string;
}

interface Session {
  user: DemoUser;
  expiresAt: number;
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_SESSIONS = 10_000;

export class SessionStore {
  // A Map keeps insertion order, so the first key is always the oldest session.
  private readonly sessions = new Map<string, Session>();

  constructor(private readonly now: () => number = Date.now) {}

  /** Signs a user in and returns the session token the app sends as a Bearer token. */
  signIn(email: string, name: string): { sessionToken: string; user: DemoUser } {
    this.evictExpired();
    while (this.sessions.size >= MAX_SESSIONS) {
      const oldest = this.sessions.keys().next();
      if (oldest.done) break;
      this.sessions.delete(oldest.value);
    }

    const user: DemoUser = { id: userIdFor(email), email, name };
    const sessionToken = randomBytes(32).toString("base64url");
    this.sessions.set(sessionToken, { user, expiresAt: this.now() + SESSION_TTL_MS });
    return { sessionToken, user };
  }

  userFor(sessionToken: string): DemoUser | undefined {
    const session = this.sessions.get(sessionToken);
    if (!session) return undefined;
    if (session.expiresAt <= this.now()) {
      this.sessions.delete(sessionToken);
      return undefined;
    }
    return session.user;
  }

  signOut(sessionToken: string): void {
    this.sessions.delete(sessionToken);
  }

  private evictExpired(): void {
    const now = this.now();
    for (const [token, session] of this.sessions) {
      if (session.expiresAt <= now) this.sessions.delete(token);
    }
  }
}

// The same email always gets the same ID, so a user who signs in again after a
// server restart is still the same user.
export function userIdFor(email: string): string {
  const digest = createHash("sha256").update(email).digest("hex").slice(0, 20);
  return `demo-user-${digest}`;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normaliseEmail(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const email = value.trim().toLowerCase();
  return EMAIL_PATTERN.test(email) && email.length <= 254 ? email : undefined;
}
