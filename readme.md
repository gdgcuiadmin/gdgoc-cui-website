# GDG COMSATS — Website

<div align="center">

<img width="50" height="50" alt="GDG COMSATS logo" src="https://github.com/user-attachments/assets/dcae7abc-5de9-4416-961e-90c2e2f41fbb" />

**Google Developer Groups on Campus**
COMSATS University Islamabad, Lahore Campus

[Live site](https://gdgoc-cui-lahore.vercel.app) · [Community page](https://gdg.community.dev/gdg-on-campus-comsats-university-islamabad-lahore-campus-lahore-pakistan/) · [Instagram](https://www.instagram.com/gdgoc.cuilhr/) · [LinkedIn](https://www.linkedin.com/company/gdsccuilhr) · [WhatsApp](https://chat.whatsapp.com/JFMjnJaTSZZD7gyDSSZ8ZM)

</div>

---

## About the society

GDG on Campus at COMSATS University Islamabad, Lahore Campus is a student-run developer community affiliated with Google Developer Groups. We run workshops, tech talks and hackathons, and give students a place to learn Google technologies, build projects and meet other developers on campus.

This repository contains the society's web presence: one Next.js app in `apps/web` that serves the **public website** (events, team, gallery, resources, contact, event certificates) and the **admin panel** at `/admin` the core team uses to publish all of that.

`apps/admin` is the old Vite admin panel that edited Firestore. It is no longer used and will be removed.

## What's in `apps/web`

### Public pages

| Route | Contents |
| --- | --- |
| `/` | Hero, about, events, gallery, resources and contact section |
| `/team` | Lead profile plus the current team members |
| `/contact` | Contact form (sends through EmailJS) and social links |
| `/certificates` | Attendees find themselves in an event's attendee list by email and download a generated PDF certificate |
| `/hackathon` | Standalone page for the GDG COMSATS Hackathon 2026 |

Content is read from Postgres on the server, so pages arrive already filled in. Saving in the admin panel refreshes the affected pages straight away. The gallery and resources sections stay hidden until they have content.

### Admin panel (`/admin`)

Staff sign in with an email and password. There is no sign-up page: an admin creates each account with `pnpm user:add` (see [Staff accounts](#staff-accounts)). Google sign-in can be switched on later by setting `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

- **Editors** create, edit, reorder and delete events, team members (including the lead), gallery images and resources, add certificate entries (PNG or JPEG template plus an `.xlsx` attendee list), and send email campaigns.
- **Admins** can do all of that and also manage who has access under **Users**.

### How the public site is built

- **The gate.** The homepage opens on the campus-gate logo, traced into exact shapes in `src/components/gate/gate-shape.ts`. It builds itself with CSS on first load, then a small WebGL scene (`gate-renderer.ts`, no 3D library) takes over and lets you walk through it as you scroll. The footer shows the same gate from behind.
- **Fallbacks.** Visitors with "reduce motion" turned on get a still page. Low-memory phones, data-saver mode and browsers without WebGL 2 get a lighter vector version of the walk-through.
- **Design tokens.** Colours, the type scale and motion curves live at the top of `src/app/(site)/globals.css`. Each section uses one Google colour (`tone-blue`, `tone-yellow`, and so on).
- **Fonts.** Google Sans Flex and Google Sans Code are self-hosted from `src/app/(site)/fonts`.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router), React 19 |
| UI | Tailwind CSS 4; shadcn/ui components in the admin panel |
| Animation | GSAP + ScrollTrigger, Lenis, WebGL 2 |
| Database | Postgres (Neon in production, Docker locally) through Drizzle ORM |
| Auth | Better Auth (email and password, optional Google), roles `admin` and `editor` |
| Images | Vercel Blob for uploads, served through Next's image optimizer |
| Email | EmailJS for the contact form; Gmail SMTP via Nodemailer (`packages/mail`) for campaigns |
| Certificates | `pdf-lib` for PDF generation, `xlsx` for attendee lists |
| Hosting | Vercel, with Vercel Web Analytics on the public pages |
| Tooling | pnpm workspaces, TypeScript |

Code layout inside `apps/web/src`:

- `app/(site)` public pages, `app/admin` the admin panel, `app/api` the auth and upload endpoints
- `server/db/schema` tables, `server/queries` reads, `server/actions` admin writes (each checks the signed-in role)
- `drizzle/` generated SQL migrations; `scripts/` one-off scripts (seed, import, accounts)

## Local development

### Prerequisites

- **Node.js 20** or newer
- **pnpm 10** (pinned as `pnpm@10.12.4` in `package.json`)
- **Docker**, for the local Postgres (or any Postgres you already run)

### Setup

```bash
git clone https://github.com/gdgcuiadmin/gdgoc-cui-website.git
cd gdgoc-cui-website
pnpm install

docker compose up -d --wait              # Postgres on localhost:5432
cp apps/web/.env.example apps/web/.env   # then set BETTER_AUTH_SECRET

cd apps/web
pnpm db:migrate                          # create the tables
pnpm db:seed                             # sample content and two dev accounts, local databases only
pnpm dev                                 # http://localhost:3000, admin at /admin
```

Instead of sample content you can load the real content from the old Firestore database with `pnpm db:import-firestore` (see [Importing from Firestore](#importing-from-firestore)).

Without `BLOB_READ_WRITE_TOKEN`, uploaded images are written to `apps/web/.uploads` and served from `/uploads/...`. With the token set, uploads go to the Vercel Blob store like in production.

### Database changes

Edit the tables in `src/server/db/schema`, then:

```bash
pnpm db:generate   # writes a new folder under drizzle/
pnpm db:migrate    # applies it
```

Commit the generated migration with the schema change. Vercel applies pending migrations on every deploy.

### Checks

There is no automated test suite yet. Before opening a pull request:

```bash
pnpm --filter web exec tsc --noEmit
pnpm --filter web build
```

## Environment variables

`apps/web/.env.example` lists every variable with a comment. In short:

| Variable | Locally | On Vercel |
| --- | --- | --- |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | the Docker URL; unpooled not needed | set by the Neon integration |
| `BETTER_AUTH_SECRET` | any random string | `openssl rand -base64 32`, set by hand |
| `BETTER_AUTH_URL` | `http://localhost:3000` | leave unset |
| `BLOB_READ_WRITE_TOKEN` | leave empty | set by connecting a Blob store |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | only to test campaigns | set by hand to send campaigns |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | optional | optional |
| `FIREBASE_*` | only for the Firestore import | not needed |

## Staff accounts

```bash
pnpm user:add someone@example.com editor "Full Name"
pnpm user:add someone@example.com admin
```

This creates the account, or gives an existing one a new password, and prints a generated password once. Pass it on privately. Running it again for the same email resets the password and signs that person out everywhere, which is also how to recover a lost password.

To run it against production, see step 7 of [First-time setup](#first-time-setup).

## Importing from Firestore

`scripts/import-firestore.ts` copies everything from the old Firestore database into Postgres: events, team, gallery, resources, certificates and campaigns. Images still hosted on Cloudinary or Firebase Storage are copied into this site's storage. It needs a service account with the **Cloud Datastore Viewer** role in the `FIREBASE_*` variables.

```bash
pnpm db:import-firestore --dry-run   # checks everything, then rolls back
pnpm db:import-firestore             # imports into an empty database
pnpm db:import-firestore --reset     # empties content first; staff accounts are kept
```

Each run saves what it read to `apps/web/firestore.json` (gitignored; it holds attendee emails). `--from-snapshot firestore.json` reads that file instead of Firestore. Run the import with `BLOB_READ_WRITE_TOKEN` set when the target is production, so images land in the Blob store rather than in `.uploads`.

## Email

Campaigns are sent from the club's Gmail account over SMTP (port 465) with an [App Password](https://myaccount.google.com/apppasswords); the account needs 2-Step Verification. A regular Gmail account can send to about 500 recipients per rolling 24 hours, so a campaign is capped at 450.

- `packages/mail` holds the shared core: recipient parsing, `{{name}}`/`{{email}}` templating and the Nodemailer sender.
- The **Email** tab in the admin panel stores each campaign and its recipients in Postgres and sends one recipient per second while the tab is open. Progress is stored per recipient, so sending can be paused, resumed or retried.
- A campaign can go to an event certificate's attendees instead of a list. Each email then carries that person's certificate as a PDF, built on the server while sending: the same file the public certificates page downloads.
- From the terminal: `pnpm --filter @gdgoc/mail cli -- recipients.csv --subject "Hi {{name}}" --body body.txt` validates the list; add `--send` to send. Credentials go in `packages/mail/.env`.

## Deployment (Vercel + Neon)

The app is one Vercel project with **Root Directory** `apps/web`. `apps/web/vercel.json` sets the install and build commands and the function region (`sin1`, Singapore, next to the Neon database). The build runs `pnpm db:migrate` before `next build`, so each deploy brings its database up to date.

### First-time setup

1. **Create the project.** In Vercel, **Add New → Project**, import this repository and set **Root Directory** to `apps/web`. Leave the framework, build and install settings as detected; `vercel.json` overrides them. Don't deploy yet, or let the first deploy fail; it has no database.
2. **Add the database.** In the project, **Storage → Create Database → Neon**, region **Singapore (aws-ap-southeast-1)**. Connect it to the project for Production, Preview and Development, and turn on a database branch per preview deployment. The integration sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
3. **Add image storage.** **Storage → Create → Blob**, connect it to all environments. This sets `BLOB_READ_WRITE_TOKEN`.
4. **Add the remaining variables** under **Settings → Environment Variables**, for all environments: `BETTER_AUTH_SECRET` (`openssl rand -base64 32`), and `GMAIL_USER` and `GMAIL_APP_PASSWORD` if campaigns should send. Don't set `BETTER_AUTH_URL`.
5. **Turn on analytics.** Open **Analytics** in the project and click **Enable**. Until then the site's analytics script returns 404; nothing else breaks.
6. **Deploy** (Deployments → Redeploy, or push to the connected branch). The build creates the tables in the production database.
7. **Load content and the first admin** from your machine. Copy the production `DATABASE_URL`, `DATABASE_URL_UNPOOLED` and `BLOB_READ_WRITE_TOKEN` into `apps/web/.env.prod` (from the database's and the Blob store's page under **Storage**; `vercel env pull` only returns placeholders for these, because they're sensitive). Then, in a fresh terminal:

   ```bash
   cd apps/web
   pnpm exec tsx --env-file=.env --env-file=.env.prod scripts/import-firestore.ts --dry-run
   pnpm exec tsx --env-file=.env --env-file=.env.prod scripts/import-firestore.ts
   pnpm exec tsx --env-file=.env --env-file=.env.prod scripts/user-add.ts you@example.com admin "Your Name"
   ```

   The second file wins. Don't name it `.env.production.local` or `.env.production`: Next.js loads those on its own, so `pnpm build` and `pnpm start` would then run against production.

   Variables already set in your shell override both files, so don't `source` env files into it first.

   Then sign in at `/admin` on the production URL.

### Preview deployments

Every pushed branch and pull request gets its own preview URL. With Neon branching on, each preview gets a copy of the production database at the moment it was created, so editing content in a preview doesn't touch production. Uploaded images all go to the same Blob store. Sign-in works on preview URLs with the same accounts that existed when the branch was copied.

## Contributing

Contributions from society members are welcome: content fixes, UI work and bug fixes all help.

1. Open an issue (or comment on an existing one) describing the change.
2. Branch from `main` using the existing conventions: `feature/<name>`, `fix/<name>`.
3. Make the change, run the checks above, and keep the existing patterns: TypeScript everywhere, Tailwind with the tokens in `globals.css`, reads in `src/server/queries`, writes in `src/server/actions`.
4. Open a pull request into `main` with a short description and screenshots for UI changes.

## Contact

- **Email:** [gdsc.cuilahore@gmail.com](mailto:gdsc.cuilahore@gmail.com)
- **Location:** COMSATS University Islamabad, Lahore Campus, Raiwind
- **Community / join:** [GDG community page](https://gdg.community.dev/gdg-on-campus-comsats-university-islamabad-lahore-campus-lahore-pakistan/) · [WhatsApp group](https://chat.whatsapp.com/JFMjnJaTSZZD7gyDSSZ8ZM)
- **Social:** [Instagram](https://www.instagram.com/gdgoc.cuilhr/) · [LinkedIn](https://www.linkedin.com/company/gdsccuilhr)
- **Bugs and feature requests:** open an issue on [GitHub](https://github.com/gdgcuiadmin/gdgoc-cui-website/issues)

<div align="center">

Maintained by the GDG COMSATS web team.

</div>
