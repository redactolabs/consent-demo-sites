# iOS (SwiftUI) demo

## What this is

The Demo App is a sample app that stands in for a Redacto customer's product. This folder holds its iOS app (`client/`, SwiftUI) and its backend (`server/`, Node + Express). There is no Redacto code in it yet. Adding it is your job: see [Your task: add Redacto](#your-task-add-redacto).

The journey:

1. **Home**: the landing page, with Sign up.
2. **Sign up**: name and email → `POST /api/auth/login` (demo login, no password). The app keeps the session token.
3. **Dashboard**: your name, email and user id, and **Log out**. When it opens (and on pull to refresh) it checks the session with `GET /api/me`.
4. **Log out**: the app forgets the session, calls `POST /api/auth/logout` and goes back to Home.
5. **Errors**: a 401 from the backend clears the session and sends you to Sign up with "Signed out". If the backend doesn't answer, the screen says "Could not reach the backend at <url>".

## Prerequisites

Versions used to build and test this demo:

| Tool | Version | Notes |
| --- | --- | --- |
| macOS | 15 or later | |
| Xcode | 16.4 (Swift 6.1.2) | Xcode 16.0 or later works: the app builds in Swift 6 language mode. |
| iOS Simulator runtime | iOS 18.x | Xcode > Settings > Components. Without it Xcode finds no destination (see Troubleshooting). |
| Node.js | 22.13.0 (npm 10.9.2) | The server needs Node 20 or later. |
| XcodeGen | 2.46.0 | Optional. Only to regenerate the Xcode project after editing `project.yml`. |

The app targets iOS 16.0.

## Run it

### 1. The backend

```sh
cd ios/server
npm install
npm run dev              # http://localhost:3000
```

No `.env` is needed. To change the port or the allowed browser origins, copy `env.example` to `.env`. Check it: `curl http://localhost:3000/health` returns `{"ok":true}`. `server/README.md` explains the routes.

### 2. The app

1. Open `ios/client/RedactoDemo.xcodeproj` in Xcode.
2. Pick the **RedactoDemo** scheme and an iPhone simulator.
3. Run (Cmd-R).
4. Tap **Sign up**, enter a name and `you@example.com` (any email works; the server trusts it in this demo), tap **Continue**.
5. The dashboard opens. Tap **Log out** to start again.

From the command line:

```sh
cd ios/client
xcodebuild -project RedactoDemo.xcodeproj -scheme RedactoDemo \
  -destination 'platform=iOS Simulator,name=iPhone 16' build
xcodebuild -project RedactoDemo.xcodeproj -scheme RedactoDemo \
  -destination 'platform=iOS Simulator,name=iPhone 16' test     # APIClientTests
```

### Where the app finds the backend

The app has one setting: the backend URL. `AppConfig.backendURL` uses the first of:

1. The `BACKEND_URL` environment variable. In Xcode: Product > Scheme > Edit Scheme > Run > Arguments > Environment Variables. It only applies when Xcode launches the app.
2. `BackendURL` in Info.plist, which comes from the `BACKEND_URL` build setting in `project.yml` (default `http://localhost:3000`). Change it there and run `xcodegen generate`, or change the user-defined `BACKEND_URL` build setting in Xcode. Use this one for a phone, because the app also starts from the home screen.
3. `http://localhost:3000`.

