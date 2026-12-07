// Every call the app makes to its own backend. The browser holds only the
// session token the backend gives it at login.

import { BACKEND_URL } from "../config.js";

/**
 * @typedef {{ id: string, email: string, name: string }} User
 */

/** A failed backend call. `status` 0 means the backend could not be reached. */
export class BackendError extends Error {
  /**
   * @param {number} status
   * @param {string} message
   */
  constructor(status, message) {
    super(message);
    this.name = "BackendError";
    this.status = status;
  }
}

/**
 * The demo login: no password. A real app verifies the email first.
 * @param {string} email
 * @param {string} name
 * @returns {Promise<{ session_token: string, user: User }>}
 */
export function login(email, name) {
  return request("/api/auth/login", { method: "POST", body: { email, name } });
}

/**
 * @param {string} sessionToken
 * @returns {Promise<{ user: User }>}
 */
export function getMe(sessionToken) {
  return request("/api/me", { sessionToken });
}

/**
 * @param {string} sessionToken
 * @returns {Promise<void>}
 */
export function logout(sessionToken) {
  return request("/api/auth/logout", { method: "POST", sessionToken });
}

/**
 * @template T
 * @param {string} path
 * @param {{ method?: "GET" | "POST", sessionToken?: string, body?: object }} [options]
 * @returns {Promise<T>}
 */
async function request(path, { method = "GET", sessionToken, body } = {}) {
  /** @type {Record<string, string>} */
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;

  let response;
  try {
    response = await fetch(`${BACKEND_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // fetch() rejects only when there is no HTTP answer at all: the server is
    // down, the URL is wrong, or CORS refused this page's origin.
    throw new BackendError(
      0,
      `Could not reach the backend at ${BACKEND_URL}. Is it running, and does its CORS_ORIGINS allow ${window.location.origin}?`,
    );
  }

  /** @type {unknown} */
  const payload = response.status === 204 ? undefined : await response.json().catch(() => undefined);
  if (!response.ok) {
    throw toBackendError(response.status, payload);
  }
  return /** @type {T} */ (payload);
}

/**
 * Reads the backend's error shape: `{ error }`.
 * @param {number} status
 * @param {unknown} payload
 * @returns {BackendError}
 */
function toBackendError(status, payload) {
  const message =
    isRecord(payload) && typeof payload.error === "string"
      ? payload.error
      : `The backend answered ${status}.`;
  return new BackendError(status, message);
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isRecord(value) {
  return typeof value === "object" && value !== null;
}
