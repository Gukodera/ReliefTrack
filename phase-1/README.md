# ReliefTrack

ReliefTrack is an IT415 project for tracking relief goods distribution in Minda, Carmen. This phase adds email and password authentication, Admin staff provisioning, and purok-based access control. The household registry provides a read-only view for checking access. Distribution, claims, inventory, and reports remain module placeholders in this app.

## Set up Supabase

1. Open a fresh Supabase project. In the SQL Editor, run the [Master Brief schema](../README.md#supabase-schema) from its `begin;` through `commit;`. It creates the five specified tables, the composite claim constraint, and RLS.
2. Run the SQL below in the same SQL Editor before creating app accounts. It narrows the shared operation and aggregate reads from the full-app schema for this phase. Relief operations have no purok column, so only Admin can read them here. This phase does not use the two aggregate functions.

   ```sql
   begin;

   drop policy if exists read_shared_operations on public.relief_operations;
   revoke execute on function public.shared_stock() from authenticated;
   revoke execute on function public.report_totals(uuid, text) from authenticated;

   commit;
   ```
3. In **Authentication → Sign In / Providers**, turn off **Allow new users to sign up** and **Allow anonymous sign-ins**. Leave the Email provider enabled.
4. In **Authentication → Users**, create and confirm the initial Admin account. Copy its Auth user UUID and run the following in SQL Editor, substituting the UUID and display name.

   ```sql
   insert into public.profiles (id, full_name, role)
   values ('ADMIN_AUTH_USER_UUID', 'Administrator', 'admin');
   ```
5. Sign in as Admin and open **Staff management** to create staff. The database trigger inserts the Staff profile with its assigned purok during account creation. Use identical purok labels in staff assignments and household rows.

## Run locally

Use Node.js 22.11 or newer in the 22.x release line. From the repository root:

```sh
cd phase-1
npm ci
npm run dev
```

Open [the local app](http://localhost:3000). Run `npm run build` to verify the production build and `npm start` to serve it.

## Environment variables

Copy `.env.example` to the Git-ignored `.env.local` and set its values. Use a test project and fictional households.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key or publishable key |
| `SUPABASE_SECRET_KEY` | Server-only Supabase secret or legacy service-role key for provisioning staff |

## Vercel

The [deployed Phase 1 shell](https://relieftrack-phase-1.vercel.app) is an earlier snapshot. For a deployment of this phase, use `phase-1` as the Root Directory and configure the three environment variables for the target environment. Keep `SUPABASE_SECRET_KEY` in Vercel's sensitive environment settings.
