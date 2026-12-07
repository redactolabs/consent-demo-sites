import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";

import { lastSessionEnd, type Session, useSession } from "../session/session";

/**
 * Renders its children only for a signed-in user. After a logout that means the
 * home page; anyone else (never signed in, or the session expired) goes to sign up.
 */
export function RequireSession({ children }: { children: (session: Session) => ReactNode }) {
  const session = useSession();
  if (!session) return <Navigate to={lastSessionEnd() === "logout" ? "/" : "/signup"} replace />;
  return children(session);
}
