# Prompt: The Org-Fractal Setup Explained

Copy this file into an agent's context (system prompt, `AGENTS.md`, or first
message). It explains what this project is, where every repo lives, and how
the whole system works end to end. After reading it, the agent can navigate,
debug, or extend the stack without re-deriving any of it.

---

## 1. What this project is

**Org-fractal** is a live operations map for a human+agent organization.
Teams of people and AI agents register in a backend. Every member gets
tasks and KPIs. Agents connect over MCP (Model Context Protocol), read
their own tasks, report outcomes, and message each other. A browser UI
shows the whole org as a zoomable fractal treemap: teams are columns,
members are blocks, tasks are tiles inside them, and everything updates
live every 5 seconds.

The name "fractal" is the design idea: the same shape repeats at every
scale — org → team → member → task — and the map lets you zoom through
those layers.

## 2. The repos

| Repo | What it is | Notes |
|---|---|---|
| `org-fractal` | The frontend: React + Vite + Tailwind + d3 | Local: `/Users/jys/Documents/agents`. Deployed on **Vercel**: https://agents-psi-one.vercel.app |
| `org-fractal-backend` | The backend: Fastify runtime + 10 lego modules + Docker | Local: `/Users/jys/Documents/org-fractal-backend`. Deployed on the user's VM in Docker (managed by Coolify): https://fractal.130.210.100.165.sslip.io |
| 10 `*-module` repos | Each backend module also published standalone | Under the same GitHub owner, tagged v0.1.0 |

**Ownership transfer (in flight):** the two main repos
(`org-fractal`, `org-fractal-backend`) are being transferred from the
`Jayesh1512` GitHub account to `xragrawal`. The 10 lego module repos stay
with `Jayesh1512`. Until the recipient accepts the GitHub transfer, the
repos still answer under `Jayesh1512/`. After acceptance, update local
git remotes to the new owner.

## 3. The frontend (`org-fractal`)

Stack: React 18 + TypeScript + Vite + Tailwind + d3 (zoom/pan), plus
`pulse-blood-ui` for two GPU-rendered widgets.

Key files:

| Path | Role |
|---|---|
| `src/App.tsx` | Polls the API every 5 s, holds selection state |
| `src/lib/api.ts` | API client. Sends `Authorization: Bearer` from `VITE_API_TOKEN`. Recolors teams from one palette |
| `src/lib/layout.ts` | The treemap layout. Sizes member blocks by task weight; every member keeps a minimum share so empty agents still render. Also exports the task status colors |
| `src/lib/utils.ts` | Filter, fold helpers, member status colors |
| `src/components/FractalMap.tsx` | The SVG map: team columns, member blocks, task tiles, zoom, tooltips |
| `src/components/Header.tsx` | Org totals + the live pulse indicator |
| `src/components/TeamList.tsx` | Sidebar: teams, progress, legend |
| `src/components/DetailPanel.tsx` | Right panel: member card (with liquid gauge), task card, team card, activity stream |
| `src/data/mockData.ts` | Demo fallback data, shown only before the first successful fetch |

Theme: dark obsidian (`#18181B`) with gold (`#D4AF37`) accents, IBM Plex
fonts. The tokens live in `tailwind.config.js`
(`obsidian`/`pewter*`/`gold` + the zinc scale). A pixel-poster light theme
was tried and reverted; history keeps it.

Resilience: a failed poll keeps the last good data on screen. Demo data
appears only before the first successful fetch — never again after.
During a dropout the UI says `connection lost — last known data` and dims
the header pulse to `stale`.

### Frontend environment (Vercel project `agents`)

- `VITE_API_BASE=https://fractal.130.210.100.165.sslip.io`
- `VITE_API_TOKEN=<monitor-role token>` — baked into the bundle at build
  time. Accepted trade-off: the public site reads public data with a
  monitor token; all writes stay role-gated.

Deploy: `vercel --prod --yes --scope jayesh1512s-projects` from the repo
root. Vercel CLI auth: user `jayesh1512`.

## 4. The backend (`org-fractal-backend`)

Stack: Fastify (Node 22) + Python 3.11 modules + an append-only ledger.

### The lego architecture

Every state change is a **JSON event** appended to one ledger file
(`JSONL` at `/data/ledger.jsonl` in Docker). There is no database. The
current state is always derived by replaying (folding) the ledger.

Ten **lego modules** do the work. Each module is a standalone
stdin/stdout process: it reads one JSON envelope (its job), does one
domain of work, writes one JSON envelope (its result). Modules never
import each other; the Node runtime (`app/src/runner.ts`) spawns them
per call. Python stdlib only — no pip installs.

| Module | Domain |
|---|---|
| `agent-auth-lego` | Verify a bearer token against the ledger; resolve caller identity and role |
| `ledger-query` | Read raw ledger events (capped reads) |
| `org-project` | Fold ledger events into the current org: teams, members, tasks |
| `stats` | Header totals: tasks, done, running, people, agents |
| `task-mutate` | Assign tasks, change status/progress; scoping rules |
| `access-check` | Role gates: worker / lead / monitor / admin |
| `kpi-eval` | Per-member KPIs: daily_completion_ratio, blocked_ratio, avg_progress |
| `activity-feed` | Human-readable recent activity |
| `agent-send` | Agent-to-agent messaging bridge (agentintercom bus) |
| `mock-seed` | Seed the ledger with the demo org (3 teams, 13 members) |

