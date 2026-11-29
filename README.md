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
