# Production deployment

## Recommended setup

- **Application:** Vercel, which detects and builds this Next.js app without a custom `vercel.json`.
- **Database:** managed PostgreSQL 15+ (Neon is a straightforward fit). Use the provider's production connection string.
- **Media uploads:** Cloudinary, optional for the rest of the site.
- **Contact alerts:** Resend, optional; contact inquiries are still stored in PostgreSQL when alerts are not configured.

## Environment variables

Set these in the hosting provider's production environment; do not commit them:

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `ADMIN_EMAIL` | Yes | Admin login and contact-notification recipient |
| `ADMIN_PASSWORD` | Yes | Strong admin password |
| `ADMIN_SESSION_SECRET` | Yes | Long, random signing key for admin sessions |
| `CLOUDINARY_CLOUD_NAME` | For uploads | Cloudinary cloud |
| `CLOUDINARY_API_KEY` | For uploads | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | For uploads | Cloudinary API secret |
| `RESEND_API_KEY` | For email alerts | Resend API key |
| `CONTACT_FROM_EMAIL` | For email alerts | Sender address verified with Resend |

Keep `ADMIN_SESSION_SECRET` and provider credentials server-side. Use a unique production password and signing key, not the example values.

## Vercel + Neon launch without GitHub

This project can be deployed directly from the local workspace with the Vercel CLI; no GitHub push is needed.

1. Create a Neon project for PostgreSQL 15 or newer. Choose a region near your expected visitors (Mumbai, if available, is a nearby option for Nepal). Review Neon plan limits and pricing before choosing a plan.
2. Link this workspace to a Vercel project with `vercel link`. The current machine is authenticated with Vercel, but this workspace is not linked to a project yet.
3. Add the required production variables from the table above in the Vercel project's **Settings → Environment Variables**. Use Neon’s pooled connection string for `DATABASE_URL`, with SSL enabled. Do not use the example admin credentials.
4. Pull the production environment into an ignored local file and preview the database migration path:

   ```powershell
   vercel env pull .env.production.local --environment production
   $env:DOTENV_CONFIG_PATH = ".env.production.local"
   npx prisma migration status --space app --ascii
   npx prisma db migrate --show
   ```

   Keep `.env.production.local` private; `.env*` files are ignored by Git. Check that the Neon database is new and empty and review the preview before applying anything. For an existing database, stop and verify its schema and migration history first.
5. After confirming the exact migration plan and target, apply it with `npx prisma db migrate`. This changes the production database; do not run it if the preview is unexpected.
6. Deploy the current local code with `vercel deploy --prod`. This uploads the working tree directly to Vercel and does not push to GitHub.
7. Add `bigyansanjyal.com.np` to the Vercel project’s domains. Follow the DNS records Vercel displays at the domain registrar, then wait for Vercel to verify the domain and issue HTTPS.

Use separate database credentials for Preview and Production if Preview deployments are enabled. Do not point test deployments at production data.

## Database migration safety

The repository has two app migrations: `20261127T1917_baseline` creates the core portfolio tables, and `20261127T1918_cms_dashboard` adds `CmsContent` and `MediaAsset`. The baseline may conflict with an existing database whose tables were created outside this migration history.

Before any production migration:

1. Take a database backup.
2. Check the live contract and migration history with the Prisma CLI (`npx prisma db verify --db "$DATABASE_URL"` and `npx prisma migration status`).
3. Preview the migration route with `npx prisma db migrate --db "$DATABASE_URL" --show`.
4. Compare the preview with the live schema and have the database owner approve the exact changes before applying anything.

Do not run the baseline against an existing database until its schema and migration history have been confirmed. This project does not apply migrations during build or container startup.

## CI and release

GitHub Actions runs lint, TypeScript, unit tests, and a production build on pushes and pull requests. Vercel should build from the same branch after CI passes. The CI build uses placeholder credentials and does not connect to a database.

For a release, confirm the production environment variables, verify the database migration state, and test the admin login, public pages, contact submission, and media uploads. No production database or hosting provider has been connected by this setup.

## Known follow-up

The contact and admin login rate limits are process-local. They are suitable for a small single-instance portfolio, but should move to a shared store if the app scales to multiple serverless instances. Portfolio sections use CMS defaults and saved CMS content; create only verified public content in the admin editor.
