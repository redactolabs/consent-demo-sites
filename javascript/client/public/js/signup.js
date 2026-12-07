// Sign-up: sign in with the app's own backend, keep the session, go to the dashboard.

import { login } from "./api.js";
import { saveSession } from "./session.js";
import { element, hideError, showError } from "./ui.js";

const form = element("signup-form", HTMLFormElement);
const nameInput = element("name", HTMLInputElement);
const emailInput = element("email", HTMLInputElement);
const submitButton = element("submit", HTMLButtonElement);
const status = element("status", HTMLParagraphElement);
const errorBox = element("error", HTMLDivElement);
const sessionEndedBox = element("session-ended", HTMLDivElement);

const SUBMIT_LABEL = submitButton.textContent ?? "Create account";

if (new URLSearchParams(window.location.search).has("session-ended")) {
  sessionEndedBox.hidden = false;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  void signUp(emailInput.value.trim(), nameInput.value.trim());
});
submitButton.disabled = false;

/**
 * @param {string} email
 * @param {string} name
 */
async function signUp(email, name) {
  hideError(errorBox);
  sessionEndedBox.hidden = true;

  try {
    setBusy("Signing in…");
    const { session_token, user } = await login(email, name);
    saveSession({ sessionToken: session_token, user });
    window.location.assign("dashboard.html");
  } catch (error) {
    console.error("Sign-up failed:", error);
    showError(errorBox, error);
    setIdle();
  }
}

/** @param {string} message */
function setBusy(message) {
  submitButton.disabled = true;
  submitButton.textContent = "Please wait…";
  status.textContent = message;
}

function setIdle() {
  submitButton.disabled = false;
  submitButton.textContent = SUBMIT_LABEL;
  status.textContent = "";
}
