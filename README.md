# Rose Networks website and private editor

Public site: https://rosenetworks.net
Private editor after server deployment: https://rosenetworks.net/admin

## Server hosting

The admin editor requires a Node 24+ server. GitHub Pages can serve the static snapshot but cannot authenticate admin users or persist uploads. Deploy this repository as a separate Railway service with `npm start`, a volume mounted at `/data`, `DATA_DIR=/data`, `NODE_ENV=production`, `PORT=3000`, `APP_ORIGIN=https://rosenetworks.net`, and `ADMIN_PASSWORD` set directly in Railway. A missing or shorter-than-16-character password locks admin access; no Demo Admin Mode exists.

Keep passwords in the ignored `.env` locally and in Railway Variables for production. Never commit real environment files. `.env.example` contains names and blank values only.

The public static template and source remain in GitHub. Admin changes are stored in SQLite on the server volume and applied when pages are served. Uploaded team portraits are validated, converted to JPEG, stripped of metadata, and stored on that volume. They are public once uploaded. Server redeploys preserve volume content. Keep independent backups of the volume. Template structural changes can change field IDs, so review persisted edits when substantially changing templates.

## Local use

```
npm ci
npm start
```

Create `.env` using `.env.example` as the structure, enter the password yourself, and open http://localhost:4180/admin. Do not publish the local server to the internet. Local and production passwords are configured separately. Share the admin password privately only with Luis and Kalyn. Anyone who knows the shared password has editing access.

## Editing

Choose a page in Website text, edit its headings and paragraphs, and click Publish changes. Use Team photos to upload a portrait for each person. Photos accept JPEG, PNG or WebP under 8 MB. Text is escaped rather than treated as executable HTML. Each person retains the requested role and Founder reporting structure until an authorized admin edits the text. Sessions last 12 hours. Sign out when finished; password changes invalidate existing sessions.

Quote submissions are delivered by the verified Formspree form configured in `site.config.json`; the public form ID is intentionally public. Private inbox/account settings stay in Formspree. Updating normal site text does not change the quote endpoint.

## Static templates and checks

```
npm run build
npm run check
npm run check:admin
```

`build` generates the five page templates, QR files, contact card and GitHub Pages snapshot. `check` verifies links, headings, team hierarchy and the QR target. `check:admin` exercises temporary local data and temporary test-only passwords; it never uses or writes the owner's real password.

## Team photos and business card

Default approved photos may be added to `images/team/luis.jpg`, `nicolas.jpg`, `santi.jpg`, and `kalyn.jpg`. The admin uploader overrides these from persistent server storage. Portraits use `object-fit: cover` with face-oriented framing. Initials remain visible until a photo is present.

The business-card download is a 1600×1000 PNG. QR assets encode exactly https://rosenetworks.net. The image is not a signed Google Wallet pass.

## Domain migration

Squarespace is the registrar; authoritative DNS is Cloudflare. Add the live custom domains to the new Railway website service before changing apex/www DNS. Preserve the separate `studio` CNAME and ownership TXT records. Switch only apex/www from GitHub Pages to the website service after the server, persistent volume and password gate are verified. Keep HTTPS enforced. GitHub Pages may then be unpublished to avoid maintaining two different website versions.
