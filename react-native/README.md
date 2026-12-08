# React Native demo

## What this is

The Demo App is a sample app that stands in for a Redacto customer's product. This folder holds its React Native (Expo) app (`client/`) and its backend (`server/`).
There is no Redacto code in either yet. Adding it is your job.

The journey:

1. **Home**: the landing page, with **Sign up**.
2. **Sign up**: name and email. The app calls `POST /api/auth/login` and keeps the session it gets back.
3. **Dashboard**: the app calls `GET /api/me` and shows your name, email and user ID.
4. **Log out**: calls `POST /api/auth/logout`, clears the session and goes back to Home.

If the backend answers 401 (it forgot the session, for example after a restart), the app clears the session and sends
you to sign-up with "Your session ended". If the backend can't be reached, the screen says so and names the URL it tried.

```
react-native/
  README.md
  server/                the company's backend (a copy of shared/server; don't edit it here)
  client/                the Expo app
    env.example          EXPO_PUBLIC_BACKEND_URL, the app's only setting
    app.json             Expo config: name, bundle IDs, plugins
    app/                 screens (expo-router: one file per route)
    src/                 API layer, session, theme, shared components
```

## Prerequisites

| Tool | Version used |
| --- | --- |
| Node.js | 22.13.0 (20 or later works) |
| npm | 10.9.2 |
| Expo SDK | 54 (`expo` 54.0.38) |
| React Native | 0.81.5 |
| React | 19.1.0 |
| expo-router | 6.0.24 |
| TypeScript | 5.9.3 |
| `@tanstack/react-query` | 5.108.6 |

One way to run the app:

- **Android emulator**: Android Studio with an emulator image, or
- **iOS simulator**: Xcode on a Mac, or
- **a physical phone** with Expo Go for SDK 54, or a development build.

**Expo Go and SDK 54.** Expo Go from the app stores only runs the newest SDK, so:

- On an emulator or simulator, `npx expo start` then `a` (Android) or `i` (iOS) installs the matching Expo Go for you.
- On a physical Android phone, install the SDK 54 Expo Go build from https://expo.dev/go.
- On a physical iPhone, or for a real native build, make a development build: `npx expo run:ios` or
  `npx expo run:android` (needs Xcode or Android Studio). This generates the `ios/` and `android/` folders, which are
  git-ignored.

## Run it

**1. The backend** (terminal 1). It needs no `.env`.

```sh
cd react-native/server
npm install
npm run dev             # http://localhost:3000
```

Check it: `curl http://localhost:3000/health` returns `{"ok":true}`. The server listens on all interfaces, so emulators
and phones can reach it.

**2. The app** (terminal 2):

```sh
cd react-native/client
npm install
npx expo start
```

Press `a` for the Android emulator or `i` for the iOS simulator, or scan the QR code with Expo Go on a phone.

**Reaching the backend.** The backend URL comes from `EXPO_PUBLIC_BACKEND_URL` (template: `client/env.example`), read in
`src/backendUrl.ts`. Unset, it defaults to:

| Where the app runs | Default | Why |
| --- | --- | --- |
| Android emulator | `http://10.0.2.2:3000` | `10.0.2.2` is the emulator's address for your computer; `localhost` would be the emulator itself |
| iOS simulator | `http://localhost:3000` | The simulator shares your Mac's network |
| Physical phone | set it yourself | See below |

For a physical phone on the same Wi-Fi as your computer:

1. Find your computer's LAN IP: `ipconfig getifaddr en0` on macOS, `ip addr` on Linux, `ipconfig` on Windows. Say it
   is `192.168.1.20`.
2. `cp env.example .env` in `client/` and set `EXPO_PUBLIC_BACKEND_URL=http://192.168.1.20:3000`.
3. Restart `npx expo start`. Expo bakes `EXPO_PUBLIC_*` values into the bundle, so a change needs a restart (add
   `--clear` if the old value sticks).

Plain HTTP to a local backend works in development. Expo's iOS template allows local networking over HTTP
(`NSAllowsLocalNetworking`), and on Android debug builds allow cleartext traffic. Release builds refuse plain HTTP.

Checks (the same ones CI runs), from `client/`:

```sh
npm run typecheck                                   # tsc --noEmit, strict
npx expo-doctor                                     # dependency versions match SDK 54
npx expo export --platform android --output-dir /tmp/expo-export   # the JS bundle builds
```

## How the app is built

