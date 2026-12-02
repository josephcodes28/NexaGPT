# NexaGPT

NexaGPT is a unified AI assistant and digital-work workspace. The main application is the single home for the Brain, project builders, media workflows, remote work, Autopilot, account plans and project memory.

## Main workspaces
- Assistant and Brain
- BusinessOS: integrated specialist capability inside the NexaGPT Brain, with a private per-account business profile stored in existing Neon project memory.
- Dashboard
- Website Builder, App Builder and Game Builder
- Content Studio, Images & Video
- AI Autopilot, Remote Work, BusinessOS
- Client Workspace and Customer Service
- Projects and Project Memory
- Free & Premium, Payments and Settings

## Current implementation status
The dashboard navigation and workspace shell are being restored in the existing application. A visible workspace is not proof that its backend capability is complete. The UI must clearly identify integrations and features that are still being implemented.

- Authentication: Neon Auth client and server token verification are present. Use one stable production domain for normal account testing.
- Brain: semantic dispatcher routes requests to specialist engines.
- Website/App/Game: concept and prototype engines exist; backend/full-stack production capability is not yet complete.
- Media: actual image/video rendering needs a connected provider.
- Remote Work: live web search requires configured Tavily credentials; results must be verified.
- Autopilot: dashboard workspace is present; autonomous planning, monitoring, approval queue and scheduled execution remain to be implemented.
- Project Memory: PostgreSQL storage schema and data-access functions exist. BusinessOS saves a private business profile using the existing per-account project-memory tables. Sales, expenses, inventory, employee records and external business integrations are future implementation stages.
- Free/Premium: plan interface is present; server-enforced quotas, entitlements and billing checkout remain to be implemented.
- Payments: no live payment provider is assumed.

## Development
- Build and deploy the active NexaGPT application directly from `main`.
- BusinessOS is part of this same application; do not create a separate project or Vercel application.
- Configure environment variables in Vercel, never commit secrets.
- `npm run check` validates JavaScript syntax.
- `npm run build` builds the Neon Auth browser bundle and requires `NEON_AUTH_BASE_URL`.

## Safety
NexaGPT must not claim that a job application, email, message, upload, payment, deployment or publication happened unless the relevant provider confirms success. External actions require user approval.


## Account plans, usage limits and Premium payments

The current server-side plan limits are:
- Free: 25 AI requests per calendar month.
- Premium: 1,000 AI requests per calendar month.
- The Brain checks and consumes usage on the server. Changing browser storage does not bypass the limit.
- Premium is granted only after Paystack reports a successful NGN payment and the server verifies its reference and exact configured amount. A successful one-time payment currently grants 30 days; recurring subscription billing and automatic renewals are not implemented.

### Required database migration

Run `database/nexagpt-plans-billing.sql` in the Neon SQL Editor. Keep the existing project-memory migration too.

### Optional Paystack configuration

Add these environment variables in Vercel (Production and Preview only if you intend to test both):
- `PAYSTACK_SECRET_KEY` — secret key from your Paystack account; never put it in browser code.
- `PREMIUM_PRICE_KOBO` — Premium price in kobo (for example, NGN 5,000 is 500000). Choose your own price before enabling checkout.
- `APP_URL` — canonical HTTPS NexaGPT domain used as the payment callback URL.

If these values are missing, Premium checkout intentionally remains unavailable. Do not collect payments until the Paystack account and price have been configured and tested.

### Autopilot status

Autopilot can search and rank sourced opportunities (requires `TAVILY_API_KEY`) and store tasks in the approval queue. Approving a task records the user's approval; it does not yet execute applications, messages, publishing, purchases or other external actions. Those require separate connected providers, explicit per-action approval, and execution-result verification.


## BusinessOS Finance Ledger

The BusinessOS workspace includes a private sales and expense ledger. Before using it, run `database/businessos-finance.sql` once in the same Neon database configured by `DATABASE_URL`. Records are scoped by the authenticated NexaGPT account ID. The ledger shows the latest 100 entries and calculates sales, expenses and net recorded separately for each currency; it does not combine currencies or claim that net recorded is audited profit. BusinessOS can use the saved ledger figures when answering business questions. Bank, POS, inventory, payroll and accounting-provider integrations are not included in this first milestone.


## BusinessOS Customer Management (CRM)

The BusinessOS workspace includes a private customer directory for leads and existing customers. Before using it, run `database/businessos-crm.sql` once in the same Neon database configured by `DATABASE_URL`. Records are scoped to the authenticated NexaGPT account ID. The first CRM milestone supports adding and listing up to 300 contacts per account, with name, email, phone, company, relationship type and notes. It does not yet include editing, deleting, bulk import, automated messaging or external CRM integrations.
