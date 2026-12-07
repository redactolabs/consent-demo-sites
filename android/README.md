# Android demo (Kotlin + Jetpack Compose)

## What this is

The Demo App is a sample app that stands in for a Redacto customer's product. This folder holds its native Android app (`client/`) and its backend (`server/`). There is no Redacto code in it yet: adding it is your job (see [Your task](#your-task-add-redacto)).

The journey:

1. **Home**: a landing screen with **Sign up**.
2. **Sign up**: name and email. The app calls `POST /api/auth/login` and keeps the session it gets back.
3. **Dashboard**: loads `GET /api/me` and shows your name, email and user ID. **Log out** calls `POST /api/auth/logout`, forgets the session and goes Home.
4. If the backend answers 401 (the session is gone), the app forgets the session and sends you back to Sign up with a message.

```
android/
  README.md
  server/                         the company's backend (a copy of shared/server; don't edit it here)
  client/                         a standalone Gradle project; open this folder in Android Studio
    settings.gradle.kts           repositories: google() and mavenCentral()
    gradle.properties             backendUrl, the app's only setting
    gradle/libs.versions.toml     every version
    app/build.gradle.kts          turns backendUrl into BuildConfig.BACKEND_URL
    app/src/main/
      AndroidManifest.xml
      res/xml/network_security_config.xml   plain HTTP only for 10.0.2.2 / localhost
      java/io/redacto/demo/
        MainActivity.kt
        AppViewModel.kt           the app's state: session, screens, errors
        data/BackendApi.kt        every call to the backend (OkHttp + kotlinx.serialization)
        ui/...                    one file per screen, plus shared components and the theme
    app/src/test/java/io/redacto/demo/
      data/BackendApiTest.kt
      AppViewModelTest.kt
```

## Prerequisites

Versions used to build and test this demo:

- **JDK 17 or later** (used: OpenJDK 21.0.8). Check `java -version` or set `JAVA_HOME`.
- **Android SDK** with platform 37 and build-tools 36.0.0 (Android Studio installs them). Point Gradle at it with `client/local.properties` (`sdk.dir=/path/to/Android/sdk`); Android Studio writes that file for you.
- An emulator or a phone on Android 7.0 (API 24) or later.
- **Node.js 20 or later** for the server (used: Node 22.13.0, npm 10.9.2).

The build uses a current toolchain: Gradle 9.6.0 (wrapper, SHA-256 pinned), Android Gradle Plugin 9.5.3 with built-in Kotlin, Kotlin 2.5.0 with the Compose compiler Gradle plugin, Compose BOM 2026.09.00, compileSdk / targetSdk 37, minSdk 24. Libraries: activity-compose 1.13.0, lifecycle 2.11.1, core-ktx 1.19.1, coroutines 1.11.0, kotlinx.serialization 1.13.0, OkHttp 4.12.0. Open `client/` in an Android Studio release that supports AGP 9.5.

## Run it

**1. The backend** (terminal 1). It needs no `.env`:

```sh
cd android/server
npm install
npm run dev             # http://localhost:3000
```

Check it: `curl http://localhost:3000/health` returns `{"ok":true}`.

**2. The app** (terminal 2), on an emulator:

```sh
cd android/client
./gradlew installDebug  # needs a running emulator; or open client/ in Android Studio and press Run
```

The default backend URL is `http://10.0.2.2:3000`, which is your computer as the emulator sees it, so nothing else needs setting. The Home screen shows the URL in use.

The app has one setting, **`backendUrl`**. It defaults to `http://10.0.2.2:3000` in `client/gradle.properties` and becomes `BuildConfig.BACKEND_URL` (`app/build.gradle.kts`). Set it per build without editing files:

```sh
./gradlew installDebug -PbackendUrl=http://localhost:3000
```

