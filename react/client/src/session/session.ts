// The signed-in user of the demo company, as the app remembers it.
//
// It lives in sessionStorage so a page reload keeps you signed in; closing the tab
// signs you out. A real app would use its own auth (an httpOnly cookie, say).

import { useSyncExternalStore } from "react";

import type { User } from "../api/types";

export interface Session {
  sessionToken: string;
  user: User;
}

/** Why the last session ended: the user logged out, or the backend forgot it (401). */
export type SessionEnd = "logout" | "expired";

const STORAGE_KEY = "demo-app.session";
const listeners = new Set<() => void>();
let current: Session | null = readStored();
let lastEnd: SessionEnd | null = null;

export function getSession(): Session | null {
  return current;
}

export function setSession(session: Session): void {
  current = session;
  lastEnd = null;
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  notify();
}

export function clearSession(reason: SessionEnd): void {
  current = null;
  lastEnd = reason;
  sessionStorage.removeItem(STORAGE_KEY);
  notify();
}

export function lastSessionEnd(): SessionEnd | null {
  return lastEnd;
}

export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, getSession);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

function readStored(): Session | null {
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function isSession(value: unknown): value is Session {
  if (typeof value !== "object" || value === null) return false;
  if (!("sessionToken" in value) || typeof value.sessionToken !== "string") return false;
  if (!("user" in value) || typeof value.user !== "object" || value.user === null) return false;
  const { user } = value;
  return (
    "id" in user &&
    typeof user.id === "string" &&
    "email" in user &&
    typeof user.email === "string" &&
    "name" in user &&
    typeof user.name === "string"
  );
}
