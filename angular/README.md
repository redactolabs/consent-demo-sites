# Angular demo

## What this is

The Demo App is a sample app that stands in for a Redacto customer's product. This folder holds its Angular app (`client/`) and its backend (`server/`). The app is
Angular 21: standalone components, zoneless, with server-side rendering for the public pages. There is no Redacto code
yet: adding it is your job.

The journey:

1. **Home**: a landing page with Sign up.
2. **Sign up**: name and email. The app calls `POST /api/auth/login` and keeps the session it gets back.
3. **Dashboard**: your name, email and user ID, with **Log out**.
4. **Log out**: the app calls `POST /api/auth/logout`, forgets the session and goes back to Home.

If the backend answers 401 (the session is gone), the app forgets the session and sends you to Sign up with a
message. If the backend can't be reached, the page says so and names the URL it tried.

## Prerequisites

Tested with:

- Node.js 22.13.0 and npm 10.9.2. Angular 21 needs Node `^20.19`, `^22.12` or `>=24`.
- Angular CLI 21.2.32 and `@angular/core` 21.2.27, installed by `npm install`. No global CLI is needed.
- TypeScript 5.9.3.

## Run it

**1. The server** (terminal 1). It needs no `.env`.

```sh
cd server
npm install
npm run dev              # http://localhost:3000
```

Check it: `curl http://localhost:3000/health` returns `{"ok":true}`.

**2. The client** (terminal 2):

```sh
cd client
npm install
npm start                # http://localhost:4200
```

Open http://localhost:4200, click **Sign up**, and enter a name and an email (`you@example.com` works). You land on
the dashboard.

**The production build**, with server-side rendering:

```sh
cd client
npm run build
PORT=4000 npm run serve:ssr    # http://localhost:4000
```

`npm run typecheck` runs TypeScript only. `npm run build` also checks the templates in strict mode.

**The backend URL** is `backendUrl` in `client/src/environments/environment.ts`, default `http://localhost:3000`.

**Opening the app on a phone or another computer.** This is a web app, so it doesn't use an emulator. Use your
machine's LAN IP:

1. Run `npm start -- --host 0.0.0.0` in `client/`.
2. Set `backendUrl` to `http://<LAN-IP>:3000`.
3. Start the server with `CORS_ORIGINS=http://<LAN-IP>:4200 npm run dev`. By default it only allows localhost origins.
4. Open `http://<LAN-IP>:4200` on the phone.

If Angular rejects the request because of the host name, add the IP to `security.allowedHosts` in
`client/angular.json`. (Not tried on a device for this demo.)

## How the app is built

| Concern | File | Class / function |
| --- | --- | --- |
| Every backend call | `client/src/app/api/backend.service.ts` | `BackendService`: `login()`, `me()`, `logout()` |
| Session lost (401) | `client/src/app/api/backend.service.ts` | `BackendService.sendSigned()`: clears the session and goes to `/signup?reason=session-ended` |
| Response types and errors | `client/src/app/api/backend.types.ts` | `DemoUser`, `LoginResponse`, `ErrorBody`, `BackendError` (`status` 0 when the server can't be reached) |
| Session | `client/src/app/api/session.service.ts` | `SessionService`: `start()`, `clear()`, `user` signal; kept in `sessionStorage` |
| Routes and the sign-in guard | `client/src/app/app.routes.ts` | `routes`, `signedIn` |
| Server rendering | `client/src/app/app.routes.server.ts`, `client/src/server.ts` | Home and Sign up are prerendered; the dashboard renders in the browser |
| App shell | `client/src/app/app.ts` | `App` |
| Home | `client/src/app/pages/home.page.ts` | `HomePage` |
| Sign up | `client/src/app/pages/signup.page.ts` | `SignupPage.submit()`: `login()`, then `/dashboard` |
| Dashboard | `client/src/app/pages/dashboard.page.ts` | `DashboardPage`: checks the session with `me()`, shows the user, `logout()` |
| Error display | `client/src/app/error-panel.component.ts` | `ErrorPanelComponent`: message and HTTP status |
| Styles | `client/src/styles.css` | design tokens as CSS variables |

The client has no unit tests. `npm run typecheck` and `npm run build` (strict templates) are its checks, and CI runs
both.

## Your task: add Redacto

Use the JavaScript SDK, `consent-sdk-js`, as a script tag from the Redacto CDN:

```html
<script src="https://cdn.redacto.io/consent/notice-sdk/v2/redacto.global.js"></script>
```

The Privacy Center is a separate file: `https://cdn.redacto.io/consent/notice-sdk/v2/redacto-privacy-center.global.js`.
For types, the same SDK is on npm as
[`@redacto.io/consent-sdk-js`](https://www.npmjs.com/package/@redacto.io/consent-sdk-js).

Goals:

- [ ] Backend: add a route to `server/src/app.ts` that mints a consent token for the signed-in user. Put it behind
  `requireLogin`, take the user from `req.user` (never from the request body), and call Redacto with a CMS API key
  kept in `server/.env`. Add a refresh route too.
- [ ] After sign-up, show the consent notice before the dashboard (`client/src/app/pages/signup.page.ts`, and the
  script tag in `client/src/index.html`). Decide what Decline does.
- [ ] Add the Privacy Center, reachable from the dashboard (`client/src/app/pages/dashboard.page.ts`, with a new route
  in `client/src/app/app.routes.ts`).
- [ ] Handle an expired token.
- [ ] On log out, sign the Privacy Center out too (`BackendService.logout()` in
  `client/src/app/api/backend.service.ts`).

Credentials, environments and docs: [Root README → Integrating Redacto](../README.md#integrating-redacto).

## Troubleshooting

| What you see | Cause and fix |
| --- | --- |
| "Can't reach the demo server at http://localhost:3000. Is it running?" | Start the server, or fix `backendUrl`. If the server is running, look for a CORS error in the browser console. The page's origin must be localhost or listed in the server's `CORS_ORIGINS`. |
| "Your session ended. Sign in again to continue." | The backend answered 401. Sessions live in the server's memory, so restarting the server (including `npm run dev` reloading after an edit) ends every session. |
| `ng serve` refuses to start on your Node version | Angular 21 needs Node `^20.19`, `^22.12` or `>=24`. |