| Screen or concern | File | Function or component |
| --- | --- | --- |
| Backend URL | `client/src/backendUrl.ts` | `BACKEND_URL` |
| API layer: every backend call, typed, and the error type | `client/src/api.ts` | `login()`, `getMe()`, `logout()`, `request()`, `BackendError` |
| Session (in memory) | `client/src/session.tsx` | `SessionProvider`, `useSession()`: `save`, `signOut`, `forget` |
| Providers and the screen stack | `client/app/_layout.tsx` | `RootLayout` |
| Home | `client/app/index.tsx` | `HomeScreen` |
| Sign up | `client/app/signup.tsx` | `SignUpScreen`, its `signUp` mutation |
| Dashboard, 401 handling, Log out | `client/app/dashboard.tsx` | `DashboardScreen`, its `me` query |
| Error display | `client/src/components/ErrorMessage.tsx` | `ErrorMessage` |
| Loading and page layout | `client/src/components/Screen.tsx` | `Screen`, `Loading` |
| No session (after a reload) | `client/src/components/SignedOut.tsx` | `SignedOut` |
| Buttons | `client/src/components/Button.tsx` | `Button` |
| Colours and spacing | `client/src/theme.ts` | `colors`, `space`, `radius` |
| Tests | none in `client/` | CI runs the typecheck, `expo-doctor` and an Android export |

The session token lives in memory only, so reloading the app signs you out. The demo server keeps sessions in memory
too, so a stored token would be dead after a server restart anyway.

## Your task: add Redacto

Install the SDK for this platform, [`@redacto.io/consent-sdk-react-native`](https://www.npmjs.com/package/@redacto.io/consent-sdk-react-native):

```sh
cd react-native/client
npx expo install @redacto.io/consent-sdk-react-native react-native-svg
```

Use `npx expo install`, not `npm install`, for the SDK's native peers: it picks the versions that match Expo SDK 54.
Plain `npm install` takes the newest ones, built for a later Expo (for example `expo-file-system` 58 instead of ~19).
The Privacy Center needs more peers; the SDK's README lists them. Install them the same way, and keep `i18next` and
`react-i18next` on the majors the SDK supports:

```sh
npx expo install @tanstack/react-query dayjs expo-file-system expo-sharing expo-document-picker \
  @react-native-community/datetimepicker
npm install i18next@^23 react-i18next@^13
```

`npx expo install --check` and `npx -y expo-doctor` tell you if anything is still off.

Then, using the SDK's README for its props:

- [ ] Backend: add a route to `server/src/app.ts` that mints a consent token for the signed-in user. Put it behind
  `requireLogin`, take the user from `req.user` (never from the request body), and call Redacto with a CMS API key kept
  in `server/.env`. Add a refresh route too.
- [ ] After sign-up, show the consent notice before the dashboard (`client/app/signup.tsx`). Decide what Decline does.
- [ ] Add the Privacy Center, reachable from the dashboard (`client/app/dashboard.tsx`, plus a new route under
  `client/app/`).
- [ ] Handle an expired token.
- [ ] On log out, sign the Privacy Center out too (`client/src/session.tsx`, `signOut`).

For credentials and docs, see [Root README → Integrating Redacto](../README.md#integrating-redacto).

## Troubleshooting

| What you see | Cause and fix |
| --- | --- |
| "Could not reach the backend at http://…" | The server isn't running, or the device can't reach that address. On the Android emulator use `10.0.2.2`, not `localhost`. On a phone, use your computer's LAN IP, keep both on the same Wi-Fi, and check your firewall allows port 3000. |
| "Unexpected response from /api/…" | `EXPO_PUBLIC_BACKEND_URL` points at something that isn't the demo server. |
| "Your session ended (the backend restarted?)" on the sign-up screen | The backend answered 401. It keeps sessions in memory, so a restart (including `npm run dev` reloading after a file change) signs everyone out. Sign up again. |
| "You're signed out." | The app was reloaded. Sessions live in memory. |
| `EXPO_PUBLIC_BACKEND_URL` change has no effect | Restart `npx expo start --clear`. |
| Expo Go says the project is incompatible | Your Expo Go is for a newer SDK. See "Expo Go and SDK 54" above. |
| CORS errors | Only browsers enforce CORS, and a native app sends no `Origin`, so the app never hits this. If a website on a non-localhost origin uses the same backend, start the server with `CORS_ORIGINS` set to that exact origin. |
