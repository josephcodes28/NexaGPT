# NexaGPT

NexaGPT is a unified AI assistant and digital-work workspace. The main application is the single home for the Brain, project builders, media workflows, remote work, Autopilot, account plans and project memory.

## Main workspaces
- Assistant and Brain
- Dashboard
- Website Builder, App Builder and Game Builder
- Content Studio, Images & Video
- AI Autopilot, Remote Work, Internet Business
- Client Workspace and Customer Service
- Projects and Project Memory
- Free & Premium, Payments and Settings

## Current implementation status
- BusinessOS: integrated as a specialist capability inside the existing NexaGPT Brain. The first advisory engine can understand general business operations and prepare evidence-aware plans. Persistent business profiles, customer/sales/expense records, dashboards and external business integrations are not yet implemented; do not imply that they are live.
The dashboard navigation and workspace shell are being restored in the existing application. A visible workspace is not proof that its backend capability is complete. The UI must clearly identify integrations and features that are still being implemented.

- Authentication: Neon Auth client and server token verification are present. Use one stable production domain for normal account testing.
- Brain: semantic dispatcher routes requests to specialist engines.
- Website/App/Game: concept and prototype engines exist; backend/full-stack production capability is not yet complete.
- Media: actual image/video rendering needs a connected provider.
- Remote Work: live web search requires configured Tavily credentials; results must be verified.
- Autopilot: dashboard workspace is present; autonomous planning, monitoring, approval queue and scheduled execution remain to be implemented.
- Project Memory: PostgreSQL storage schema and data-access functions exist; Brain retrieval and automatic memory updates remain to be integrated.
- Free/Premium: plan interface is present; server-enforced quotas, entitlements and billing checkout remain to be implemented.
- Payments: no live payment provider is assumed.

## Development
- Work on `feature/auth-accounts-plans` until end-to-end tests pass.
- Keep `main` unchanged until the rebuild is reviewed and approved.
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
