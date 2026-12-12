<div align="center">

# Zoth X Connector (`zoth-x-connector`)

Local X (Twitter) multi-account API controller, `systemd` timer scheduler, and Zoth Vault configurator.

[![version](https://img.shields.io/badge/version-1.2.0-blue?style=flat-square)](package.json)
[![license](https://img.shields.io/badge/license-MIT-green?style=flat-square)](package.json)
[![node](https://img.shields.io/badge/node-%3E%3D18-black?style=flat-square)](package.json)
[![deps](https://img.shields.io/badge/dependencies-0-lightgrey?style=flat-square)](server.mjs)

</div>

| Port | Runtime deps | HTTP routes | Daily slots |
| --- | --- | --- | --- |
| `127.0.0.1:8152` | 0 (`node:http` stdlib only) | 6 (`/health` + 5 `/api/*`) | 5 (`9a 12p 3p 6p 9p`) |

> Walkthrough: [public/assets/zoth-x-connector-walkthrough.mp4](public/assets/zoth-x-connector-walkthrough.mp4) — also embedded in the local UI at `http://127.0.0.1:8152`. Studio route: `https://zoth.nullai.tech/tools/zoth-x-connector`.

## 30-Second Quickstart

```bash
git clone https://github.com/1nc0gn30/zoth-x-connector.git && cd zoth-x-connector
node server.mjs                      # workstation on http://127.0.0.1:8152 (or: zoth-x-connector)
zoth-x-connector --status            # timer state, Vault readiness, tracked handles
zoth-x-connector --json              # same telemetry as JSON
```

Copy [.env.example](.env.example) to `~/.config/zoth-vault/x.env` (`chmod 600`), fill in `X_API_KEY` / `X_API_SECRET` plus per-handle `X_TOKEN_<HANDLE>` / `X_SECRET_<HANDLE>`, then open the workstation and use **Dry-Run Slot** before **Run Slot Now**.

## What It Does

`zoth-x-connector` provides a local-only web controller and CLI for managing multi-account X (Twitter) API posting, OAuth 1.0a credentials in Zoth Vault (`~/.config/zoth-vault/x.env`, `chmod 600`), 5× daily `systemd --user` timer schedules (`x-multi-hub.timer`), instant post dispatch, dry-run previews, and live `journalctl` execution logs.

## How It Works

```mermaid
flowchart LR
    UI["Browser UI<br/>public/index.html"] --> API["server.mjs<br/>127.0.0.1:8152"]
    API --> VAULT["Zoth Vault<br/>~/.config/zoth-vault/x.env"]
    API --> TIMER["systemd --user<br/>x-multi-hub.timer/service"]
    API --> XAPI["X API v2<br/>api.twitter.com/2/tweets"]
    TIMER --> HUB["x_multi_hub.mjs<br/>--run-slot"]
    UI --> LOGS["journalctl<br/>x-multi-hub.service"]
```

- **Loopback-only server**: `server.mjs` binds `127.0.0.1:8152` (`PORT` env override) and returns only boolean connection flags and masked hints — raw keys never leave the machine or enter browser storage.
- **Persistent scheduler**: controls `~/.config/systemd/user/x-multi-hub.timer` and `x-multi-hub.service` with `Persistent=true` and `RandomizedDelaySec=60`, so slots at `9, 12, 15, 18, 21` survive terminal exits and reboots.
- **No cost, no lock-in**: zero runtime dependencies, zero outbound telemetry. Campaign state lives in `~/.config/zoth-vault/x_campaign_state.json`.

## How to Use (Step-by-Step Guide & Video)

### Step 1 — Check Timer, Vault & Daily Schedule

Verify `x-multi-hub.timer` is `ACTIVE`, inspect connected handles (`Connected` vs `Standby`), and toggle daily posting hours (`9a`, `12p`, `3p`, `6p`, `9p`).

![Step 1: Dashboard & Timer](public/assets/guide/step1-dashboard.jpg)

### Step 2 — Dry-Run or Dispatch a Campaign Slot

Click **Dry-Run Slot** to preview the next queued posts and attached media in the telemetry console without sending, or click **▶ Run Slot Now** to publish live (`POST /api/run-slot` with `{ dryRun, account, slot }`).

![Step 2: Dry-Run Preview](public/assets/guide/step2-dryrun.jpg)

### Step 3 — Instant Post Composer

Select any connected handle, compose a post (1–280 chars), preview with **Preview (Dry-Run)**, and dispatch via X API v2 (`POST /api/post-now`). The composer also splits long text into numbered threads (`public/threader.js`) and builds share links (`public/x_share.js`).

![Step 3: Instant Post Composer](public/assets/guide/step3-composer.jpg)

### Step 4 — Connect Handles in Zoth Vault & Inspect Logs

Add or rotate OAuth 1.0a tokens in `~/.config/zoth-vault/x.env` (`chmod 600`) — via the UI (`POST /api/config/account`) or by hand — and monitor live `journalctl` output from `x-multi-hub.service` (`GET /api/status`).

![Step 4: Zoth Vault & Logs](public/assets/guide/step4-vault-logs.jpg)

## CLI & API

| Command | Effect |
| --- | --- |
| `zoth-x-connector` | Start workstation (`node server.mjs`) on `http://127.0.0.1:8152` |
| `zoth-x-connector --help` | Print usage, exit 0 |
| `zoth-x-connector --status` | Print timer state, Vault readiness, tracked handles |
| `zoth-x-connector --json` | Print the same telemetry as JSON (`id`, `version`, `endpoint`, `vaultExists`, `timerState`) |
| `zoth-x-connector run [--dry-run]` | Execute next multi-hub slot (`~/Desktop/world-of-zoth/tools/x_multi_hub.mjs --run-slot`) |
| `zoth-x-connector timer start` / `timer stop` | `systemctl --user start/stop x-multi-hub.timer` |

| Method & route | Purpose |
| --- | --- |
| `GET /health` | Daemon check → `{ ok, service, port, version }` |
| `GET /api/status` | Timer state, masked accounts, campaign progress, last 30 `journalctl` lines |
| `POST /api/run-slot` | Run live or `--dry-run` slot (`{ dryRun, account, slot 1–5 }`; 404 when hub script is absent) |
| `POST /api/timer` | `{ action: "start" \| "stop" \| "restart" \| "schedule", hours: [0–23] }` — rewrites the `OnCalendar` unit on `schedule` |
| `POST /api/post-now` | Publish or dry-run 1–280 chars to a connected handle (`{ handle, text, dryRun }`) |
| `POST /api/config/account` | Save `X_API_KEY` / `X_API_SECRET` / `X_BEARER_TOKEN` / per-handle tokens to `x.env` (`chmod 600`) |

Notes: cross-origin POSTs are blocked (403, loopback `Origin` only); malformed JSON returns 400; bodies over 1 MiB are refused; every response carries `nosniff` + loopback `frame-ancestors` headers and no `X-Frame-Options`. Unknown `GET` paths fall back to `public/index.html`. Tests run read-only with an isolated `HOME`: `npm test` (`node --test tests/`).

<details>
<summary>Repository tree</summary>

```text
zoth-x-connector/
├── server.mjs                 # loopback controller (PORT 8152, 6 routes, static + SPA fallback)
├── bin/zoth-x-connector       # CLI: --help, --status, --json, run, timer start/stop
├── package.json               # v1.2.0, MIT, scripts: start/dev/test
├── .env.example               # vault template → ~/.config/zoth-vault/x.env (chmod 600)
├── netlify.toml               # publish = public, security headers, /* → /index.html 200
├── public/
│   ├── index.html             # workstation UI (JSON-LD @graph, threader, share)
│   ├── app.js                 # dashboard client (textContent rendering, escAttr URLs)
│   ├── style.css
│   ├── threader.js            # 280-char thread splitter
│   ├── x_share.js             # handle/draft query helpers (no secrets in URLs)
│   ├── robots.txt / sitemap.xml
│   └── assets/
│       ├── zoth-x-connector-walkthrough.mp4
│       └── guide/step1-dashboard.jpg … step4-vault-logs.jpg
├── tests/                     # node:test suites (x-connector, threader, x_share)
└── prompts/
```

</details>

## Support

Free and open access (MIT). If this tool saves you time, support is optional:

- **Buy Us a Coffee (Stripe)**: <https://buy.stripe.com/3cIfZg27PdKo2D64Ocfw40X>
- **Solana tip**: `GG2eQbVh8ut1BK6j1A2tz7pSySdLpD38BgyEhGcxdXoK`

---

License: [MIT](package.json). Engineered by Neal Frazier Tech ([@1nc0gn30](https://github.com/1nc0gn30)) • NullAI Platform.
