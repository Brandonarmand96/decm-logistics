# DECM Nexus

The public website in English and French, the client portal, and the operations workspace, with one API behind them.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and replace `JWT_SECRET` before any shared deployment.
3. Start the web application and API together with `npm run dev`.
4. Open `http://127.0.0.1:4173` for the public homepage.
5. Open `http://127.0.0.1:4173/app` to sign in. Staff see operations; client logins see only their own company.

The seeded local administrator is `admin@decmnexus.com` with password `ChangeMe123!`. Change this immediately with the Password button.

An empty database is filled with sample shipments, including a sample client login (see `server/seed.ts`). An existing database is upgraded on start and keeps its records.

## Fill in before launch

- Phone, WhatsApp, address and opening hours: `src/site/contact.ts`
- Photos: put files in `public/photos` and set their paths in `src/site/photos.tsx`
- Website text in both languages: `src/site/copy.ts`

## Remove demonstration data

First run `npm run data:preview-demo` to see how many packaged sample records will be affected. Then run `npm run data:clear-demo` to remove the sample jobs, requests, procurement records and unreferenced sample suppliers. The cleanup also removes expenses, invoices and uploaded documents attached to those sample jobs, including any you added to a sample job. It preserves the administrator account and unrelated business records, removes corresponding uploaded files, and disables future demo reseeding.

For a clean database from the first launch, set `SEED_DEMO_DATA=false` before starting the API.

## Quality checks

- `npm run build` creates the production PWA bundle.
- `npm test` runs the API integration tests.
- `npm run start` starts only the API on port 4174.

## Phase 1 coverage

- Authenticated service-request intake
- Quotation creation and approval status
- Job creation, assignment, status progression, milestones, incidents, and delivery evidence
- Controlled document uploads for PDF, PNG, JPEG, and DOCX up to 10 MB
- Invoice records and downloadable PDF operations reports
- Server-side validation, error recovery, audit history, and responsive PWA caching

## Phase 2 coverage

- Supplier and transporter onboarding
- Procurement requests and lifecycle stages
- Bid API and supplier comparison data model
- Expenses linked to jobs with live contribution updates
- Partner standing and performance records
- Role-aware navigation and API permissions
- Management reporting and audit access

## Deployment requirements

The included SQLite database and local document directory are appropriate for a single-server deployment. Before multi-server or public deployment, configure a managed database, object storage, TLS, backups, transactional email or WhatsApp providers, monitoring, and a rotated production secret. GPS, accounting, payment, and customs integrations require the selected external providers and credentials.

For temporary client sharing and a stable single-server Render deployment, see
[DEPLOYMENT.md](./DEPLOYMENT.md).

## Structure

- `src/App.tsx`: decides between website, portal, operations and phone sign-off.
- `src/site`: public website. `src/portal`: client portal. `src/staff`: operations and delivery sign-off.
- `server/public.ts`: endpoints without a sign-in. `server/portal.ts`: endpoints limited to one client.
- `server/migrate.ts`: upgrades an existing database.
