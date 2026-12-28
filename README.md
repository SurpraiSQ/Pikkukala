# Pikkukala

A mobile-friendly web app for managing private lessons, clients and payments. Built for a swimming instructor's day-to-day work and adapted from the separate Universal Calendar iPhone project.

**Live application:** [pikkukala.surprais23.workers.dev](https://pikkukala.surprais23.workers.dev/) · Sign-in is required to access account data.

## Features

- **Calendar:** day, week and month views; create, edit, complete, cancel and delete lessons.
- **Clients and students:** manage client contact details and optional linked students; search and select a client when creating a lesson. Contact shortcuts include calls, SMS, WhatsApp, Telegram and Viber where supported by the device.
- **Payments and reports:** record and delete payment entries, track amounts paid and outstanding, and review totals by date range and payment method. Deleting a record does not refund money.
- **Lesson reminders:** opt in to Web Push, choose default reminders at 15, 30, 60 or 120 minutes, and add or remove custom reminders for an individual lesson.
- **Installable web app:** add Pikkukala to the iPhone Home Screen and open it like an app. Web Push on iPhone requires iOS 16.4 or newer, a Home Screen installation and notification permission.

The interface supports light and dark appearance. It uses English labels.

## Technology

| Area | Tools |
| --- | --- |
| App | TypeScript, React, React Native Web, Expo Router |
| Backend | Supabase Auth, PostgreSQL, Row Level Security |
| Reminders | Web Push, service worker, Supabase Edge Functions, pg_cron and pg_net |
| Hosting | Cloudflare Workers with static assets and Git-based builds |
| Quality checks | TypeScript, Node.js tests, GitHub Actions |

The frontend talks to Supabase using a publishable key and the signed-in user's session. Database policies restrict the core business records to their owner. The push scheduler runs on Supabase; notifications contain no client names or contact details. See [push documentation](docs/PUSH_NOTIFICATIONS.md) for implementation and limitations.

## Run locally

Requires Node.js 22 and npm.

```bash
git clone https://github.com/SurpraiSQ/Pikkukala.git
cd Pikkukala
npm install
```

For development against your own database, create a Supabase project and configure `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in a local `.env` file. Obtain the publishable key from your project's Supabase dashboard.

**Important:** this repository currently contains fallback public configuration for the live Supabase project. Set **both** variables to your own project's values before running a fork. Do not use the live project for testing. The tracked push scheduler migration also contains the live project URL and needs to be adapted for a different project.

```bash
npm run web
```

Useful checks and the production web export:

```bash
npm run typecheck
npm test
npm run build:web
```

The exported site is written to `dist/`. The current deployment builds with `npm run build:web` and deploys with `npx wrangler deploy`. Forks should use their own Cloudflare Worker name and Supabase project.

## Security and project status

This is a small, evolving application rather than a general-purpose booking or accounting system. It requires an internet connection. Browser sessions are stored in browser storage, and the web version does not provide native Face ID or phone contact selection.

Never commit database passwords, Supabase secret or service-role keys, access tokens, VAPID private keys or real customer data. Publishable client keys are designed to be visible; access control depends on correctly configured authentication and RLS policies. Review and test policies, backup and recovery, account management, and notification delivery before using a new deployment with real personal data.

Reminders depend on the device, notification permission, connectivity and the push provider; delivery is not guaranteed. The current Supabase migrations and push function require project-specific configuration, including a VAPID key pair in Vault. Review them before deploying to a new environment.
