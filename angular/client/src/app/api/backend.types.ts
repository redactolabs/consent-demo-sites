// The demo server's contract (../server/src/app.ts), as the app sees it.

export interface DemoUser {
  id: string;
  email: string;
  name: string;
}

/** POST /api/auth/login */
export interface LoginResponse {
  session_token: string;
  user: DemoUser;
}

/** Every error the server sends. */
export interface ErrorBody {
  error: string;
}

/**
 * A failed call to the demo server.
 *   status 0    the server is not reachable
 *   status 401  the session is gone: sign in again
 */
export class BackendError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'BackendError';
  }
}
