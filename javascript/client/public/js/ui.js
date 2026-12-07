// Small DOM helpers shared by the pages.

import { BackendError } from "./api.js";

/**
 * Looks up an element the page's HTML must contain, typed by its constructor.
 * @template {HTMLElement} T
 * @param {string} id
 * @param {{ new (): T }} type
 * @returns {T}
 */
export function element(id, type) {
  const found = document.getElementById(id);
  if (!(found instanceof type)) {
    throw new Error(`#${id} is missing or is not a ${type.name}.`);
  }
  return found;
}

/**
 * Fills an alert box with what went wrong, and the HTTP status when the backend
 * answered.
 * @param {HTMLElement} box
 * @param {unknown} error
 */
export function showError(box, error) {
  const { title, lines } = describe(error);
  const heading = document.createElement("p");
  heading.className = "alert-title";
  heading.textContent = title;
  box.replaceChildren(heading);
  for (const line of lines) {
    const p = document.createElement("p");
    p.className = "alert-line";
    p.textContent = line;
    box.append(p);
  }
  box.hidden = false;
}

/** @param {HTMLElement} box */
export function hideError(box) {
  box.hidden = true;
  box.replaceChildren();
}

/**
 * @param {unknown} error
 * @returns {{ title: string, lines: string[] }}
 */
function describe(error) {
  if (error instanceof BackendError) {
    return { title: error.message, lines: error.status > 0 ? [`HTTP ${error.status}`] : [] };
  }
  if (error instanceof Error) return { title: error.message, lines: [] };
  return { title: "Something went wrong.", lines: [String(error)] };
}
