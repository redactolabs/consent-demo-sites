// The demo server's contract (../server/src/app.ts). Field names match the JSON.

export interface User {
  id: string;
  email: string;
  name: string;
}

/** POST /api/auth/login */
export interface LoginResponse {
  session_token: string;
  user: User;
}

/** Every error the server sends. */
export interface ErrorBody {
  error: string;
}