| Where the app runs | `backendUrl` | Also needed |
| --- | --- | --- |
| Android emulator | `http://10.0.2.2:3000` (default) | nothing |
| Phone over USB | `http://localhost:3000` | `adb reverse tcp:3000 tcp:3000` (repeat after reconnecting) |
| Phone on the same Wi-Fi | `http://192.168.x.y:3000` (your computer's LAN IP) | add that IP to `res/xml/network_security_config.xml`, which allows plain HTTP only for `10.0.2.2`, `localhost` and `127.0.0.1` |
| A deployed backend | `https://your-backend.example.com` | nothing: HTTPS is always allowed |

**3. Try it:** tap **Sign up**, enter a name and `you@example.com`, and tap **Sign up** again. The Dashboard shows your account. **Log out** returns Home.

**Checks**, from `android/client` (the same command CI runs):

```sh
./gradlew assembleDebug testDebugUnitTest lintDebug   # build, unit tests (no emulator needed), lint (warnings fail)
```

## How the app is built

| Concern | File | Function / component |
| --- | --- | --- |
| Backend calls | `data/BackendApi.kt` | `BackendApi.login()`, `me()`, `logout()`. Each failure becomes a `BackendException` (`status` 0 when the server can't be reached; `isSessionGone` for 401). |
| Session | `AppViewModel.kt` | `sessionToken`, kept in memory only: closing the app signs you out. Sent as `Authorization: Bearer <session>`. |
| App state and screen choice | `AppViewModel.kt`, `ui/DemoApp.kt` | `UiState` (`screen`, `loading`, `user`, `error`); `DemoApp()` picks the screen. |
| Home | `ui/HomeScreen.kt` | `HomeScreen()` |
| Sign up | `ui/SignUpScreen.kt`, `AppViewModel.kt` | `SignUpScreen()`; `signUp()` logs in, keeps the session and opens the Dashboard. |
| Dashboard | `ui/DashboardScreen.kt`, `AppViewModel.kt` | `DashboardScreen()`; `loadProfile()` reads `GET /api/me` (also the **Try again** button). |
| Log out | `AppViewModel.kt` | `logOut()` forgets the session, goes Home, then calls `POST /api/auth/logout`. |
| Lost session (401) | `AppViewModel.kt` | `loadProfile()` forgets the session and returns to Sign up with the server's message. |
| Errors and loading | `AppViewModel.kt`, `ui/Components.kt` | `toUiError()` adds a hint; `ErrorCard()` and `Progress()` show them. |
| Backend URL | `gradle.properties`, `app/build.gradle.kts` | `backendUrl` → `BuildConfig.BACKEND_URL` |
| Cleartext to your machine | `res/xml/network_security_config.xml` | HTTP allowed only for `10.0.2.2`, `localhost`, `127.0.0.1` |
| Tests | `src/test/.../data/BackendApiTest.kt`, `src/test/.../AppViewModelTest.kt` | The backend client against `MockWebServer` (requests sent, 401, bad bodies, unreachable server); the journey (sign up, failed sign-up, 401, retry, log out). |

## Your task: add Redacto

Use the Redacto Android SDK, [`io.redacto:consent-sdk-kotlin`](https://central.sonatype.com/artifact/io.redacto/consent-sdk-kotlin) on Maven Central. Add it to `client/gradle/libs.versions.toml` and `client/app/build.gradle.kts`:

```kotlin
implementation("io.redacto:consent-sdk-kotlin:<version>")
```

Goals:

- [ ] Backend: add a route to `server/src/app.ts` that mints a consent token for the signed-in user (behind `requireLogin`, user taken from `req.user`, never from the request body), calling Redacto with a CMS API key kept in `server/.env`. Add a refresh route too.
- [ ] After sign-up, show the consent notice before the dashboard (`AppViewModel.signUp()`, `ui/SignUpScreen.kt`). Decide what Decline does.
- [ ] Add the Privacy Center, reachable from the dashboard (`ui/DashboardScreen.kt`, a new screen in `ui/DemoApp.kt`).
- [ ] Handle an expired token.
- [ ] On log out, sign the Privacy Center out too (`AppViewModel.logOut()`).

Credentials and docs: [Root README → Integrating Redacto](../README.md#integrating-redacto).

## Troubleshooting

| What you see | Why | Fix |
| --- | --- | --- |
| "Could not reach the demo server at http://10.0.2.2:3000 (…)" | The server isn't running, or the app can't reach that address. | Start the server. On a phone, `10.0.2.2` means nothing: use `adb reverse` and `localhost`, or your LAN IP (see Run it). |
| "CLEARTEXT communication to … not permitted" in Logcat, shown as the same "Could not reach" error | Plain HTTP to a host not listed in `network_security_config.xml`. | Add the host there, or serve the backend over HTTPS. |
| "Not signed in. Log in again." | The server has no such session. Sessions live in its memory, so restarting the server (including `npm run dev` reloading on a file change) signs everyone out. | Sign up again. |
| "A valid email is required." | The server rejected the email. | Enter an address such as `you@example.com`. |
| The app on a phone can't reach `localhost` | `adb reverse` was lost when the phone reconnected. | Run `adb reverse tcp:3000 tcp:3000` again. |
| Gradle won't start, or says it needs Java 17 | AGP 9.5 and Gradle 9.6 need JDK 17 or later. | Set `JAVA_HOME` to JDK 17 or later. |
| "SDK location not found" | Gradle can't find the Android SDK. | Create `client/local.properties` with `sdk.dir=…`, or set `ANDROID_HOME`. |

CORS doesn't apply here: native apps send no `Origin` header, and the server accepts requests without one.

The app logs failed calls under the `DemoApp` tag (`adb logcat -s DemoApp`), and the server prints one JSON line per event.
