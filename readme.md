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

This repository contains the society's web presence: one Next.js app that serves the **public website** (events, team, gallery, resources, contact, event certificates) and the **admin panel** at `/admin` the core team uses to publish all of that.

## What's in the app

### Public pages

| Route           | Contents                                                                                                |
| --------------- | ------------------------------------------------------------------------------------------------------- |
| `/`             | Hero, about, events, gallery, resources and contact section                                             |
| `/team`         | Lead profile plus the current team members                                                              |
| `/contact`      | Contact form (sends through EmailJS) and social links                                                   |
| `/certificates` | Attendees find themselves in an event's attendee list by email and download a generated PDF certificate |
| `/hackathon`    | Standalone page for the GDG COMSATS Hackathon 2026                                                      |

Content is read from Postgres on the server, so pages arrive already filled in. Saving in the admin panel refreshes the affected pages straight away. The gallery and resources sections stay hidden until they have content.

### Admin panel (`/admin`)

Staff sign in with Google. Only emails on the allowlist get in: an admin adds people under **Users** (see [Staff accounts](#staff-accounts)). Locally, `APP_ENV=dev` swaps Google for email and password, with the seeded accounts filled in on the login page.

- **Editors** create, edit, reorder and delete events, team members (including the lead), gallery images and resources, add certificate entries (PNG or JPEG template plus an `.xlsx` attendee list), and send email campaigns.
- **Admins** can do all of that and also manage who has access under **Users**.

### How the public site is built

- **The gate.** The homepage opens on the campus-gate logo, traced into exact shapes in `src/components/gate/gate-shape.ts`. It builds itself with CSS on first load, then a small WebGL scene (`gate-renderer.ts`, no 3D library) takes over and lets you walk through it as you scroll. The footer shows the same gate from behind.
- **Fallbacks.** Visitors with "reduce motion" turned on get a still page. Low-memory phones, data-saver mode and browsers without WebGL 2 get a lighter vector version of the walk-through.
- **Design tokens.** Colours, the type scale and motion curves live at the top of `src/app/(site)/globals.css`. Each section uses one Google colour (`tone-blue`, `tone-yellow`, and so on).
- **Fonts.** Google Sans Flex and Google Sans Code are self-hosted from `src/app/(site)/fonts`.

## Tech stack

| Layer        | Choice                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------ |
| Framework    | Next.js 15 (App Router), React 19                                                                            |
| UI           | Tailwind CSS 4; shadcn/ui components in the admin panel                                                      |
| Animation    | GSAP + ScrollTrigger, Lenis, WebGL 2                                                                         |
| Database     | Postgres (Neon in production, Docker locally) through Drizzle ORM                                            |
| Auth         | Better Auth (Google in production, email and password locally), roles `admin` and `editor`                   |
| Images       | Vercel Blob for uploads, served through Next's image optimizer                                               |
| Email        | EmailJS for the contact form; Gmail SMTP via Nodemailer (`src/lib/mail`, `src/server/smtp.ts`) for campaigns |
| Certificates | `pdf-lib` for PDF generation, `xlsx` for attendee lists                                                      |
| Hosting      | Vercel, with Vercel Web Analytics on the public pages                                                        |
| Tooling      | pnpm, TypeScript                                                                                             |

Code layout:

- `src/app/(site)` public pages, `src/app/admin` the admin panel, `src/app/api` the auth and upload endpoints
- `src/server/db/schema` tables, `src/server/queries` reads, `src/server/actions` admin writes (each checks the signed-in role)
- `src/lib/mail` recipient parsing, templating and the campaign schemas; safe to import from the browser
- `drizzle/` generated SQL migrations; `scripts/` one-off scripts (seed, import, accounts, mail)

## Local development

### Prerequisites

- **Node.js 20.19+** (or 22.12+), as required by Oxfmt
- **pnpm 10** (pinned as `pnpm@10.12.4` in `package.json`)
- **Docker**, for the local Postgres (or any Postgres you already run)

### Setup

```bash
git clone https://github.com/gdgcuiadmin/gdgoc-cui-website.git
cd gdgoc-cui-website
pnpm install

docker compose up -d --wait              # Postgres on localhost:5432
cp .env.example .env                     # then set BETTER_AUTH_SECRET

pnpm db:migrate                          # create the tables
pnpm db:seed                             # sample content and two dev accounts, local databases only
pnpm dev                                 # http://localhost:3000, admin at /admin
```

Instead of sample content you can load the real content from the old Firestore database with `pnpm db:import-firestore` (see [Importing from Firestore](#importing-from-firestore)).

Without `BLOB_READ_WRITE_TOKEN`, uploaded images are written to `.uploads` and served from `/uploads/...`. With the token set, uploads go to the Vercel Blob store like in production.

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
pnpm fmt:check
pnpm typecheck
pnpm build
```

### Formatting

Formatting is handled by [Oxfmt](https://oxc.rs/docs/guide/usage/formatter), configured in `.oxfmtrc.json`. It formats TypeScript, CSS, JSON and Markdown, sorts imports, and sorts Tailwind classes (using `globals.css` for the public site and `admin.css` for the admin panel).

```bash
pnpm fmt        # write changes
pnpm fmt:check  # verify, for before a pull request
```

VS Code and Cursor users get format-on-save after installing the recommended Oxc extension; the workspace settings are in `.vscode`.

## Environment variables

`.env.example` lists every variable with a comment. In short:

| Variable                                   | Locally                             | On Vercel                                                             |
| ------------------------------------------ | ----------------------------------- | --------------------------------------------------------------------- |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED`    | the Docker URL; unpooled not needed | set by the Neon integration                                           |
| `APP_ENV`                                  | `dev`                               | leave unset (`prod`)                                                  |
| `BETTER_AUTH_SECRET`                       | any random string                   | `openssl rand -base64 32`, set by hand, the same for all environments |
| `BETTER_AUTH_URL`                          | `http://localhost:3000`             | leave unset                                                           |
| `BLOB_READ_WRITE_TOKEN`                    | leave empty                         | set by connecting a Blob store                                        |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD`         | only to test campaigns              | set by hand to send campaigns                                         |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | only to try Google sign-in          | set by hand                                                           |
| `FIREBASE_*`                               | only for the Firestore import       | not needed                                                            |

## Staff accounts

`APP_ENV` decides how people sign in to `/admin`:

- **`prod`** (the default, and the only option on the production deployment): Google only. An admin adds someone's Google email and role under **Users**; they can sign in straight away. Removing them signs them out everywhere. The first admin is added from the terminal:

  ```bash
  pnpm allowlist:add you@gmail.com admin
  ```

  To run it against production, see step 8 of [First-time setup](#first-time-setup).

- **`dev`**: email and password. The login page fills in the accounts `pnpm db:seed` creates (`dev-admin@example.com` and `dev-editor@example.com`, password `dev-password`). `pnpm user:add someone@example.com editor "Full Name"` makes another one and prints its password.

To try Google sign-in locally, set `APP_ENV=prod` and the `GOOGLE_*` variables, and add `http://localhost:3000/api/auth/callback/google` as a redirect URI on the OAuth client.

## Importing from Firestore

`scripts/import-firestore.ts` copies everything from the old Firestore database into Postgres: events, team, gallery, resources, certificates and campaigns. Images still hosted on Cloudinary or Firebase Storage are copied into this site's storage. It needs a service account with the **Cloud Datastore Viewer** role in the `FIREBASE_*` variables.

```bash
pnpm db:import-firestore --dry-run   # checks everything, then rolls back
pnpm db:import-firestore             # imports into an empty database
pnpm db:import-firestore --reset     # empties content first; staff accounts are kept
```

Each run saves what it read to `firestore.json` (gitignored; it holds attendee emails). `--from-snapshot firestore.json` reads that file instead of Firestore. Run the import with `BLOB_READ_WRITE_TOKEN` set when the target is production, so images land in the Blob store rather than in `.uploads`.

## Email

Campaigns are sent from the club's Gmail account over SMTP (port 465) with an [App Password](https://myaccount.google.com/apppasswords); the account needs 2-Step Verification. A regular Gmail account can send to about 500 recipients per rolling 24 hours, so a campaign is capped at 450.

- `src/lib/mail` holds recipient parsing, `{{name}}`/`{{email}}` templating and the campaign schemas; `src/server/smtp.ts` is the Nodemailer sender.
- The **Email** tab in the admin panel stores each campaign and its recipients in Postgres and sends one recipient per second while the tab is open. Progress is stored per recipient, so sending can be paused, resumed or retried.
- A campaign can go to an event certificate's attendees instead of a list. Each email then carries that person's certificate as a PDF, built on the server while sending: the same file the public certificates page downloads.
- From the terminal: `pnpm mail:send recipients.csv --subject "Hi {{name}}" --body body.txt` validates the list; add `--send` to send. Credentials are the `GMAIL_*` variables in `.env`.

## Deployment (Vercel + Neon)

The app is one Vercel project, with **Root Directory** left at the repository root. `vercel.json` sets the install and build commands and the function region (`sin1`, Singapore, next to the Neon database). The build runs `pnpm db:migrate` before `next build`, so each deploy brings its database up to date.

### First-time setup

1. **Create the project.** In Vercel, **Add New → Project**, import this repository and leave **Root Directory** empty. Leave the framework, build and install settings as detected; `vercel.json` overrides them. Don't deploy yet, or let the first deploy fail; it has no database.
2. **Add the database.** In the project, **Storage → Create Database → Neon**, region **Singapore (aws-ap-southeast-1)**. Connect it to the project for Production, Preview and Development, and turn on a database branch per preview deployment. The integration sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
3. **Add image storage.** **Storage → Create → Blob**, connect it to all environments. This sets `BLOB_READ_WRITE_TOKEN`.
4. **Create the Google sign-in client.** In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), **Create credentials → OAuth client ID**, type **Web application**. Add the authorized redirect URI `https://<production domain>/api/auth/callback/google`. If the consent screen asks, set it to **External** and publish it; the app only asks for name and email.
5. **Add the remaining variables** under **Settings → Environment Variables**, for all environments: `BETTER_AUTH_SECRET` (`openssl rand -base64 32`, one value for all of them), `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, and `GMAIL_USER` and `GMAIL_APP_PASSWORD` if campaigns should send. Don't set `BETTER_AUTH_URL` or `APP_ENV`.
6. **Turn on analytics.** Open **Analytics** in the project and click **Enable**. Until then the site's analytics script returns 404; nothing else breaks.
7. **Deploy** (Deployments → Redeploy, or push to the connected branch). The build creates the tables in the production database.
8. **Load content and the first admin** from your machine. Copy the production `DATABASE_URL`, `DATABASE_URL_UNPOOLED` and `BLOB_READ_WRITE_TOKEN` into `.env.prod` (from the database's and the Blob store's page under **Storage**; `vercel env pull` only returns placeholders for these, because they're sensitive). Then, in a fresh terminal:

   ```bash
   pnpm exec tsx --env-file=.env --env-file=.env.prod scripts/import-firestore.ts --dry-run
   pnpm exec tsx --env-file=.env --env-file=.env.prod scripts/import-firestore.ts
   pnpm exec tsx --env-file=.env --env-file=.env.prod scripts/allowlist-add.ts you@gmail.com admin
   ```

   The second file wins. Don't name it `.env.production.local` or `.env.production`: Next.js loads those on its own, so `pnpm build` and `pnpm start` would then run against production.

   Variables already set in your shell override both files, so don't `source` env files into it first.

   Then sign in with that Google account at `/admin` on the production URL.

### Preview deployments

Every pushed branch and pull request gets its own preview URL. With Neon branching on, each preview gets a copy of the production database at the moment it was created, so editing content in a preview doesn't touch production. Uploaded images all go to the same Blob store. Google sign-in works on preview URLs too: Google only returns to the production URL, so production finishes the sign-in and hands the account back to the preview, which signs the person in against its own database copy. That's why `BETTER_AUTH_SECRET` has to be the same in every environment. Who can sign in is the allowlist as it was when the branch was copied.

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