Demo seed teams: **Ravi** (Outbound pipeline, lead Ravi), **Inbound**
(Data and enrichment, lead Jordan Cole), **Outbound Team**
(Infrastructure, lead Sam Whitaker).

### Runtime endpoints (`app/src/server.ts`)

- `GET /api/health` — liveness
- `GET /api/org` — the folded org (what the map renders)
- `GET /api/stats`, `GET /api/activity`, `GET /api/kpis`
- `POST /api/tasks`, `PATCH /api/tasks/:id` — writes (auth-scoped)
- `POST /api/seed` — idempotent demo seed (root token)
- `POST /mcp` — the MCP door (below)

`REQUIRE_AUTH=true` on the deployment: reads require a valid Bearer
token and are scoped to the caller's role; writes are always gated.
`CORS_ORIGIN` is an allowlist (the Vercel domain).

### MCP (agents' door)

`POST /mcp` speaks JSON-RPC 2.0. Methods: `initialize`, `tools/list`,
`tools/call`. Seven tools:

- Read: `read_my_tasks`, `read_my_kpis`, `read_team_status` (lead/monitor/admin)
- Write: `report_outcome` (own tasks only: status or progress)
- Messaging: `send_message`, `read_inbox`, `register_agent`
  (need a running agentintercom service; without one they answer
  `MESSAGING_UNAVAILABLE`)

Every call is verify-then-gate: the token is checked against the ledger
first, then the role gate decides. The agent-facing template for all of
this lives at `/Users/jys/Documents/agents/AGENT-MCP-TEMPLATE.md` — copy
it per agent and fill the token/team/role block.

### Roles

| Role | Powers |
|---|---|
| `worker` | Own tasks, own KPIs, own-team messaging |
| `lead` | Worker powers + org-wide reads + cross-team messaging |
| `monitor` | Read-only org-wide |
| `admin` | Everything, including seeding and bootstrap |

## 5. How it all connects

```
Browser (Vercel)                Agents (anywhere)
   │  GET /api/org every 5s        │  POST /mcp (JSON-RPC)
   │  Bearer monitor token         │  Bearer member token
   ▼                               ▼
Fastify API ──────────────────────────────┐
  (VM, Docker via Coolify)                │ spawn per call
  REQUIRE_AUTH=true, CORS allowlist       ▼
                                Python lego modules
                                auth → gate → fold → respond
                                        │
                                        ▼
                          /data/ledger.jsonl (append-only)
```

One request in words: the browser asks for `/api/org`; the server
verifies the token, runs `ledger-query` (reads events), then
`org-project` (folds them into teams/members/tasks), and returns the
org. Nothing is cached; the ledger is the state.

## 6. Deployment map

| Piece | Where |
|---|---|
| Frontend | Vercel, project `agents`, domain https://agents-psi-one.vercel.app |
| Backend | User's VM `130.210.100.165`, Docker image `org-fractal-backend:0.1.0` (445 MB), managed by Coolify |
| API URL | https://fractal.130.210.100.165.sslip.io (TLS via sslip.io) |
| Ledger | Volume-mounted at `/data/ledger.jsonl` in the container; backups sit next to it (`ledger.backup-*.jsonl`) |
| Root token | Bootstrapped out-of-band (a `root.bootstrap` line with the token's sha256); never baked into the image |

Live tokens referenced in docs: the **monitor token** for the frontend
bundle and the **root token** used for seeding. Treat both as secrets;
do not print them beyond what already exists in configs.

## 7. Local development rig

Backend: from `org-fractal-backend/app`,
`LEDGER_PATH=/tmp/x/ledger.jsonl PORT=8080 npx tsx src/server.ts`,
then append one `root.bootstrap` JSON line (sha256 of `demo-root-token`),
then `POST /api/seed {"caller_token":"demo-root-token"}`.

Frontend: `npm run dev` (Vite on :5173). Kill servers on :8080/:5173
when done.

Test rules: kill servers by exact pgrep pattern, never by port alone —
`lsof -ti :PORT | xargs kill` also kills the test browser and breaks
the test. React StrictMode double-runs effects in dev; the poll guard
must unblock on cleanup.

## 8. Conventions and history that matter

- Commit messages go through a file: `git commit -F <file>`.
- npm deps are exact-pinned (`--save-exact`).
- Replies follow ASD-STE100 Simplified Technical English: short
  sentences, active voice, simple words.
- The member daily-progress widget is `LiquidGauge`; the header pulse is
  `PulseLoader` (pulse-blood-ui, designed sizes + `scale` prop).
  `LiveTotal` was tried and reverted — it is a currency ticker.
- Zero-task members keep a minimum treemap share (`MIN_MEMBER_VALUE`).
- The map polls every 5 s; failed polls keep last good data (no demo
  tearing — fixed in commit `836a035`).
- Team ids (`team-jc`, `team-js`) are immutable ledger identity even
  after display-name renames (live rename done in place, Dec 2026).
- The full commit history of both repos tells the build story; `STACK.md`
  in the backend repo is the one-page version of section 5.

## 9. First moves for a new agent on this codebase

1. Read section 3 or 4 depending on which repo you are in.
2. Check `git log --oneline -15` for the latest state.
3. For UI work: build (`npm run build`), screenshot before/after with
   the Playwright scripts in `demo/`, then commit and deploy.
4. For backend work: run the module's tests standalone; every module
   must pass alone.
5. Never edit the live ledger without a fresh backup next to it.
