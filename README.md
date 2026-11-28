# Bigyan Sanjyal — Portfolio

Portfolio website built with Next.js, React, TypeScript, and PostgreSQL. It includes projects, skills, experience, education, blog, contact, CV, and a private admin CMS.

See [PROJECT_PROGRESS.md](./PROJECT_PROGRESS.md) for the current implementation and deployment status, and [DEPLOYMENT.md](./DEPLOYMENT.md) for production deployment steps.

## Local setup

Use Node.js 22.6 or newer.

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set the PostgreSQL connection and private admin login values.
3. Start the development server with `npm run dev`.

Open [http://localhost:3000](http://localhost:3000) to view the site. Blog content and contact submissions use the configured PostgreSQL database. The CV document is served from `public/`.

## Admin CMS

Sign in at `/admin/login`; the protected dashboard is at `/admin`. The dashboard edits the public profile, homepage, projects, skills, experience, education, publications, endorsements, and CV, and manages blog posts and contact inquiries. Content is validated before it is saved.

The CMS adds `CmsContent` and `MediaAsset` to the PostgreSQL contract. Migration packages are under `migrations/app/`. Check the target database's current migration history and schema before applying anything: the generated baseline may describe tables that already exist. Do not apply a baseline or migration to a database until its state is understood and backed up.

Cloudinary credentials in `.env` are optional for the rest of the site but required for media uploads. Keep the Cloudinary API secret private; do not commit `.env`.

## Local Docker setup

Docker Compose starts the Next.js app and a local PostgreSQL 17 database:

1. Copy `.env.example` to `.env`. Replace the admin placeholders and set a URL-safe `POSTGRES_PASSWORD`.
2. Run `docker compose up --build`.
3. The app is available at [http://localhost:3000](http://localhost:3000); PostgreSQL is bound to `127.0.0.1:5432`.

The database schema is deliberately not migrated or seeded automatically. Review the migration state and back up any database before applying migrations. Portfolio content uses the admin CMS defaults and editor; create only verified project and blog content there.

## Contact notifications

Contact messages are saved to PostgreSQL and remain available in the admin CMS. Optional email alerts use Resend: set `RESEND_API_KEY` and a Resend-verified `CONTACT_FROM_EMAIL`; alerts are sent to `ADMIN_EMAIL`. If email is not configured, contact submissions continue to be saved normally.

## Useful commands

```bash
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
npm run contract:emit
```

Prisma's data contract is in `src/prisma/contract.prisma`; the generated contract files are used by the database client. Keep `.env` private and never commit real credentials.
