# Pikkukala

A web adaptation of Universal Calendar for private lesson scheduling. The existing iPhone project is separate.

## Development

Use Node.js 22. Install with `npm install`, then use `npm run build:web`. The output is `dist`. Run `npm run typecheck` and `npm test` before shipping.

## Deployment

Deploy the static `dist` directory to Cloudflare Pages. The Git build command is `npm run build:web` and the output directory is `dist`. Set Node.js to 22.

The app currently uses the existing Universal Calendar Supabase project and authenticated user accounts. The bundled URL and publishable key are public client values. Never expose a database password, secret/service-role key, auth token, or real client data in source. RLS must remain enabled and independently verified.

## Web-specific limits

Browser sessions use Supabase's browser storage. Biometric unlock and iPhone contact selection are unavailable in this version. Enter contacts manually. On iPhone, use Safari's Share > Add to Home Screen and choose Open as Web App. Internet access is required. This is a prototype and has not yet been validated on a real iPhone; use fictional data until end-to-end checks and backup procedures are complete.
