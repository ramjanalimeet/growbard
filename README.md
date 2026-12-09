# Growbard

A Next.js app with a Bangla landing page for Growbard's local business package (`/offer`) and a private workspace dashboard (`/dashboard`) for leads, bookings, projects, earnings, costs and the company fund. It runs on Cloudflare Workers through [OpenNext](https://opennext.js.org/cloudflare) and stores data in the Cloudflare D1 database named `growbard`.

## Project layout

| Path | What it holds |
| --- | --- |
| `app/offer` | Public landing page and order form |
| `app/dashboard` | Workspace dashboard (React client components and styles) |
| `app/api/[...path]/route.js` | API route that forwards every `/api/*` request to `lib/server/api.mjs` |
| `lib/server` | API logic, workspace records and user permissions (D1 queries) |
| `migrations` | D1 schema migrations |
| `public/assets` | Logos and images |

## Run locally

Use Node.js 20.9 or later.

```sh
npm ci
echo "DASHBOARD_PASSWORD=choose-a-local-password" > .dev.vars
npm run db:migrate:local
npm run dev
```

Open `http://localhost:3000/offer` for the landing page and `/dashboard` to sign in as `owner` with the password from `.dev.vars`. `next dev` uses a local D1 database through Wrangler. Run `npm run preview` to test the production Worker build locally.

## Deploy to Cloudflare Workers

Use the Workers project named `growbard` and the D1 database named `growbard` (create it once with `npx wrangler d1 create growbard` if it does not exist). The Worker binds the database by name in `wrangler.jsonc`.

In the Cloudflare Git build settings, use:

| Setting | Value |
| --- | --- |
| Root directory | Repository root |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Enable preview builds | Off until there is a separate preview database |

`npm run build` runs `next build` and then bundles the Worker into `.open-next/`, which `wrangler deploy` uploads. When a change adds a new file under `migrations/`, apply it with `npx wrangler d1 migrations apply DB --remote`, or use `npm run deploy` from an authenticated terminal, which builds, migrates and deploys.

Add a Worker secret named `DASHBOARD_PASSWORD` under **Settings → Variables and Secrets** (or `npx wrangler secret put DASHBOARD_PASSWORD`). The dashboard requires it; the landing page and order form work without it. Dashboard sessions expire after eight hours, and meeting times use Asia/Dhaka.

### Cal.com bookings (optional)

To book meetings from live Cal.com availability, add a Worker secret named `CAL_API_KEY` with a Cal.com API key (Cal.com → **Settings → Developer → API keys**):

```sh
npx wrangler secret put CAL_API_KEY
```

With it, the booking dialog lists your Cal.com event types and free slots (Dhaka time), books the meeting on Cal.com (Cal.com emails the invite), and cancels or reschedules it there when you do so in the dashboard. Without it, bookings are kept in the dashboard only. For local development, put `CAL_API_KEY=…` in `.dev.vars`.
