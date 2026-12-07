# Growbard

A Bangla landing page for Growbard's local business package and a private dashboard for orders, contacts, projects, and meetings.

## Run locally

Use Node.js 24 or later.

```sh
npm ci
npm run check
npm start
```

Open `/offer` on port 3000 for the landing page and visit `/dashboard` to sign in. Set `DASHBOARD_PASSWORD` in the server environment to choose a password. Otherwise, the first startup generates a password in `data/dashboard-password`, readable by the account running the server.

Orders and meetings are stored in SQLite under `data/`. The project list shows orders marked in progress or completed. Meeting times entered in the dashboard use Asia/Dhaka.

Use `DATA_DIR` for a persistent storage location, and `HOST` and `PORT` to configure the listener. For an HTTPS deployment behind a reverse proxy, set `SECURE_COOKIES=1`. Dashboard sessions expire after eight hours and are invalidated when the password changes.

## Deploy to Cloudflare Workers

Use the Workers project named `growbard` and connect the GitHub branch containing
`wrangler.jsonc`. In the same Cloudflare account, create a D1 database named
`growbard` once (reuse it if it already exists). You can create it in the
Cloudflare dashboard or with `npx wrangler d1 create growbard` from an
authenticated terminal. The Worker binds the database by name. If your existing
database has a different name, update `database_name` in `wrangler.jsonc`.

In the Cloudflare Git build settings, use:

| Setting | Value |
| --- | --- |
| Root directory | Repository root |
| Build command | `npm run build` |
| Deploy command | `npm run deploy` |
| Enable preview builds | Off until there is a separate preview database |

The deploy command applies D1 migrations and then publishes the Worker. After
the first deploy, add a Worker secret named `DASHBOARD_PASSWORD` under
**Settings → Variables and Secrets**, or run
`npx wrangler secret put DASHBOARD_PASSWORD` from an authenticated terminal.
Choose a strong password. The dashboard requires this secret, and the public
landing page and order form can run independently. Wrangler retains existing
Worker secrets on subsequent deployments.

For a local Worker test, create a gitignored `.dev.vars` with a local
`DASHBOARD_PASSWORD`, then run `npm run dev:worker`. Wrangler uses a local D1
database for that command. The original Node app still uses its own SQLite file
under `data/`. Existing order and meeting records in SQLite require a separate
migration if you want to carry them over to Cloudflare D1.
