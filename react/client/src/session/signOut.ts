import { logout } from "../api/backend";
import { clearSession, getSession } from "./session";
import { queryClient } from "./queryClient";

/**
 * Signs the user out here at once, then tells the backend. A session the server
 * already forgot (401) is as good as logged out, so that call's failure is ignored.
 */
export async function signOut(): Promise<void> {
  const session = getSession();
  clearSession("logout");
  queryClient.clear();
  if (session) await logout(session.sessionToken).catch(() => undefined);
}