| Running on | Backend URL |
| --- | --- |
| iOS Simulator | `http://localhost:3000` (the Simulator shares the Mac's network) |
| iPhone on the same Wi-Fi | `http://<your-mac>.local:3000`. The name is in System Settings > General > Sharing > Local hostname. The server listens on all interfaces. The first request shows iOS's Local Network prompt; allow it. |
| A deployed backend | `https://your-backend.example.com` |

Plain `http` is allowed only to local hosts (`NSAllowsLocalNetworking` in Info.plist). Anything else must be `https`.

To run on a phone, choose your team in the RedactoDemo target's Signing & Capabilities. You may also need a bundle identifier of your own.

### Regenerating the Xcode project

`client/project.yml` is the source of truth. The generated `RedactoDemo.xcodeproj` (and `RedactoDemo/Info.plist`) are committed so you can open the demo without XcodeGen. After you change `project.yml`, or add or remove a source file:

```sh
brew install xcodegen    # once
cd ios/client
xcodegen generate
```

CI runs XcodeGen 2.46.0 and fails if the committed project differs. Other XcodeGen versions write a few attributes differently (`brew install xcodegen` gives the latest). That's harmless for building, but to commit a regenerated project, use 2.46.0 from its [release page](https://github.com/yonaskolb/XcodeGen/releases/tag/2.46.0).

## How the app is built

| Concern | File | Function / type |
| --- | --- | --- |
| App entry | `client/RedactoDemo/RedactoDemoApp.swift` | `RedactoDemoApp` creates one `AppModel` and shows `RootView` |
| Backend URL | `client/RedactoDemo/AppConfig.swift` | `AppConfig.backendURL` |
| API layer | `client/RedactoDemo/API/APIClient.swift` | `APIClient.login(email:name:)`, `me(sessionToken:)`, `logout(sessionToken:)`; `send(_:_:sessionToken:body:)` adds `Authorization: Bearer <session>` |
| Backend JSON | `client/RedactoDemo/API/Models.swift` | `DemoUser`, `LoginResponse`, `MeResponse`, `ErrorBody` |
| Session | `client/RedactoDemo/AppModel.swift` | `signUp(name:email:)`, `reloadUser()`, `logOut()`; the session token is kept in memory |
| Screen switching | `client/RedactoDemo/Views/RootView.swift` | `RootView`: Home and Sign up while signed out, Dashboard while signed in; a 401 goes to Sign up |
| Home | `client/RedactoDemo/Views/HomeView.swift` | `HomeView` |
| Sign up | `client/RedactoDemo/Views/SignUpView.swift` | `SignUpView.submit()` |
| Dashboard | `client/RedactoDemo/Views/DashboardView.swift` | `DashboardView` |
| Error display | `client/RedactoDemo/API/APIClient.swift`, `client/RedactoDemo/Problem.swift`, `client/RedactoDemo/Views/Theme.swift` | `APIError.from(status:body:)` maps a response, `Problem.init(_:)` words it, `ProblemCard` shows it |
| Colours and buttons | `client/RedactoDemo/Views/Theme.swift` | `Color.brand` and friends, `PrimaryButtonStyle` |
| Project | `client/project.yml` | XcodeGen spec: the `BACKEND_URL` build setting, Info.plist keys, the test target |
| Tests | `client/RedactoDemoTests/APIClientTests.swift` | Error parsing, the requests the client sends (against a stubbed `URLSession`), the session rules in `AppModel`, the backend URL order |

## Your task: add Redacto

Add the Redacto Consent SDK for iOS with Swift Package Manager: `https://github.com/redactolabs/consent-sdk-ios` ([repository](https://github.com/redactolabs/consent-sdk-ios)). Add it under `packages:` in `client/project.yml`, then run `xcodegen generate`.

Goals:

- [ ] Backend: add a route to `server/src/app.ts` that mints a consent token for the signed-in user. Put it behind `requireLogin` and take the user from `req.user`, never from the request body. Call Redacto with a CMS API key kept in `server/.env`. Add a refresh route too.
- [ ] After sign-up, show the consent notice before the dashboard (`client/RedactoDemo/AppModel.swift` `signUp(name:email:)`, `client/RedactoDemo/Views/RootView.swift`). Decide what Decline does.
- [ ] Add the Privacy Center, reachable from the dashboard (`client/RedactoDemo/Views/DashboardView.swift`).
- [ ] Handle an expired token.
- [ ] On log out, sign the Privacy Center out too (`client/RedactoDemo/AppModel.swift` `logOut()`).

See [Root README → Integrating Redacto](../README.md#integrating-redacto) for credentials and docs.

## Troubleshooting

| What you see | Cause and fix |
| --- | --- |
| "Can't reach the backend" | Nothing answered at the URL shown. Start the server (`npm run dev` in `server/`). Check the backend URL (see [Where the app finds the backend](#where-the-app-finds-the-backend)). |
| "Can't reach the backend" on a phone | `localhost` on a phone is the phone. Use the Mac's `.local` name, check both are on the same Wi-Fi, and check Settings > Privacy & Security > Local Network > Demo App. |
| "Signed out" | The backend no longer knows the session. Sessions live in memory, so restarting the server ends them. Sign up again. |
| A plain `http` URL to another host fails | App Transport Security allows plain `http` only to local hosts. Use `https`, or a `.local` name. |
| Xcode: "iOS 18.x is not installed", or `xcodebuild` says "Found no destinations for the scheme" | Xcode has the iOS SDK but no iOS platform or simulator runtime. Install it in Xcode > Settings > Components, or run `xcodebuild -downloadPlatform iOS`. |
| `IDELogStore: Failed to open log store` in `xcodebuild` output | Harmless log noise on a fresh DerivedData folder. |
