// Every call the app makes to its own backend (../server).

import { BACKEND_URL } from "./backendUrl";

export interface DemoUser {
  id: string;
  email: string;
  name: string;
}

export interface LoginResponse {
  session_token: string;
  user: DemoUser;
}

/**
 * A failed backend call. `status` 0 means the backend could not be reached at all;
 * 401 means the session is gone.
 */
export class BackendError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "BackendError";
  }
}

export function login(email: string, name: string): Promise<LoginResponse> {
  return request("POST", "/api/auth/login", { body: { email, name }, parse: parseLogin });
}

/** Who the session belongs to. Answers 401 once the backend has forgotten the session. */
export function getMe(sessionToken: string): Promise<DemoUser> {
  return request("GET", "/api/me", { sessionToken, parse: parseMe });
}

export async function logout(sessionToken: string): Promise<void> {
  await request("POST", "/api/auth/logout", { sessionToken, parse: () => null });
}

interface RequestOptions<T> {
  sessionToken?: string;
  body?: object;
  parse: (json: unknown) => T | undefined;
}

async function request<T>(
  method: "GET" | "POST",
  path: string,
  { sessionToken, body, parse }: RequestOptions<T>,
): Promise<T> {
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
      `Could not reach the backend at ${BACKEND_URL}. Is the server running, and can this device reach that address?`,
    );
  }

  const json: unknown = await response.json().catch(() => undefined);

  if (!response.ok) {
    const error = isRecord(json) && typeof json.error === "string" ? json.error : undefined;
    throw new BackendError(response.status, error ?? `The backend answered ${response.status}.`);
  }

  const parsed = parse(json);
  if (parsed === undefined) {
    throw new BackendError(
      response.status,
      `Unexpected response from ${path}. Is EXPO_PUBLIC_BACKEND_URL pointing at the demo server?`,
    );
  }
  return parsed;
}

function parseLogin(json: unknown): LoginResponse | undefined {
  if (!isRecord(json) || typeof json.session_token !== "string") return undefined;
  const user = parseUser(json.user);
  return user ? { session_token: json.session_token, user } : undefined;
}

function parseMe(json: unknown): DemoUser | undefined {
  return isRecord(json) ? parseUser(json.user) : undefined;
}

function parseUser(value: unknown): DemoUser | undefined {
  if (!isRecord(value)) return undefined;
  const { id, email, name } = value;
  if (typeof id !== "string" || typeof email !== "string" || typeof name !== "string") {
    return undefined;
  }
  return { id, email, name };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
