// The signed-in area. Checks the session with the backend and shows who is signed in.

import { BackendError, getMe, logout } from "./api.js";
import { clearSession, loadSession } from "./session.js";
import { element, showError } from "./ui.js";

const loading = element("loading", HTMLParagraphElement);
const content = element("content", HTMLDivElement);
const errorBox = element("error", HTMLDivElement);
const nameField = element("user-name", HTMLElement);
const emailField = element("user-email", HTMLElement);
const idField = element("user-id", HTMLElement);
const logoutButton = element("logout", HTMLButtonElement);

void main();

async function main() {
  const session = loadSession();
  if (!session) {
    window.location.replace("signup.html");
    return;
  }

  logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    try {
      await logout(session.sessionToken);
    } catch (error) {
      // Signed out here either way; the server forgets sessions on restart.
      console.warn("Logout failed:", error);
    }
    clearSession();
    window.location.assign("index.html");
  });

  try {
    const { user } = await getMe(session.sessionToken);
    nameField.textContent = user.name;
    emailField.textContent = user.email;
    idField.textContent = user.id;
    content.hidden = false;
  } catch (error) {
    if (error instanceof BackendError && error.status === 401) {
      clearSession();
      window.location.replace("signup.html?session-ended");
      return;
    }
    showError(errorBox, error);
  } finally {
    loading.hidden = true;
  }
}
