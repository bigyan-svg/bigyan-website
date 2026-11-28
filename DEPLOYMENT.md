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
| `ADMIN_PASSWORD` | Yes | Initial admin password until a database password hash is saved |
| `ADMIN_SESSION_SECRET` | Yes | Long, random signing key for admin sessions |
| `CLOUDINARY_CLOUD_NAME` | For uploads | Cloudinary cloud |
| `CLOUDINARY_API_KEY` | For uploads | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | For uploads | Cloudinary API secret |
| `RESEND_API_KEY` | For email alerts | Resend API key |
| `CONTACT_FROM_EMAIL` | For email alerts | Sender address verified with Resend |

Keep `ADMIN_SESSION_SECRET` and provider credentials server-side. Use a unique production password and signing key, not the example values.

## Current deployment status

- Vercel project `bigyan-website` has a Production deployment; its homepage returned HTTP 200 on the last check.
- Neon project `bigyan-website-prod` is provisioned in Singapore. The app migrations have been applied and the resulting schema was verified.
- The required Production environment variables have not yet been added to Vercel. Database-backed pages and admin functions are not confirmed ready until they are configured and tested.
- `bigyansanjyal.com.np` remains attached to the older Vercel project `bigyan-sanjyal`. It has not been moved to `bigyan-website`.

See [PROJECT_PROGRESS.md](./PROJECT_PROGRESS.md) for the broader project snapshot and ordered remaining work.

## Vercel + Neon deployment

This project can be deployed directly from the local workspace with the Vercel CLI; no GitHub push is needed.

1. Use the existing Neon project `bigyan-website-prod`; do not point this app at the older database. Review Neon plan limits before choosing or changing a plan.
2. This workspace is linked to the Vercel project `bigyan-website`. If the link is missing on another machine, use `vercel link` and select that project.
3. Add `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_SESSION_SECRET` to the Vercel project's **Settings → Environment Variables** for Production. Use the pooled Neon URL for runtime `DATABASE_URL`, with SSL enabled. The current values are in the ignored local file `.env.neon-website-prod.local`; do not put them in Git or chat.
4. Redeploy after setting the variables. The homepage-only HTTP check does not verify database-backed functionality.
5. The production database migrations have already been applied and verified. Do not reapply the baseline. For future schema changes, back up the database, review the migration preview, and use the direct (unpooled) Neon URL for migration commands:

   ```powershell
   $directUrl = node -e "require('dotenv').config({ path: '.env.neon-website-prod.local' }); process.stdout.write(process.env.DIRECT_DATABASE_URL || '')"
   if ([string]::IsNullOrWhiteSpace($directUrl)) { throw "DIRECT_DATABASE_URL is missing from the local deployment file." }
   $env:DATABASE_URL = $directUrl
   npx prisma migration status --space app --ascii
   npx prisma db migrate --show
   Remove-Variable directUrl
   Remove-Item Env:DATABASE_URL
   ```

   The Prisma config reads `DATABASE_URL`; the commands above set it to the direct URL for migrations. Use the pooled URL for app runtime. Keep both URLs private. `.env*` files are ignored by Git.
6. Test the public pages, admin login, CMS saves, contact submission persistence, and CV download on the Production deployment.
7. After those checks pass, remove `bigyansanjyal.com.np` from the old Vercel project, add it to `bigyan-website`, and follow the DNS instructions Vercel displays. Verify domain ownership and HTTPS before considering the move complete.

Use separate database credentials for Preview and Production if Preview deployments are enabled. Do not point test deployments at production data.

## Database migration safety

The original app migrations are `20261127T1917_baseline`, which creates the core portfolio tables, and `20261127T1918_cms_dashboard`, which adds `CmsContent` and `MediaAsset`. Later migrations add admin credentials and password recovery. The baseline may conflict with an existing database whose tables were created outside this migration history.

Before any production migration:

1. Take a database backup.
2. Set `DATABASE_URL` to the direct Neon URL using the PowerShell snippet above, then check the live contract and migration history with the Prisma CLI (`npx prisma db verify --db "$env:DATABASE_URL"` and `npx prisma migration status`).
3. Preview the migration route with `npx prisma db migrate --show`.
4. Compare the preview with the live schema and have the database owner approve the exact changes before applying anything.

Do not run the baseline against an existing database until its schema and migration history have been confirmed. This project does not apply migrations during build or container startup.

## Admin password settings migration

The admin Settings page stores a bcrypt hash in the `AdminCredential` table. The migration for this table must be applied only to the dedicated Preview database for the `bigyan-website` project after verifying that Preview uses its own database URL. Do not apply it to `bigyan-website-prod` or the existing `bigyan-sanjyal` project. The migration is not applied automatically during build or deployment.

Until a password hash is saved in Preview, `ADMIN_PASSWORD` remains the initial login password. After the first successful password change, the database hash becomes the login source of truth for that configured admin email.

## Admin password recovery — Preview only

Password recovery reuses the project's existing Resend email provider; Gmail SMTP and Nodemailer are not used. Configure these values under the `bigyan-website` Vercel project's **Settings → Environment Variables**, selecting **Preview** only:

- `RESEND_API_KEY` — existing Resend API key.
- `CONTACT_FROM_EMAIL` — existing sender address verified with Resend.
- `ADMIN_RECOVERY_EMAIL` — the fixed mailbox controlled by the administrator that receives reset codes.
- `ADMIN_EMAIL` and `ADMIN_SESSION_SECRET` — existing server-side admin settings required by recovery.

Never paste credentials into chat or commit them. Do not change any Production environment variables. The request interface has no recipient field; codes are sent only to `ADMIN_RECOVERY_EMAIL`.

The additive migration `20261128T1413_admin_email_otp_recovery` creates recovery state and adds `sessionVersion` to `AdminCredential`. It must be reviewed and applied only to the confirmed Preview database using its direct connection string. It has not been applied by this implementation, and builds do not run it automatically.

## CI and release

GitHub Actions runs lint, TypeScript, unit tests, and a production build on pushes and pull requests. Vercel should build from the same branch after CI passes. The CI build uses placeholder credentials and does not connect to a database.

For a release, confirm the production environment variables, verify the database migration state, and test the admin login, public pages, contact submission, and any configured media uploads. The current Vercel deployment and Neon database are connected, but production environment configuration and custom-domain migration remain pending.

## Known follow-up

The contact and admin login rate limits are process-local. They are suitable for a small single-instance portfolio, but should move to a shared store if the app scales to multiple serverless instances. Portfolio sections use CMS defaults and saved CMS content; create only verified public content in the admin editor.
