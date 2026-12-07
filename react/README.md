# React demo

## What this is

The Demo App is a sample app that stands in for a Redacto customer's product. This folder holds its React web app (`client/`) and its backend (`server/`). There
is no Redacto code yet: adding it is your job.

The journey:

1. **Home**: the landing page, with Sign up.
2. **Sign up**: name and email. The app calls `POST /api/auth/login` and keeps the session it gets back.
3. **Dashboard**: your name, email and user ID, with **Log out**.
4. **Log out**: the app calls `POST /api/auth/logout`, forgets the session and goes back to Home.

If the backend answers 401 (the session is gone), the app forgets the session and sends you to Sign up with a
message. If the backend can't be reached, the page says so and names the URL it tried.

## Prerequisites

Versions this demo was built and tested with:

| Tool | Version |
| --- | --- |
| Node.js | 22.13.0 (20 or later works) |
| npm | 10.9.2 |
| React / React DOM | 19.3.1 |
| Vite | 6.4.6 |
| TypeScript | 5.8.3 (strict) |
| React Router | 7.18.7 |
| TanStack Query | 5.108.6 |
| Tailwind CSS | 4.3.5 |

## Run it

**1. The server** (terminal 1). It needs no `.env`.

```sh
cd server
npm install
npm run dev             # http://localhost:3000
```

Check it: `curl http://localhost:3000/health` returns `{"ok":true}`. See [`server/README.md`](server/README.md) for
its routes.

**2. The client** (terminal 2):

```sh
cd client
npm install
npm run dev             # http://localhost:5173
```

Open http://localhost:5173, click **Sign up**, enter a name and `you@example.com`, and you land on the dashboard.

The client's only setting is the backend URL: `VITE_BACKEND_URL`, default `http://localhost:3000`. To change it,
`cp env.example .env` in `client/` and edit it, or set it inline: `VITE_BACKEND_URL=http://localhost:3001 npm run dev`.
Vite reads it at start-up, so restart `npm run dev` after a change.

Other scripts: `npm run build` (typecheck and production build into `dist/`), `npm run typecheck`, `npm run lint`,
`npm run preview` (serve the build).

**On a phone on the same Wi-Fi**: run the client with `npm run dev -- --host`, set
`VITE_BACKEND_URL=http://<your computer's LAN IP>:3000`, and start the server with
`CORS_ORIGINS=http://<LAN IP>:5173 npm run dev`. Then open `http://<LAN IP>:5173` on the phone.

## How the app is built

| Concern | File | Function / component |
| --- | --- | --- |
| Every backend call | `client/src/api/backend.ts` | `login()`, `getMe()`, `logout()`; `BackendError` (`status` 0 when the backend can't be reached) |
| Response types | `client/src/api/types.ts` | `User`, `LoginResponse`, `ErrorBody` |
| Session | `client/src/session/session.ts` | `setSession()`, `clearSession()`, `useSession()`; kept in `sessionStorage` |
| Session lost (401) | `client/src/session/queryClient.ts` | `onBackendError`: any 401 clears the session |
| Log out | `client/src/session/signOut.ts` | `signOut()`: clears the session, then `POST /api/auth/logout` |
| Routes | `client/src/App.tsx` | `App` |
| Protected routes | `client/src/components/RequireSession.tsx` | `RequireSession`: no session sends you to `/signup` (or Home after a log out) |
| Home | `client/src/pages/Home.tsx` | `Home` |
| Sign up | `client/src/pages/SignUp.tsx` | `SignUp`: the `signUp` mutation calls `login()`, then `setSession()` and goes to `/dashboard` |
| Dashboard | `client/src/pages/Dashboard.tsx` | `Dashboard`: `getMe()` with loading, error and success states |
| Page chrome | `client/src/components/Layout.tsx` | `Layout`, `Spinner` |
| Error display | `client/src/components/ErrorPanel.tsx` | `ErrorPanel`: message, HTTP status and a hint |
| Design tokens | `client/src/index.css` | Tailwind `@theme` and the `btn-*`, `field`, `card` classes |

The client has no unit tests. `npm run lint` and `npm run build` (which typechecks first) are its checks, and CI runs
both.

## Your task: add Redacto

Use the React SDK: [`@redacto.io/consent-sdk-react`](https://www.npmjs.com/package/@redacto.io/consent-sdk-react).

```sh
cd client
npm install @redacto.io/consent-sdk-react
```

Goals:

- [ ] Backend: add a route to `server/src/app.ts` that mints a consent token for the signed-in user. Put it behind
  `requireLogin`, take the user from `req.user` (never from the request body), and call Redacto with a CMS API key
  kept in `server/.env`. Add a refresh route too.
- [ ] After sign-up, show the consent notice before the dashboard (`client/src/pages/SignUp.tsx`). Decide what
  Decline does.
- [ ] Add the Privacy Center, reachable from the dashboard (`client/src/pages/Dashboard.tsx`, with a new route in
  `client/src/App.tsx`).
- [ ] Handle an expired token.
- [ ] On log out, sign the Privacy Center out too (`client/src/session/signOut.ts`).

Credentials, environments and docs: [Root README → Integrating Redacto](../README.md#integrating-redacto).

## Troubleshooting

| What you see | Cause | Fix |
| --- | --- | --- |
| "Could not reach the backend at http://localhost:3000" | The server isn't running, is on another port, or CORS refused this origin | Start `server/` (`npm run dev`). Check `VITE_BACKEND_URL`. If the page isn't on localhost, start the server with `CORS_ORIGINS` set to the page's origin. |
| "Your session ended … Sign up again" | The backend answered 401. It keeps sessions in memory, so every server restart (including `npm run dev` reloading after an edit) forgets them | Sign up again. |
| A changed `VITE_BACKEND_URL` has no effect | Vite reads `.env` only at start-up | Restart `npm run dev`. |
| Another client port | `npm run dev -- --port 5101` | Any `localhost` port passes the server's default CORS. |
