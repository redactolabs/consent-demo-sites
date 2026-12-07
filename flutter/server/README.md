# Demo server

The backend of the Demo App, a sample app that stands in for a Redacto customer's product. Every demo has the same copy. The source is `shared/server`, and `node scripts/sync-servers.mjs` copies it into the demos, so change it there.

It does one thing: it knows who is signed in. The login is a demo with no password. You type an email and get a session token, which the app sends with every signed-in request. A real app verifies the email (password, OTP, SSO) before it trusts it.

## Run it

```sh
npm install
npm run dev             # http://localhost:3000, restarts on change
```

It needs no configuration. To change the port or the allowed browser origins, run `cp env.example .env` and edit it.

`npm test` runs the route tests. `npm run build && npm start` runs the compiled server.

## Routes

| Route | Auth | What it does |
| --- | --- | --- |
| `GET /health` | none | `{ ok: true }` |
| `POST /api/auth/login` | none | `{ email, name? }` → `{ session_token, user: { id, email, name } }` |
| `GET /api/me` | session | `{ user }` |
| `POST /api/auth/logout` | session | 204 |

"Session" means the `Authorization: Bearer <session_token>` header. A signed-in route reads the user from `req.user` (see `requireLogin` in `src/app.ts`).

Errors are JSON: `{ "error": "..." }`.

## Files

| File | Job |
| --- | --- |
| `src/app.ts` | Routes, the login check, the error shape |
| `src/users.ts` | In-memory users and sessions; your database in real life |
| `src/config.ts` | Reads and checks `.env` |
| `src/index.ts` | Starts the server |
| `test/app.test.ts` | Route tests |
