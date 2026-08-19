# Phase 1 — Supabase Project Setup

## Goal

Set up Supabase as the backend platform for the BENCH cluster-booking application and connect the existing local React/Vite project to it.

This phase is intentionally small.

**Do not create database tables yet.**  
**Do not implement login yet.**  
**Do not migrate bookings yet.**  
**Do not add booking rules yet.**  
**Do not add Realtime yet.**

At the end of this phase, the existing frontend should still behave exactly as it does now with mock data, but the project should have a clean and verified Supabase connection ready for Phase 2.

---

## Current Project Context

The BENCH application is already working locally.

Current frontend capabilities include:

- Mobile-first React UI
- Cluster selection
- Date selection
- 30-minute booking slots
- Creating mock bookings
- Cancelling mock bookings
- Live-looking schedule/timeline UI
- Existing mock repository/service architecture
- Responsive desktop and mobile layouts

The initial clusters are:

- APP
- DIAG
- COMM
- HMI
- OPEN HARDWARE

The project is intended for a small internal team of approximately 10–20 people.

Read these files before making changes:

- `AGENTS.md`
- `PROJECT_BRIEF.md`
- Any existing booking/UI requirement Markdown files in the repository

Preserve the current frontend behaviour.

---

## Part A — Supabase Project Creation

Creating the actual Supabase cloud project requires access to the Supabase account/dashboard.

If the project does not already exist, instruct me to create it manually in the Supabase dashboard.

Use a simple project name such as:

```text
bench-booking
```

Choose an appropriate region near the expected users.

For this stage, the Supabase free tier is sufficient.

After the project is created, I will provide or configure the browser-safe project credentials locally.

The values needed by the Vite frontend are:

```text
Project URL
Publishable key / anon public key
```

Never put a Supabase secret key or `service_role` key in the frontend.

---

## Part B — Environment Variables

Create an example environment file:

```text
.env.example
```

It should contain:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

If the current Supabase project exposes the legacy browser-safe `anon` key instead of a publishable key, use a clearly named equivalent such as:

```env
VITE_SUPABASE_ANON_KEY=
```

Do not commit actual credentials.

Ensure the real local environment file is ignored by Git, for example:

```text
.env
.env.local
```

Do not remove existing `.gitignore` rules.

If `.env.local` is already used by the project, preserve that convention.

---

## Part C — Install Supabase Client

Inspect the current dependencies first.

If `@supabase/supabase-js` is not installed, add it using the project's package manager.

For npm:

```bash
npm install @supabase/supabase-js
```

Do not add unnecessary backend frameworks.

Do not add Express, NestJS, Spring Boot, Firebase, Prisma, Drizzle, or another ORM/database layer in this phase.

---

## Part D — Supabase Client Module

Create one centralized Supabase client module.

Use the existing project structure where possible.

A suitable location would be something like:

```text
src/lib/supabase.ts
```

or:

```text
src/services/supabase.ts
```

Do not duplicate Supabase client creation across components.

The module should:

1. Read the Supabase URL from Vite environment variables.
2. Read the browser-safe Supabase publishable/anon key.
3. Validate that both required values exist.
4. Create exactly one Supabase client instance.
5. Export that client for future repositories/services.

Conceptually:

```ts
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment configuration')
}

export const supabase = createClient(supabaseUrl, supabaseKey)
```

Adapt the key variable name if the project uses the legacy `anon` key.

Keep TypeScript strict and avoid `any`.

---

## Part E — Environment Type Definitions

If needed for TypeScript/Vite, update the environment type declarations so that the Supabase variables are typed.

For example, in the appropriate Vite environment declaration file:

```ts
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
```

Reuse any existing environment typings instead of creating duplicates.

---

## Part F — Connection Verification

Create the smallest possible development-only way to verify that the Supabase client is configured correctly.

Important:

- Do not create permanent UI just for this.
- Do not change the booking interface.
- Do not create database tables merely to test connectivity.
- Do not expose secrets or keys in logs.

A reasonable verification may be:

- Confirm the client initializes without configuration errors.
- Run the application successfully with the environment variables configured.
- Optionally create a very small development utility or temporary check that can later be removed.

If a direct database query requires a table that does not yet exist, do not create a table in this phase just for the test.

The main acceptance check is that:

```text
React/Vite application
        ↓
Supabase JS client
        ↓
Configured Supabase project
```

is correctly configured and builds successfully.

---

## Part G — Preserve Mock Repository

Do not replace the existing mock booking repository yet.

The application must continue using its current mock data after this change.

The intended architecture after this phase should be:

```text
Current UI
   │
   ├── Existing Mock Booking Repository   ← still active
   │
   └── Supabase Client                    ← configured, not yet used for bookings
```

In the next phase, the mock repository can be replaced by a Supabase-backed repository without rewriting the UI.

Do not begin that migration now.

---

## Security Requirements

Follow these rules strictly:

- Never put a Supabase secret/service-role key in the React/Vite frontend.
- Never commit real credentials.
- Never hard-code project credentials in TypeScript files.
- Never print credentials in console logs.
- Only browser-safe publishable/anon credentials may be used by the frontend.
- Keep `.env.local` or equivalent outside version control.
- Do not weaken existing security configuration merely to make a test pass.

---

## Files That May Be Changed

Only change files required for Supabase setup.

Typical changes may include:

```text
package.json
package-lock.json
.gitignore
.env.example
src/lib/supabase.ts
src/vite-env.d.ts
```

The exact paths should follow the repository's existing organization.

Avoid changing booking UI components.

---

## Explicitly Out of Scope

Do **not** implement any of the following in this phase:

- `people` table
- `clusters` table
- `bookings` table
- SQL migrations
- Seed data
- Authentication
- Login popup
- Password/PIN storage
- User sessions
- Row Level Security policies
- Booking concurrency protection
- Booking rules
- Supabase Realtime
- Replacing mock repositories
- Cloud deployment
- PWA deployment changes

Those belong to later phases.

---

## Acceptance Criteria

Phase 1 is complete when:

1. A Supabase project has been created or I have clear manual instructions to create it.
2. `@supabase/supabase-js` is installed.
3. `.env.example` contains the required browser-safe Supabase variables.
4. Actual credentials are not committed to source control.
5. A single centralized Supabase client module exists.
6. Missing environment variables produce a clear development error.
7. The existing BENCH frontend continues to use mock data.
8. No database schema has been created yet.
9. No authentication has been implemented yet.
10. No booking behaviour has changed.
11. Lint succeeds.
12. Type-check succeeds.
13. Existing tests succeed.
14. Production build succeeds.

---

## Instructions for Codex

Before editing:

1. Read `AGENTS.md` and `PROJECT_BRIEF.md`.
2. Inspect the repository structure.
3. Inspect the package manager and existing dependencies.
4. Inspect the current `.gitignore` and environment-variable conventions.
5. State a short implementation plan.
6. Tell me which Supabase values I need to obtain from the dashboard.
7. Do not ask me to paste secret/service-role credentials into chat or source files.

Then implement only the local Supabase setup described above.

If manual Supabase dashboard actions are required, stop and tell me exactly what to click/configure before proceeding with any step that depends on those values.

After implementation:

1. Run lint.
2. Run type-check.
3. Run existing tests.
4. Run the production build.
5. Summarize exactly which files changed.
6. Confirm that the existing application still uses mock data.
7. Stop after Phase 1.

Do not start Phase 2 automatically.
