# Redacto consent demos

Starter apps for learning the Redacto consent SDKs. Each demo is the same small sample app, the **Demo App**: an **app** and **its own backend**, with sign-up, a dashboard and log out. It stands in for a Redacto customer's product, and you play that customer's engineer. None of them uses Redacto yet. Fork the repo, pick your platform, and add the integration yourself.

| Demo | App | SDK you'll add |
| --- | --- | --- |
| [`react/`](react/) | React + Vite | [`@redacto.io/consent-sdk-react`](https://www.npmjs.com/package/@redacto.io/consent-sdk-react) |
| [`javascript/`](javascript/) | Plain HTML + JavaScript | `consent-sdk-js` from the Redacto CDN |
| [`angular/`](angular/) | Angular | `consent-sdk-js` from the Redacto CDN |
| [`react-native/`](react-native/) | Expo | [`@redacto.io/consent-sdk-react-native`](https://www.npmjs.com/package/@redacto.io/consent-sdk-react-native) |
| [`flutter/`](flutter/) | Flutter (Android + iOS) | [`redacto_consent_sdk`](https://pub.dev/packages/redacto_consent_sdk) |
| [`ios/`](ios/) | SwiftUI | [`consent-sdk-ios`](https://github.com/redactolabs/consent-sdk-ios) via Swift Package Manager |
| [`android/`](android/) | Kotlin + Jetpack Compose | [`io.redacto:consent-sdk-kotlin`](https://central.sonatype.com/artifact/io.redacto/consent-sdk-kotlin) |

Every demo has the same layout:

```
<demo>/
  README.md     how to run it, how it's built, and your task
  server/       the company's backend (Node + Express): demo login and sessions
  client/       the company's app
```

The `server/` folders are identical copies of [`shared/server`](shared/server). Each demo stands on its own, so you can copy one folder out and it still runs.

## Run a demo

You need Node.js 20 or later, plus your platform's toolchain (listed in each demo's README). For example, React:

```sh
cd react/server
npm install
npm run dev                # backend on http://localhost:3000, no setup needed

# second terminal
cd react/client
npm install
npm run dev
```

Sign up with any name and email, and you land on the dashboard. Each demo's README has its own client steps. For mobile apps, that includes how a phone or emulator reaches `localhost`.

## Integrating Redacto

This is the exercise. Every demo's README lists where each step fits in that app; this section is the shared background.

### What you'll build

```
 ┌─────────── Demo App ─────────────┐
 │                                    │
 │  app ──① sign in──▶ backend        │        ┌──────────── Redacto ────────────┐
 │                       │            │        │                                 │
 │                       └──② mint token (CMS API key) ──▶ tokens/generate         │
 │  app ◀── { token, refresh_token } ─┘            │                                 │
 │   │                                │        │                                 │
 │   └──③ SDK notice (token) ─────────────────────▶ notice, consent records       │
 │   └──④ Privacy Center (token) ─────────────────▶ user's consents, data requests│
 └────────────────────────────────────┘        └─────────────────────────────────┘
```

1. **The app signs the user in with its own login.** That already works. Redacto doesn't replace it.
2. **The backend mints a consent token** for the signed-in user. It calls Redacto with your **CMS API key**, and that key never reaches the app. The token is a short-lived JWT for that one user.
3. **The app hands the token to the SDK**, along with a notice ID. The SDK shows the notice and records the user's choice. In the Demo App, the notice belongs between sign-up and the dashboard.
4. **The Privacy Center** uses the same kind of token, so users can review or withdraw consent and raise data requests. Reach it from the dashboard.
5. **When the token expires**, the app asks the backend to refresh it.

The one rule: **the backend decides who a token is for, from its own session.** It must never mint for an email or ID the app sends, because then anyone could open anyone's privacy data. The server's `requireLogin` already gives each signed-in route the user in `req.user`.

### What you need

A Redacto workspace (use staging) with one published consent notice. In the Redacto Console, go to **Consent Management → Consent → API Settings** and collect:

- a **CMS API key** (secret: it goes in `server/.env`, never in the app)
- your **Organization ID** and **Workspace ID**
- the **notice UUID** (on the notice's page)

| Environment | API host |
| --- | --- |
| Staging | `https://api.redacto.tech` |
| Production | `https://api.redacto.io` |

### Docs

- Redacto developer docs: https://docs.redacto.io. Start with [Backend Integration](https://docs.redacto.io/docs/backend-integration). The docs site is password protected. Ask your team lead for access.
- Each SDK's README, linked in the table above.

### In your fork

Edit your demo's `server/` directly. The repo's CI checks that every `server/` copy matches `shared/server`. In your fork, either make the same change in `shared/server` and run `node scripts/sync-servers.mjs`, or drop that check.

## Working on this repo

See [CONTRIBUTING.md](CONTRIBUTING.md): how the server copies are kept in sync, and what CI checks.

## Licence

[MIT](LICENSE)
