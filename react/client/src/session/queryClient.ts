import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";

import { BackendError } from "../api/backend";
import { clearSession } from "./session";

// A 401 from our backend means the session is gone (expired, or the server
// restarted: it keeps sessions in memory). Forget it; the protected routes then
// send the user back to sign up.
function onBackendError(error: Error): void {
  if (error instanceof BackendError && error.isSessionLost) clearSession("expired");
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: onBackendError }),
  mutationCache: new MutationCache({ onError: onBackendError }),
  defaultOptions: {
    // Show a failure as it happens instead of retrying behind the user's back.
    queries: { retry: false, refetchOnWindowFocus: false },
    mutations: { retry: false },
  },
});
