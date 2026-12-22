# Rose Networks

Locally owned Northern Nevada hub for junk removal and custom 3D prints in Reno and Carson City. This project is the public site for `rosenetworks.net` and the `/admin` Business Command Center for quotes, jobs, scheduling, crew dispatch, invoices, and site settings.

## What is included

- Public pages: Home, Junk Removal, 3D Prints, Meet the Team, Business Card & QR
- Quote forms that save to SQLite and return a reference number
- `/admin` command center with live revenue metrics, a quotes/jobs workspace, printable invoices, CSV export, team roster, and site settings
- Generated QR code that points to `https://rosenetworks.net`

Phone and email stay blank until they are set in Admin. The public footer shows clean placeholder labels until then.

## Local setup

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The command center is at [http://localhost:3000/admin](http://localhost:3000/admin).

If `ADMIN_PASSWORD` is unset, `/admin` shows **Demo Admin Mode — set ADMIN_PASSWORD before going live** and allows one-click access. Set a real password before the site is public. When a password is set, `/admin` requires sign-in and shows **Sign Out**.

## Environment

| Variable | Purpose |
| --- | --- |
| `ADMIN_PASSWORD` | Protects `/admin`. Leave empty only for local demo mode. |
| `DATABASE_PATH` | SQLite file path. Default `./data/rosenetworks.sqlite`. |
| `UPLOAD_DIR` | Folder for STL/3MF/OBJ uploads. Default `./data/uploads`. |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL. Default `https://rosenetworks.net`. |
| `PORT` | HTTP port. Hosts usually set this automatically. |

## Production build

```bash
npm install
npm run build
npm start
```

## GitHub

```bash
git init
git add .
git commit -m "Rose Networks site and command center"
git branch -M main
git remote add origin https://github.com/<your-account>/<your-repo>.git
git push -u origin main
```

Do not commit `.env`, `.env.local`, or the SQLite database.

## Deploy on Railway or Render

1. Push this repository to GitHub.
2. Create a web service from that repository.
3. Build command: `npm install && npm run build`
4. Start command: `npm start`
5. Attach a persistent volume, for example mounted at `/data`.
6. Set:
   - `ADMIN_PASSWORD` to a strong password
   - `DATABASE_PATH=/data/rosenetworks.sqlite`
   - `UPLOAD_DIR=/data/uploads`
   - `NEXT_PUBLIC_SITE_URL=https://rosenetworks.net`
7. Point `rosenetworks.net` at the service.

SQLite and uploaded print files must live on the persistent volume. Without a volume, quotes disappear when the host restarts the container.

## Team photos

Team portraits live in `public/images/team/` and are seeded into SQLite with each person’s title, reporting line, and photo URL:

- `public/images/team/luis.jpg` — Luis Montes, Founder
- `public/images/team/nicolas.jpg` — Nicolas Montes, Lead Removal Expert
- `public/images/team/santi.jpg` — Santi Montes, Lead Little Brother
- `public/images/team/kalyn.jpg` — Kalyn Schreter, Administrative Scheduler

## Admin workflow

1. Open `/admin`.
2. Use the KPI strip for collected revenue, unpaid balance, open quotes, scheduled jobs, and win rate.
3. Search or filter quotes and sales, or click **+ New Quote / Sale** to log a phone, text, or walk-in job.
4. Select a record to edit customer details, amounts, status, payment, schedule, and crew.
5. Use **Mark Quoted**, **Schedule Job**, **Mark Paid**, or **Print / PDF Invoice**.
6. Export bookkeeping data with **Export CSV**.
7. Open **Site Settings** or **Team Roster** from the top bar without leaving `/admin`.

If the quotes table is empty on first launch, the command center adds four clearly labeled sample jobs so the revenue and schedule views are not blank. Delete those sample records before using the dashboard for real books.
