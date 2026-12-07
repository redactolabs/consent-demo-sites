# Plain JavaScript demo

## What this is

The Demo App is a sample app that stands in for a Redacto customer's product. This folder holds its website (`client/`) and its backend (`server/`). The website
has no framework and no build step: plain HTML pages and ES modules, the same shape as a WordPress, PHP or static
site. There is no Redacto code yet: adding it is your job.

The journey:

1. **Home** (`index.html`): the landing page, with Sign up.
2. **Sign up** (`signup.html`): name and email. The page calls `POST /api/auth/login` and keeps the session it gets
   back.
3. **Dashboard** (`dashboard.html`): your name, email and user ID, with **Log out**.
4. **Log out**: the page calls `POST /api/auth/logout`, forgets the session and goes back to Home.

If the backend answers 401 (the session is gone), the page forgets the session and sends you to Sign up with a
message. If the backend can't be reached, the page says so and names the URL it tried.

```
javascript/
  README.md
  server/                 the company's backend (a copy of shared/server; don't edit it here)
  client/
    public/               the website: deploy this folder as it is
      config.js           the backend URL, the site's only setting
      index.html          home
      signup.html
      dashboard.html
      js/
        api.js            every call to the backend
        signup.js         the sign-up form
        dashboard.js      the signed-in page and log out
        session.js        the demo session in sessionStorage
        ui.js             DOM helpers and the error box
      css/styles.css
    jsconfig.json         type-checks the JavaScript through its JSDoc
    serve.json            local dev server settings
    package.json          dev tools only: a static server and the type checker
```

## Prerequisites

- Node.js 20 or later (used: Node 22.13.0, npm 10.9.2). The website itself needs no Node: npm only runs a local static
  server and the type check.
- A browser with ES module support (any current Chrome, Edge, Firefox or Safari).

Versions used: `serve` 14.2.8, TypeScript 5.9.3.

## Run it

**1. The backend** (terminal 1). It needs no `.env`.

```sh
cd javascript/server
npm install
npm run dev             # http://localhost:3000
```

Check it: `curl http://localhost:3000/health` returns `{"ok":true}`.

**2. The website** (terminal 2):

```sh
cd javascript/client
npm install
npm run dev             # http://localhost:5173
```

Open http://localhost:5173, choose **Sign up**, enter a name and an email, and choose **Create account**. You land on
the dashboard.

`public/` is plain static files, so any static server works instead of `npm run dev`, for example
`cd public && python3 -m http.server 5173`. Opening the files with `file://` does not work: browsers don't load ES
modules from disk.

`npm run build` type-checks the JavaScript (`tsc` with `checkJs`, strict). There is nothing to compile; `public/` is
what you deploy.

**The backend URL** is `BACKEND_URL` in `client/public/config.js`, default `http://localhost:3000`.

**Another device on your network** (a phone, a tablet): the page and the backend must both be reachable from it.

1. Find your computer's LAN IP, for example `192.168.1.20`.
2. Set `BACKEND_URL` in `config.js` to `http://192.168.1.20:3000`.
3. Start the server with the page's origin allowed: `CORS_ORIGINS=http://192.168.1.20:5173 npm run dev`. Without it
   the backend only accepts `localhost` and `127.0.0.1` origins.
4. Open `http://192.168.1.20:5173` on the device.

## How the app is built

| Concern | File | Function |
| --- | --- | --- |
| Every backend call | `client/public/js/api.js` | `login()`, `getMe()`, `logout()`; `BackendError` (`status` 0 when the backend can't be reached) |
| Backend URL | `client/public/config.js` | `BACKEND_URL` |
| Session | `client/public/js/session.js` | `saveSession()`, `loadSession()`, `clearSession()`; kept in `sessionStorage` |
| Home | `client/public/index.html` | static page |
| Sign up | `client/public/signup.html`, `client/public/js/signup.js` | `signUp()`: `login()`, then `saveSession()` and on to `dashboard.html` |
| Dashboard | `client/public/dashboard.html`, `client/public/js/dashboard.js` | `main()`: no session goes to sign-up; `getMe()` fills in the account, a 401 clears the session and goes to `signup.html?session-ended` |
| Log out | `client/public/js/dashboard.js` | the Log out button: `logout()`, `clearSession()`, then `index.html` |
| Error display | `client/public/js/ui.js` | `showError()`, `hideError()` |
| Styles | `client/public/css/styles.css` | design tokens as CSS variables |

The client has no unit tests. `npm run build` (the strict type check) is its check, and CI runs it.

## Your task: add Redacto

Use the JavaScript SDK, `consent-sdk-js`, as a script tag from the Redacto CDN:

```html
<script src="https://cdn.redacto.io/consent/notice-sdk/v2/redacto.global.js"></script>
```

The Privacy Center is a separate file: `https://cdn.redacto.io/consent/notice-sdk/v2/redacto-privacy-center.global.js`.
For types in `jsconfig.json`, the same SDK is on npm as
[`@redacto.io/consent-sdk-js`](https://www.npmjs.com/package/@redacto.io/consent-sdk-js).

Goals:

- [ ] Backend: add a route to `server/src/app.ts` that mints a consent token for the signed-in user. Put it behind
  `requireLogin`, take the user from `req.user` (never from the request body), and call Redacto with a CMS API key
  kept in `server/.env`. Add a refresh route too.
- [ ] After sign-up, show the consent notice before the dashboard (`client/public/signup.html`,
  `client/public/js/signup.js`). Decide what Decline does.
- [ ] Add the Privacy Center, reachable from the dashboard (`client/public/dashboard.html`, with a new page of its
  own).
- [ ] Handle an expired token.
- [ ] On log out, sign the Privacy Center out too (`client/public/js/dashboard.js`).

Credentials, environments and docs: [Root README → Integrating Redacto](../README.md#integrating-redacto).

## Troubleshooting

| What you see | Cause and fix |
| --- | --- |
| "Could not reach the backend at http://localhost:3000…" | The server isn't running, `config.js` points at the wrong host or port, or the backend refused the page's origin (CORS). For a non-localhost origin, start the server with `CORS_ORIGINS` set to it. |
| Sent back to sign-up with "Your session ended" | The backend answered 401 to the session. It keeps sessions in memory, so restarting it (including `npm run dev` reloading after an edit) signs everyone out. Sign up again. |
| A blank page, or modules not loading | The page was opened with `file://`. Serve `public/` over HTTP. |
