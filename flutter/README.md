# Flutter demo

## What this is

The Demo App is a sample app that stands in for a Redacto customer's product. This folder holds its Flutter app for Android and iOS (`client/`) and its backend
(`server/`). There is no Redacto code in either yet. Adding it is your job.

The journey:

1. **Home**: the landing page, with **Sign up**.
2. **Sign up**: name and email. The app calls `POST /api/auth/login` and keeps the session it gets back.
3. **Dashboard**: the app calls `GET /api/me` and shows your name, email and user ID.
4. **Log out** (the icon in the top bar): calls `POST /api/auth/logout`, clears the session and goes back to Home.

If the backend answers 401 (it forgot the session, for example after a restart), the app sends you to sign-up with
"Your session ended". If the backend can't be reached, the screen says "Backend not reachable" and names the URL.

```
flutter/
  README.md
  server/                the company's backend (a copy of shared/server; don't edit it here)
  client/                the Flutter app (package redacto_flutter_demo)
    pubspec.yaml         depends on http only
    lib/                 screens, API client, session, theme
    test/                unit and widget tests
    android/app/src/main/res/xml/network_security_config.xml   cleartext to local hosts only
    ios/Runner/Info.plist                                      NSAllowsLocalNetworking
```

## Prerequisites

| Tool | Version used |
| --- | --- |
| Flutter | 3.47.7 (Dart 3.13.5). Any Flutter 3.x with Dart 3.13 or later should work. |
| Android | Android Studio with an emulator image, JDK 17 or later (used: OpenJDK 21). Gradle comes with the wrapper. |
| iOS | Xcode 16.4 with an iOS simulator, on a Mac |
| Node.js (server) | 22.13.0 (20 or later works), npm 10.9.2 |

## Run it

**1. The server** (one terminal). It needs no `.env`.

```sh
cd flutter/server
npm install
npm run dev                  # http://localhost:3000
```

Check it: `curl http://localhost:3000/health` returns `{"ok":true}`.

**2. The app** (another terminal), with an emulator or simulator running:

```sh
cd flutter/client
flutter pub get
flutter run                  # picks the running emulator / simulator
```

**Reaching the backend.** The backend URL is read at build time, in `lib/config.dart`:

```sh
flutter run --dart-define=BACKEND_URL=http://192.168.1.20:3000
```

Without it the app uses:

| Where the app runs | Default backend URL | Why |
| --- | --- | --- |
| Android emulator | `http://10.0.2.2:3000` | The emulator's alias for the host machine |
| iOS simulator | `http://localhost:3000` | The simulator shares the Mac's network |

On a physical phone:

- **Android over USB**: `adb reverse tcp:3000 tcp:3000`, then `flutter run --dart-define=BACKEND_URL=http://localhost:3000`.
- **Android over Wi-Fi**: pass your machine's LAN IP as `BACKEND_URL`, and add that IP to
  `android/app/src/main/res/xml/network_security_config.xml`, which allows plain http only to the hosts it lists.
- **iPhone**: pass your Mac's `.local` name, for example `BACKEND_URL=http://your-mac.local:3000`.
  `NSAllowsLocalNetworking` in `Info.plist` allows plain http to local names.

Checks (the same ones CI runs), from `flutter/client`:

```sh
flutter pub get
flutter analyze
flutter test
flutter build apk --debug
```

## How the app is built

| Screen or concern | File | Class or function |
| --- | --- | --- |
| Backend URL | `lib/config.dart` | `AppConfig.backendUrl`, `AppConfig.backendUrlFor` |
| App start | `lib/main.dart` | `main`, `DemoApp` |
| API layer: every backend call, and the error type | `lib/api/backend_api.dart` | `BackendApi.login`, `fetchMe`, `logout`, `_send`; `BackendException` |
| Response shapes | `lib/api/models.dart` | `DemoUser`, `LoginResult` |
| Session (in memory) | `lib/session.dart` | `DemoSession` |
| Home | `lib/screens/home_screen.dart` | `HomeScreen` |
| Sign up | `lib/screens/signup_screen.dart` | `SignUpScreen`, `_SignUpScreenState._submit` |
| Back to sign-up after a 401 | `lib/screens/signup_screen.dart` | `signInAgain` |
| Dashboard and Log out | `lib/screens/dashboard_screen.dart` | `DashboardScreen`, `_loadMe`, `_logOut` |
| Error display | `lib/widgets/error_panel.dart` | `ErrorPanel`, `ErrorPanel.describe` |
| Look | `lib/theme.dart` | `AppColors`, `appTheme` |
| Tests: API client | `test/backend_api_test.dart` | requests, error shapes, backend URL defaults |
| Tests: sign-up | `test/signup_screen_test.dart` | form validation, success, backend errors |
| Tests: dashboard | `test/dashboard_screen_test.dart` | 401 back to sign-up, retry, log out |

The session is held in memory, so closing the app signs you out. A real app keeps its session token in secure storage
(Keychain / Keystore).

## Your task: add Redacto

Add the SDK for this platform, [`redacto_consent_sdk`](https://pub.dev/packages/redacto_consent_sdk) on pub.dev:

```sh
cd flutter/client
flutter pub add redacto_consent_sdk
```

**Android build fails after adding it?** `redacto_consent_sdk` 2.4.0 allows only `file_picker` 8.x, which builds
against Android API 34, and on Flutter 3.47 the Android build then stops with "`:file_picker` is currently compiled
against android-34". Until the SDK allows a newer `file_picker`, add this to `client/pubspec.yaml` and run
`flutter pub get`:

```yaml
dependency_overrides:
  file_picker: ^10.3.10
```

The SDK only calls `FilePicker.platform.pickFiles`, which works the same in 10.x.

Then, using the SDK's README for its API:

- [ ] Backend: add a route to `server/src/app.ts` that mints a consent token for the signed-in user. Put it behind
  `requireLogin`, take the user from `req.user` (never from the request body), and call Redacto with a CMS API key kept
  in `server/.env`. Add a refresh route too.
- [ ] After sign-up, show the consent notice before the dashboard (`lib/screens/signup_screen.dart`, `_submit`). Decide
  what Decline does.
- [ ] Add the Privacy Center, reachable from the dashboard (`lib/screens/dashboard_screen.dart`).
- [ ] Handle an expired token.
- [ ] On log out, sign the Privacy Center out too (`lib/screens/dashboard_screen.dart`, `_logOut`).

For credentials and docs, see [Root README → Integrating Redacto](../README.md#integrating-redacto).

## Troubleshooting

| What you see | Cause | Fix |
| --- | --- | --- |
| "Backend not reachable", naming a URL | The server isn't running, or the device can't reach that address | Start the server. On a phone, see "Reaching the backend" above. On Android, check the host is in `network_security_config.xml`. |
| "Signed out" / "Your session ended" | The backend answered 401. It keeps sessions in memory, and `npm run dev` restarts it on every file change | Sign up again |
| "The backend answered 404" | `BACKEND_URL` points at something that isn't the demo server | Fix `BACKEND_URL` |
| `Cleartext HTTP traffic to … not permitted` (Android logcat) | The backend host isn't in `network_security_config.xml` | Add it, or use `adb reverse` with `localhost` |
| `App Transport Security has blocked a cleartext HTTP …` (Xcode console) | A plain-http host that iOS doesn't treat as local | Use `localhost` (simulator) or the Mac's `.local` name |
| CORS errors | Only browsers enforce CORS. A native app sends no `Origin`, so it never hits this | If a website on a non-localhost origin uses the same backend, start the server with `CORS_ORIGINS` set to that exact origin |
