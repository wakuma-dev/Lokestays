# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

## Nearby places

The nearby places feature uses a Cloudflare Worker as its API. For local
development, set `VITE_LOCATION_API_URL=http://127.0.0.1:8787/` in
`.env.development`, then run these commands in separate terminals:

```sh
npm run dev:location
npm run dev
```

For production, deploy the Worker with `npx wrangler deploy --config wrangler.toml`,
then set `VITE_LOCATION_API_URL` to the full HTTPS URL printed by Wrangler
(for example, `https://<worker>.<account>.workers.dev/`) in the production
build environment. The Worker allows the local Vite origin and
`https://wakuma-dev.github.io`.

## Reservation requests

Guests choose check-in and check-out dates, transfer the displayed total to the
host's listed payment account, and upload a JPG, PNG, or WebP payment screenshot
(maximum 5 MB). Hosts can review screenshots and confirm or decline requests
from their property page. Payments are manual; the app does not contact or
verify payments with the listed banks or mobile-money providers.

Deploy the Firestore and Storage rules before using this flow:

```sh
firebase deploy --only firestore:rules,storage
```

Public host profiles contain only the host's full name and join date. Existing
hosts' public profiles are created or refreshed the next time they sign in.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
