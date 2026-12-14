# ThreadWorks

A full-stack tailoring marketplace for Pakistan — customers find approved local tailors, keep versioned measurement profiles, and share them securely; tailors run their shop, take requests and track orders; admins approve listings.

**Live demo data included** — 9 approved tailor shops across 9 cities, orders, reviews, measurement profiles and notifications are seeded out of the box.

---

## Features

**Customers**
- Discover tailors on a live map (Leaflet + OpenStreetMap, no API key needed) with pins for every approved, geolocated shop
- "Near me" sorting — one tap uses your browser location to rank tailors by real distance
- Versioned measurement profiles (inches or centimetres) per garment — history is kept, never overwritten
- Secure, expiring, revocable measurement share links + QR codes; every access is logged
- Booking requests, order tracking with full status history, notifications

**Tailors**
- Public shop profile with services, prices, cover image and portfolio
- Customer book with in-person measurement cards (printable)
- Import customer-shared measurements with a logged, revocable consent trail
- Orders with status timeline, printable receipts

**Admin**
- Approve / suspend tailor listings, reports dashboard, platform stats

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router) + React 19 + TypeScript |
| Styling | Tailwind CSS 4 with a custom design system (ink / paper / gold) |
| Database | SQLite via Prisma ORM (`prisma/schema.prisma`) |
| Auth | Opaque session tokens in httpOnly cookies, bcrypt password hashing |
| Maps | Leaflet + react-leaflet, OpenStreetMap tiles (keyless) |
| Validation | Zod on every API route |

## Quick start (local)

Prerequisites: **Node.js 18.18+** (20 LTS recommended) and npm.

```bash
npm install
cp .env.example .env
npm run db:seed    # creates the SQLite schema + full demo marketplace
npm run dev
```

Open <http://localhost:3000>. `db:seed` is idempotent — run it any time to reset to the demo state.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Customer | ayesha.khan@example.com | `Customer#2026` |
| Tailor (approved) | zaman@threadworks.pk | `Tailor#2026` |
| Tailor (pending) | saddar@threadworks.pk | `Tailor#2026` |
| Admin | admin@threadworks.pk | `Admin#2026` |

More demo logins are printed by the seed script (`npm run db:seed`).

### Reset the database

```bash
npm run db:push    # sync prisma/schema.prisma to the SQLite file (schema only)
npm run db:seed    # schema + wipe + insert the full demo marketplace
```

## npm scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server on port 3000 |
| `npm run build` | Prisma generate + production build |
| `npm run start` | Production server on port 3000 |
| `npm run db:push` | Sync `prisma/schema.prisma` to the SQLite file |
| `npm run db:seed` | Reset and reseed the demo data |

## Deploy from GitHub

### 1. Push this project to GitHub

```bash
git init
git add .
git commit -m "ThreadWorks — tailoring marketplace"
git branch -M main
git remote add origin https://github.com/<your-username>/threadworks.git
git push -u origin main
```

`.gitignore` already excludes `node_modules`, `.next`, `.env` and the SQLite file — only source code is committed.

### 2. Choose a host with a persistent disk

The app stores data in a **SQLite file** and uploaded images on disk, so pick a host where the filesystem persists between restarts:

- **Railway / Render / Fly.io / Hetzner / any VPS** — all work as-is.
- **Vercel / Netlify serverless functions** — *not* suitable as-is: the filesystem is ephemeral, so the SQLite file and uploads reset on every deploy. Moving to those platforms would mean switching the Prisma datasource to a hosted database (Postgres/Turso) and object storage for uploads.

### 3. Configure environment variables on the host

| Variable | Required | Value |
| --- | --- | --- |
| `DATABASE_URL` | yes | **Absolute** path on a persistent volume, e.g. `file:/data/threadworks.db` |
| `UPLOAD_DIR` | recommended | Persistent directory for uploads, e.g. `/data/uploads` |
| `PORT` | optional | Defaults to 3000 |

Build command: `npm install && npm run build` — Start command: `npm run start`.

On first boot, create the schema on the persistent volume (run once from the repo):

```bash
DATABASE_URL="file:/data/threadworks.db" npm run db:push
DATABASE_URL="file:/data/threadworks.db" npm run db:seed   # optional demo data
```

> Tip: relative `file:./dev.db` paths always resolve to `<project root>/prisma/dev.db` at runtime, so local development needs no configuration. Absolute paths pass through untouched — use them in production.

## Project structure

```
src/
  app/
    (site)/          # public marketing site: home, discover (map), tailor profiles
    (customer)/      # customer dashboard: measurements, orders, requests
    workspace/       # tailor workspace: store, customers, orders, measurements
    admin/           # admin approval console + reports
    auth/            # sign in / register
    api/             # REST API routes (auth, tailors, uploads, workspace, admin)
  components/
    site/            # public-site chrome, map teaser, booking dialog
    shared/          # cards, buttons, logout, map with pins
    app/             # workspace top bar + navigation
    ui/              # design-system primitives (buttons, inputs, dialogs)
  lib/               # prisma client, auth/session, queries, validation, api helpers
prisma/
  schema.prisma      # data model (users, tailor profiles, measurements, orders…)
  dev.db             # seeded SQLite database (gitignored)
  seed.js            # demo marketplace seeder
public/
  img/               # brand logo, hero art, seeded shop covers & portfolio
  uploads/           # runtime-uploaded images (gitignored, created on demand)
```

## Notes

- The map and nearby-tailor sorting run entirely on OpenStreetMap tiles — no API key or paid service.
- Uploaded images are served through `/uploads/[name]` with filename whitelisting.
- All dates/times are handled in UTC and rendered in-app; prices are in PKR.
- **Brand assets**: `public/img/brand/logo.svg` and `favicon.svg` are text-safe SVG wrappers around the original PNG artwork (embedded as a data URI), so the repo stays binary-free and the icon renders pixel-identically. `apple-touch-icon.png` is not committed — iOS home-screen icons must be real PNG files; add one at `public/img/brand/apple-touch-icon.png` and restore the `icons.apple` entry in `src/app/layout.tsx` if you need it.
