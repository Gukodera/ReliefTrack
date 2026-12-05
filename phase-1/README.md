# ReliefTrack · Phase 1

ReliefTrack is an IT415 project for tracking relief goods distribution in Minda, Carmen. This scaffold contains the shared layout and six module placeholders. It does not handle accounts, records, claims, inventory, or report generation.

## Run locally

Use Node.js 22.11 or newer in the 22.x release line. From the repository root, run:

```sh
cd phase-1
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Run `npm run build` to verify the production build, then `npm start` to serve it.

## Environment variables

Copy `.env.example` to `.env.local` if a local file is missing. The shell builds without Supabase values. Set these values before calling the client in `lib/supabase.ts`.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |

Commit the blank `.env.example`. Keep filled environment files in local or deployment settings.

## Vercel

[Open the deployed Phase 1 shell](https://relieftrack-phase-1.vercel.app).

Set the Vercel Root Directory to `phase-1` when importing the GitHub repository. The shell needs no environment values for a preview.
