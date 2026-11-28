# Build, Break & Secure: employee portal and security testing tool

> **Intentionally vulnerable software.** Run it only on your own machine. Both apps listen on 127.0.0.1 only. All data is fictional.

| Folder | Content | Address |
|---|---|---|
| `vulnerable_app/` | Portal with V1-V5 | http://127.0.0.1:5000 |
| `fixed_app/` | Remediated portal (same port, run one at a time) | http://127.0.0.1:5000 |
| `pentest_tool/` | React dashboard and five test modules | http://127.0.0.1:5001 |
| `shared/` | Views, sessions and seed script used by both portals | |
| `evidence/` | Before/after results, reports, screenshots | |
| `harness/` | AI development controls | |

**Stack:** Node.js 20, Express 5, React 19 (server-rendered portal, Vite tool UI), Tailwind CSS 4, MongoDB 7, SQLite.
SQLite stores login credentials so that V1 is real SQL injection with a parameterized-query fix.
MongoDB stores profiles, roles, sessions and test results.

## Setup

```bash
npm ci
npm run db:up      # starts the local mongo:7 image on 127.0.0.1:27017 (never pulls)
npm run build      # Tailwind CSS and the tool UI
npm run seed       # seed or reset: rebuilds both users.db files and the MongoDB data
```

`npm run seed` drops the `websec` MongoDB database, including test result history. Restart the apps after seeding.

## Run

```bash
npm run start:tool          # terminal 1
npm run start:vulnerable    # terminal 2: test, then stop with Ctrl+C
npm run start:fixed         # terminal 2: retest
```

## Automated checks

Stop any running app first.

```bash
npm run validate      # reseeds, tests both versions, overwrites the result files in evidence/
npm run screenshots   # headless Chrome captures
TEAM_ID=yourID npm run package
```

## Dummy accounts

| ID | Username | Password | Role |
|---|---|---|---|
| 1 | abdullah | abdullah123 | user |
| 2 | saim | saim123 | user |
| 3 | admin | admin123 | admin |

## Test inputs and manual confirmation

| ID | Steps on the vulnerable portal | Fixed portal result |
|---|---|---|
| V1 | `/login`: username `' OR '1'='1' -- `, any password | "Invalid username or password" (401) |
| V2 | `/quick-login`: username `saim`, empty password | 401 |
| V3 | Sign in as abdullah, open `/admin` (403), then `/admin?role=admin` | 403 |
| V4 | Signed in as abdullah, open `/profile/2` | 403 |
| V5 | `/search?q=<img src=x onerror="document.title='XSS-DEMO'">` : the tab title changes | Text is displayed, title unchanged |

Also confirm that valid logins work, wrong passwords fail, and admin can open `/admin`.
For the Network tab requirement, open developer tools before one test and capture the request and response.

## Harness

```bash
./harness/start-session.sh --check   # pre-flight only
./harness/start-session.sh           # pre-flight, start the 60-minute clock, launch Claude Code
bash harness/status.sh               # time left, mode, open tasks
node harness/guard.test.js           # check the guard rules
```

- `CLAUDE.md`: project rules. `harness/task-board.json`: tasks and their checks.
- `.claude/settings.json`: permission rules and hooks (session status, guard, stop warning).
- `harness/guard.js` blocks edits to protected files, `curl`/`wget` to non-local addresses, some destructive commands, any command or app code containing `0.0.0.0`, and app code edits in the last 2 minutes. It matches text patterns and is not a sandbox.

## Known limitations

- The competition brief specifies Python/Flask. This solution uses Node.js, Express and React.
- The fixed version addresses these five findings only and is **not** production-secure: no CSRF tokens, rate limiting or HTTPS.
- Dummy passwords are stored in plaintext in the vulnerable `users.db` on purpose, and appear in the seed data and tool defaults.
- The tool's V5 module proves raw reflection only. Script execution must be confirmed in a browser.
- The tool reads this portal's own page markers, so it is not a general-purpose scanner.
