// Every call the app makes to its own backend. Components never call fetch directly.

import type { ErrorBody, LoginResponse, User } from "./types";

export const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL ?? "http://localhost:3000").replace(
  /\/+$/,
  "",
);

/**
 * A failed backend call. `status` is the HTTP status, or 0 when the backend could
 * not be reached at all. 401 means the session is gone.
 */
export class BackendError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "BackendError";
    this.status = status;
  }

  get isSessionLost(): boolean {
    return this.status === 401;
  }
}

/** Demo login: no password. A real app verifies the email before trusting it. */
export function login(email: string, name: string): Promise<LoginResponse> {
  return request<LoginResponse>("POST", "/api/auth/login", { body: { email, name } });
}

export async function getMe(sessionToken: string): Promise<User> {
  const { user } = await request<{ user: User }>("GET", "/api/me", { sessionToken });
  return user;
}

export async function logout(sessionToken: string): Promise<void> {
  await send("POST", "/api/auth/logout", { sessionToken });
}

type Method = "GET" | "POST";

interface RequestOptions {
  sessionToken?: string;
  body?: Record<string, string>;
}

// The server's JSON is trusted to match ./types.ts: it is our own backend.
async function request<T>(method: Method, path: string, options?: RequestOptions): Promise<T> {
  const response = await send(method, path, options);
  return (await response.json()) as T;
}

async function send(
  method: Method,
  path: string,
  { sessionToken, body }: RequestOptions = {},
): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body) headers["Content-Type"] = "application/json";
  if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;

  let response: Response;
  try {
    response = await fetch(`${BACKEND_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new BackendError(
      0,
      `Could not reach the backend at ${BACKEND_URL}. Is the server running, and does CORS allow this origin?`,
    );
  }
  if (response.ok) return response;

  const payload: unknown = await response.json().catch(() => undefined);
  throw new BackendError(
    response.status,
    isErrorBody(payload) ? payload.error : `${method} ${path} failed with HTTP ${response.status}.`,
  );
}

function isErrorBody(value: unknown): value is ErrorBody {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
  );
}
