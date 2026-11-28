# Project progress and production readiness

**Status snapshot:** 28 November 2026
**Repository branch:** `feature/fullstack-portfolio-cms`

This report summarizes the tracked application, its deployment setup, and the latest deployment checks available for this workspace. It does not contain environment values or credentials. Deployment status can change; confirm it in the provider dashboards before releasing.

## Executive summary

The portfolio and its admin CMS are implemented. The application is connected to a newly provisioned Neon production database, and its two application migrations were applied and verified. A Vercel production deployment exists and the homepage returned HTTP 200 on the last check.

The site is **not yet fully production-ready**:

- The required production environment variables have not been added to the Vercel project.
- `bigyansanjyal.com.np` is still attached to the older Vercel project, `bigyan-sanjyal`, rather than the current `bigyan-website` project.
- Cloudinary uploads and Resend email alerts are optional integrations and are not configured.

Until the production variables are configured and the deployment is tested against Neon, a successful homepage response does not verify database-backed pages or admin features.

## Progress by area

| Area | Status | Notes |
|---|---|---|
| Public portfolio | Implemented | Homepage, projects and case studies, skills, experience, education, blog, contact, and CV pages are present. |
| Admin CMS | Implemented | Protected admin workspace manages portfolio sections, blog posts, contact inquiries, and media records. |
| Database | Provisioned and migrated | Neon project `bigyan-website-prod` is in Singapore. Both app migrations were applied and strict schema verification passed. The older database was not changed. |
| Authentication | Implemented | Admin credentials come from server-side environment variables; sessions use a signed, HTTP-only cookie. Login attempts are rate-limited in process memory. |
| Contact submissions | Implemented | Requests are validated and saved to PostgreSQL. Email notifications are optional. |
| Media uploads | Implemented, provider pending | Uploads use Cloudinary and validate file type and size. Cloudinary credentials are not configured in Production. |
| Automated checks | Implemented | GitHub Actions runs lint, type checking, tests, and a production build. Previous local runs of these checks passed; the current GitHub Actions run status was not independently verified. |
| Docker | Prepared, not verified here | Dockerfile and Compose configuration exist. Docker execution was unavailable during the prior local check. |
| Vercel | Partially deployed | A production deployment exists and the homepage returned HTTP 200 at the last check. Required Production variables are still pending. |
| Custom domain | Pending | The custom domain is attached to the older Vercel project and has not been moved. |

## Application map

### Public pages

- `/` â€” portfolio homepage
- `/projects` and `/projects/[slug]` â€” project index and case studies
- `/skills`, `/experience`, and `/education` â€” portfolio sections
- `/blog` and `/blog/[slug]` â€” published blog content
- `/contact` â€” contact and collaboration form
- `/cv` â€” CV page and download

The public pages are implemented in `src/app/`, with shared layout and navigation in `src/components/layout/`. Portfolio defaults and public profile content are in `src/lib/profile.ts`; CMS schemas, defaults, and database loading are in `src/lib/cms-content.ts`.

### Admin and API

- `/admin/login` â€” admin sign-in
- `/admin` â€” protected CMS workspace, with sections for projects, skills, experience, education, blog, and contact inquiries
- `src/app/api/admin/login/route.ts`, `logout/route.ts`, and `session/route.ts` â€” admin session endpoints
- `src/app/api/admin/cms/route.ts` â€” CMS, blog, and inquiry operations
- `src/app/api/admin/media/route.ts` â€” Cloudinary-backed media management
- `src/app/api/contact/route.ts` â€” contact submission endpoint

### Data and delivery files

- `src/prisma/contract.prisma` and generated contract files define the PostgreSQL data contract.
- `migrations/app/` contains the applied baseline and CMS-dashboard migrations.
- `tests/` contains focused authentication and contact-notification tests.
- `.github/workflows/ci.yml` defines the automated verification pipeline.
- `Dockerfile` and `compose.yaml` provide an optional container-based local setup.
- `.agents/skills/neon/` and `.agents/skills/neon-postgres/` contain the checked-in Neon agent skills.

## Database and content status

The production Neon database is a fresh project separate from the older database. The baseline migration creates the core portfolio tables; the CMS migration adds `CmsContent` and `MediaAsset`. Migration status and strict schema verification passed after migration.

The application has CMS defaults for profile, hero, about, projects, skills, experience, education, contact, and CV content. Blog posts, publications, and endorsements have empty defaults. Add only content that is accurate and approved for public display; do not treat empty sections as a deployment failure.

The CV and profile image are in `public/`. Public profile details, media, and the CV are served to visitors, so verify all personal information and files before launch.

## Validation and known limitations

- The previous local validation passed: `npm test` (five focused tests), `npm run lint`, `npm run typecheck`, and `npm run build`.
- These checks were not rerun as part of this documentation update.
- The CI workflow is configured, but the latest hosted GitHub Actions result was not verified.
- Docker configuration is present but was not run because Docker was unavailable during the previous check.
- Admin-login and contact rate limits use process-local memory. They do not coordinate across multiple serverless instances; use shared storage if traffic or deployment scaling requires it.
- Cloudinary is required for admin media uploads. Resend is required only for optional contact email alerts; contact records can still be stored without it.

## Remaining work, in order

1. In Vercel project `bigyan-website`, add the required Production values: `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_SESSION_SECRET`. Use the current private values from `.env.neon-website-prod.local`, which is ignored by Git; never paste them into chat or commit them. Configure `DATABASE_URL` with the Neon pooled connection string.
2. Redeploy after saving the variables. Verify the public pages, admin login, CMS reads and writes, contact submission persistence, and CV download against the Production deployment.
3. Configure Cloudinary if admin media uploads are needed. Configure Resend and a verified sender only if email alerts are needed.
4. Once the new deployment passes checks, move `bigyansanjyal.com.np` from the old Vercel project to `bigyan-website` and verify DNS and HTTPS. Expect to resolve the existing domain attachment before Vercel can add it to the new project.
5. Before release, review the public profile and CV, and add verified blog, publication, or endorsement content if desired.
6. If the site grows beyond a small deployment, replace process-local rate limiting with a shared store.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for deployment operations and [README.md](./README.md) for local setup and project commands.

## Workspace and Git notes

This documentation update is local only; it has not been committed or pushed. The worktree also contained a pre-existing untracked `prisma-8.md`; it was left unchanged and was not added to Git. Environment files, Neon/Vercel local context, and credentials were not read or modified for this report.
