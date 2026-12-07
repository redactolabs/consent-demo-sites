// Where the app keeps its own sign-in between pages: sessionStorage. It survives
// signup.html -> dashboard.html and is gone when the tab closes.
//
// Demo only. Any script on the page can read sessionStorage, so a production app
// keeps its session in an httpOnly cookie set by its backend instead.

/** @typedef {{ sessionToken: string, user: import("./api.js").User }} Session */

const KEY = "demo.session";

/** @param {Session} session */
export function saveSession(session) {
  sessionStorage.setItem(KEY, JSON.stringify(session));
}

/** @returns {Session | null} */
export function loadSession() {
  const raw = sessionStorage.getItem(KEY);
  if (!raw) return null;
  try {
    /** @type {unknown} */
    const value = JSON.parse(raw);
    return isSession(value) ? value : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  sessionStorage.removeItem(KEY);
}

/**
 * @param {unknown} value
 * @returns {value is Session}
 */
function isSession(value) {
  if (typeof value !== "object" || value === null) return false;
  if (!("sessionToken" in value) || typeof value.sessionToken !== "string") return false;
  if (!("user" in value) || typeof value.user !== "object" || value.user === null) return false;
  const user = value.user;
  return (
    "id" in user &&
    typeof user.id === "string" &&
    "email" in user &&
    typeof user.email === "string" &&
    "name" in user &&
    typeof user.name === "string"
  );
}
