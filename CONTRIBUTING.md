# Contributing

This repo holds starter apps for practising a Redacto integration. The apps themselves must stay free of Redacto code: adding it is the exercise.

## The server lives in one place

`shared/server` is the source of the backend every demo uses. The `<demo>/server/` folders are copies, so a fork of one folder runs on its own.

```sh
# after changing shared/server
cd shared/server && npm test && cd ../..
node scripts/sync-servers.mjs           # copy it into every demo
node scripts/sync-servers.mjs --check   # what CI runs: fails if any copy drifted
```

Don't edit a demo's `server/` directly: the next sync overwrites it.

## Rules for every demo

- **No Redacto integration.** No SDK dependency, no consent-token routes, no notice or Privacy Center, and no "integrate here" markers in code. The README's "Your task" section is the only place that describes the integration.
- **The same journey everywhere**: home → sign up → dashboard → log out, against the same backend API.
- **No secrets and no real IDs** in the repo. Local settings go in a gitignored `.env`. Templates are named `env.example`.
- **The README maps each screen and concern to a file.** If you move code, update the table.
- Keep each demo the smallest clean app of its kind: a real API layer, session handling, loading and error states, and tests.

## CI

`.github/workflows/ci.yml` checks that the server copies match `shared/server`, runs the server tests, and builds and tests every client.
