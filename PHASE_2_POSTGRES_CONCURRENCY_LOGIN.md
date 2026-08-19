# Phase 2 — PostgreSQL Data, Real Booking Concurrency, and Simple Login

## Goal

Move BENCH from a frontend prototype using mock data to a real multi-user application backed by Supabase/PostgreSQL.

This phase contains three tightly related milestones:

1. **Move the current application data model into PostgreSQL**
2. **Implement real database-level booking concurrency**
3. **Add a simple login flow and bind bookings to the logged-in person**

At the end of this phase:

- People, clusters, and bookings live in PostgreSQL.
- The existing UI reads and writes real bookings.
- Two users cannot reserve overlapping time on the same cluster.
- Users log in with a simple BENCH username + app-specific PIN/password.
- Users can cancel only their own bookings.
- The current mock repository is no longer the active application data source.
- The frontend UI should remain visually and functionally consistent with what is already built.

---

# Important Product Context

BENCH is a small cluster-booking application for approximately 10–20 known team members.

The purpose is simple:

> A person books a project hardware cluster for a time range so everyone else can see that it is occupied and avoid confusion or conflict.

Initial clusters include:

- APP
- DIAG
- COMM
- HMI
- OPEN HARDWARE

The frontend is already working and includes:

- Responsive desktop/mobile design
- Cluster switching
- Date selection
- 30-minute slot booking
- Start-time + duration selection
- Booking creation
- Booking cancellation
- Timeline/schedule display
- Existing overlap logic in frontend utilities
- Existing mock repository/service abstraction

Read before changing anything:

- `AGENTS.md`
- `PROJECT_BRIEF.md`
- `PHASE_1_SUPABASE_SETUP.md`
- Existing UI/booking requirement Markdown files
- Current repository/service interfaces
- Current mock people, clusters, and booking data

Preserve the existing UI unless a change is explicitly required below.

---

# Phase 2 Scope

Implement:

- PostgreSQL schema
- Database migration SQL
- Seed/reference data
- Supabase-backed repository
- Real booking creation
- Real booking cancellation
- Database-level overlap protection
- Simple authentication
- Session restoration
- Logged-in-user ownership
- Basic database security policies
- Friendly concurrency error handling

Do **not** implement yet:

- Booking-duration limits beyond the existing 30-minute slot model
- Daily/weekly booking quotas
- Advance-booking limits
- Priority rules
- Waiting lists
- Approval workflows
- Recurring bookings
- Admin UI
- Email notifications
- Supabase Realtime subscriptions
- Analytics
- Native mobile packaging
- Company SSO

Those belong to later phases.

---

# Architecture After Phase 2

The intended architecture is:

```text
React / TypeScript / PWA
          │
          │
          ├── Supabase Auth
          │       └── login/session
          │
          └── SupabaseBookingRepository
                    │
                    ├── read people/clusters/bookings
                    │
                    ├── create_booking() RPC
                    │
                    └── cancel_booking() RPC
                              │
                              ▼
                         PostgreSQL
                    ┌────────────────┐
                    │ people         │
                    │ clusters       │
                    │ bookings       │
                    └────────────────┘
                              │
                     database constraints
                              │
                     no overlapping bookings
```

PostgreSQL must become the source of truth.

Frontend overlap checks remain useful for UX, but they are **not** the final authority.

---

# Milestone A — Inspect the Existing Mock Model

Before writing SQL, inspect the current project.

Identify:

- Current `Person` / user type
- Current `Cluster` type
- Current `Booking` type
- Repository interface
- Mock repository implementation
- Booking creation method
- Booking cancellation method
- Existing overlap utilities
- How dates/times are represented
- Current mock people
- Current mock clusters
- Current mock bookings

Create a short mapping from the current TypeScript model to the future PostgreSQL schema.

Do not rewrite the UI model unnecessarily.

The database schema should support the frontend that already exists.

---

# Milestone B — PostgreSQL Schema

Create version-controlled SQL migration files.

Prefer a structure such as:

```text
supabase/
  migrations/
    <timestamp>_initial_bench_schema.sql
  seed.sql
```

If the Supabase CLI is not already configured, do not require local Docker merely for this phase.

It is acceptable to:

1. Create the migration SQL in the repository.
2. Ask me to run it using the Supabase SQL Editor.
3. Keep the SQL file in Git as the authoritative schema definition.

Do not create tables manually without also storing the SQL in the repository.

---

# Table 1 — `people`

Create a `public.people` table.

Recommended shape:

```sql
create table public.people (
    id uuid primary key default gen_random_uuid(),
    username text not null,
    display_name text not null,
    auth_user_id uuid unique references auth.users(id) on delete restrict,
    active boolean not null default true,
    display_order integer not null default 0,
    created_at timestamptz not null default now()
);
```

Create a case-insensitive unique index for username:

```sql
create unique index people_username_lower_uidx
on public.people (lower(username));
```

### Purpose

`username`

- Human-friendly BENCH login name
- Example: `shreya`
- Must be unique case-insensitively

`display_name`

- Name shown in booking bars and UI
- Example: `Shreya`

`auth_user_id`

- Links this BENCH person to the corresponding Supabase Auth user
- Can initially be null while accounts are being created
- Must be populated before the Supabase-backed booking flow is enabled

`active`

- Allows a person to be disabled without deleting historical bookings

Do not store plaintext passwords or PINs in this table.

---

# Table 2 — `clusters`

Create a `public.clusters` table.

Recommended shape:

```sql
create table public.clusters (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    description text,
    active boolean not null default true,
    display_order integer not null default 0,
    created_at timestamptz not null default now()
);
```

Create a case-insensitive unique index:

```sql
create unique index clusters_name_lower_uidx
on public.clusters (lower(name));
```

Initial values should come from the current application data, for example:

```text
APP
DIAG
COMM
HMI
OPEN HARDWARE
```

Do not hard-code cluster IDs in React.

---

# Table 3 — `bookings`

Create a `public.bookings` table.

Recommended shape:

```sql
create table public.bookings (
    id uuid primary key default gen_random_uuid(),
    cluster_id uuid not null references public.clusters(id) on delete restrict,
    person_id uuid not null references public.people(id) on delete restrict,
    start_at timestamptz not null,
    end_at timestamptz not null,
    status text not null default 'confirmed',
    created_at timestamptz not null default now(),
    cancelled_at timestamptz,

    constraint bookings_valid_time
        check (end_at > start_at),

    constraint bookings_valid_status
        check (status in ('confirmed', 'cancelled'))
);
```

Add useful indexes:

```sql
create index bookings_cluster_start_idx
on public.bookings (cluster_id, start_at);

create index bookings_person_start_idx
on public.bookings (person_id, start_at);

create index bookings_status_idx
on public.bookings (status);
```

Do not physically delete a booking during normal cancellation.

Cancellation should change:

```text
status = cancelled
cancelled_at = current timestamp
```

This preserves history and allows cancelled ranges to become bookable again.

---

# Time Representation

Store booking timestamps as:

```text
timestamptz
```

The database stores an absolute instant.

The frontend should continue presenting times in the application's expected local timezone.

When the UI selects:

```text
6 Aug
08:30
duration 1 hr 30 min
```

the repository should convert this into:

```text
start_at
end_at
```

as valid ISO timestamps before calling the backend.

Do not store times as formatted strings such as:

```text
"08:30 AM"
```

Do not create separate text columns for date/start/end unless the existing architecture has a compelling reason.

---

# 30-Minute Slot Integrity

The application currently works in 30-minute slots.

Keep this invariant in both frontend and backend.

The backend should reject malformed timestamps that are not aligned to the intended slot boundaries.

At minimum:

- Start time must be on `:00` or `:30`
- End time must be on `:00` or `:30`
- Seconds should be zero
- `end_at > start_at`

Do not yet enforce maximum booking duration or per-user quotas.

Those are future booking rules.

---

# Milestone C — Move Existing Mock Data into PostgreSQL

Inspect current mock data and classify it into:

### Reference data

- People
- Clusters

These should be migrated.

### Demo booking data

The current mock bookings may be:

- Static demo bookings
- Dynamically generated relative to Today/Tomorrow
- Pure UI demonstration data

Do not silently load fake demo bookings into what will become the real shared production database.

If current bookings are clearly only demo records:

1. Keep them available for tests or development fixtures.
2. Do not treat them as real team bookings.
3. Ask me before inserting them into the shared Supabase database.

If I explicitly confirm that the current bookings should be seeded, place them in `seed.sql`.

Reference data should be inserted using stable lookup values such as usernames and cluster names rather than depending on generated UUIDs in application code.

Use idempotent seed logic where practical.

---

# Milestone D — Real Database Concurrency

This is the most important backend requirement.

## Problem

Two users can see the same cluster as available:

```text
APP
10:00–11:00
```

At almost the same moment:

```text
Shreya clicks Confirm
Rahul clicks Confirm
```

Both frontend applications may have checked availability before either request reached the database.

Therefore this is unsafe:

```text
1. SELECT availability
2. If free, INSERT booking
```

when the protection exists only in React.

The database must guarantee that only one conflicting booking can exist.

---

# PostgreSQL Overlap Constraint

Enable the required extension:

```sql
create extension if not exists btree_gist;
```

Then create an exclusion constraint that prevents overlapping confirmed bookings for the same cluster.

Conceptually:

```sql
alter table public.bookings
add constraint bookings_no_cluster_overlap
exclude using gist (
    cluster_id with =,
    tstzrange(start_at, end_at, '[)') with &&
)
where (status = 'confirmed');
```

The `[)` range semantics are important:

```text
[start, end)
```

The start is included and the end is excluded.

Therefore:

```text
10:00–11:00
11:00–12:00
```

are adjacent and valid.

But:

```text
10:00–11:00
10:30–11:30
```

overlap and must be rejected.

Cancelled bookings must not block future reservations.

---

# Required Concurrency Behaviour

### Allowed

```text
Existing:
10:00–11:00

Requested:
11:00–12:00

Result:
Allowed
```

### Rejected

```text
Existing:
10:00–12:00

Requested:
11:30–13:00

Result:
Conflict
```

### Rejected

```text
Existing:
10:00–12:00

Requested:
09:00–13:00

Result:
Conflict
```

### Concurrent request

If two valid requests race for the exact same slot:

```text
User A → succeeds
User B → database rejects the overlap
```

This must remain true even if both users clicked Confirm at nearly the same time.

---

# Milestone E — Server-Side Booking Functions

Do not make the frontend responsible for deciding which `person_id` to trust.

Once authentication exists, the database should derive the current person from:

```text
auth.uid()
```

Create PostgreSQL RPC functions for booking operations.

This gives us a clean place to add future booking rules later.

---

# `create_booking` RPC

Recommended public API:

```text
create_booking(
    p_cluster_id,
    p_start_at,
    p_end_at
)
```

The function should:

1. Require an authenticated Supabase user.
2. Resolve `auth.uid()` to exactly one active `people` record.
3. Reject an inactive or unmapped person.
4. Verify the selected cluster exists and is active.
5. Verify `end_at > start_at`.
6. Verify slot alignment.
7. Insert the booking with the authenticated person's `person_id`.
8. Let the database exclusion constraint provide the final overlap guarantee.
9. Return the created booking.
10. Never accept `person_id` directly from an untrusted frontend request.

Future booking rules will later be added inside or around this server-side booking path.

---

# `cancel_booking` RPC

Recommended public API:

```text
cancel_booking(
    p_booking_id
)
```

The function should:

1. Require an authenticated Supabase user.
2. Resolve the current BENCH person from `auth.uid()`.
3. Find the requested booking.
4. Verify the booking belongs to the current person.
5. Reject cancellation of another person's booking.
6. Reject already-cancelled bookings gracefully.
7. Set:

```text
status = 'cancelled'
cancelled_at = now()
```

8. Return the updated booking.

The frontend hiding a Cancel button is **not** sufficient authorization.

The backend must enforce ownership.

---

# Function Security

If `SECURITY DEFINER` is required for the RPC functions:

- Set an explicit safe `search_path`
- Fully qualify important tables where practical
- Do not expose arbitrary SQL
- Revoke function execution from roles that do not need it
- Grant execution only to `authenticated`
- Never use the Supabase service-role key in the browser

The functions should be minimal and auditable.

---

# Milestone F — Row Level Security

Enable RLS on:

```text
people
clusters
bookings
```

The intended access model is simple:

### Authenticated users may

- Read active people needed for names/display
- Read clusters
- Read booking schedules
- Create a booking through the approved booking function
- Cancel only their own booking through the approved cancellation function

### Anonymous users may not

- Read team booking data
- Create bookings
- Cancel bookings
- Modify people
- Modify clusters

Do not temporarily make all tables publicly writable just to make the frontend work.

Prefer explicit policies and grants.

The database must remain secure even if someone manually calls the API outside the React UI.

---

# Milestone G — Supabase-Backed Repository

The current UI should not be rewritten around raw Supabase calls.

Preserve the repository abstraction.

The architecture should move from:

```text
UI
 ↓
MockBookingRepository
```

to:

```text
UI
 ↓
BookingRepository interface
 ↓
SupabaseBookingRepository
 ↓
Supabase/PostgreSQL
```

Create or complete something conceptually similar to:

```text
SupabaseBookingRepository
```

It should implement the same application-facing operations already used by the UI.

Possible methods include:

```ts
getPeople()
getClusters()
getBookingsForDate(...)
createBooking(...)
cancelBooking(...)
```

Adapt names to the existing repository interface rather than inventing a parallel architecture.

---

# Repository Responsibilities

The Supabase repository should:

- Query PostgreSQL through the centralized Supabase client
- Map database rows to existing domain types
- Convert application time values to/from timestamps
- Call `create_booking` RPC
- Call `cancel_booking` RPC
- Refresh data after successful changes
- Map database errors into clear domain/application errors
- Never expose raw Supabase errors directly to end users

Do not place database queries directly inside presentation components.

---

# Friendly Conflict Error

PostgreSQL exclusion-constraint conflicts typically surface as a database constraint error.

Map the conflict to a domain-level error such as:

```text
BookingConflictError
```

The user should see something like:

> This cluster was just booked for part of that time. The schedule has been refreshed.

After the error:

1. Re-fetch the selected day's bookings.
2. Update the timeline.
3. Keep as much of the user's selection as is still sensible.
4. Do not crash the booking sheet.

Do not show raw SQLSTATE codes or database error strings to the user.

---

# Milestone H — Simple Login

Now add login on top of the working backend.

The login must remain deliberately simple.

There are only approximately 10–12 known users.

Do not build:

- Signup
- Public registration
- Social login
- Google login
- Microsoft login
- Forgot-password UI
- Email verification UI
- User-management UI

Accounts are administered manually.

---

# Important Login Security Decision

Do **not** use the employee/company UID as the BENCH password.

A company UID is generally an identifier, not a secret.

It may appear in:

- Company directories
- Email systems
- Internal tools
- Logs
- Support requests

Instead use an **app-specific BENCH PIN/password** created only for this application.

Do not store that PIN/password in:

- React code
- JSON files
- `people` table
- `.env` files
- localStorage
- plaintext database columns

Use Supabase Auth to store and verify credentials.

---

# Username + PIN UX with Supabase Auth

The user-facing login should remain:

```text
Welcome to BENCH

Name
[ Shreya              ]

BENCH PIN
[ ••••••••            ]

[ Enter BENCH ]
```

Internally, Supabase Auth uses email/password.

To keep the visible UX username-based, use a deterministic internal login identity.

For example:

```text
username: shreya
internal auth email: shreya@bench.local
```

The synthetic auth email is an implementation detail and is never shown in the normal UI.

The frontend may derive:

```text
normalized username
        ↓
username@bench.local
        ↓
supabase.auth.signInWithPassword(...)
```

This mapping is not a secret.

Do not hard-code passwords.

---

# Username Normalization

Create one reusable function for login username normalization.

Examples:

```text
"Shreya"  → "shreya"
" shreya " → "shreya"
```

Use the canonical usernames stored in `people.username`.

Do not silently invent complex name transformations that could create collisions.

If names contain spaces or duplicate first names, use an explicitly assigned unique username.

Examples:

```text
shreya
pranav
rahul
aarav
```

`display_name` can still contain the person's normal full/display name.

---

# BENCH PIN / Password

For each user, create a BENCH-specific PIN/password.

Prefer a random credential that is not reused from company systems.

For a simple numeric experience, use a sufficiently long random PIN rather than an easily guessed value.

Do not:

- Use company UID
- Use employee number
- Use birth date
- Use phone number
- Use the same PIN for every user

The admin can communicate each person's BENCH credential directly.

Supabase Auth should perform the actual password verification.

---

# Creating the 10–12 Auth Accounts

This requires Supabase account/dashboard access.

Codex must not request the service-role key for the frontend.

Provide me with clear manual steps for creating the accounts in Supabase Authentication.

For each person:

1. Create an Auth user with the agreed synthetic login email.
2. Assign their app-specific BENCH password/PIN.
3. Ensure the account is usable without requiring access to that synthetic email inbox.
4. Obtain/link the generated `auth.users.id` to the matching `public.people.auth_user_id`.

Store the exact process in project documentation.

If the Supabase dashboard labels differ from expectations, tell me what information is required rather than inventing UI labels.

---

# Linking Auth Users to `people`

Every real BENCH user must have:

```text
auth.users.id
        ↓
people.auth_user_id
```

This mapping is what allows the backend to determine:

```text
Who is logged in?
```

and therefore:

```text
Who owns this booking?
```

Do not determine ownership from a dropdown or arbitrary frontend-provided name.

Before switching the application fully to the Supabase repository, verify every active person who needs access has exactly one auth mapping.

---

# Milestone I — Login Gate

When the application opens:

1. Initialize Supabase Auth.
2. Check the existing session.
3. While session state is being determined, show a small branded loading/splash state.
4. If no valid session exists, show the login screen.
5. If a valid session exists, load the matching `people` record.
6. If the Auth account exists but has no active BENCH `people` mapping, block access and show a useful message.
7. Only then render the booking application.

Avoid briefly flashing the booking UI before the authentication state is known.

---

# Session Persistence

Use Supabase Auth's normal browser session handling.

Expected UX:

```text
Login once
   ↓
Refresh browser
   ↓
Still logged in
```

Do not store the PIN/password in localStorage.

Do not create a separate homemade session token system.

Listen for auth state changes if appropriate so logout/session expiry updates the application cleanly.

---

# Milestone J — Remove the Person-Switching Model

Before login, the application had a top-right person selector because identity was simulated.

Once authentication is active, a user must not be able to impersonate another person simply by choosing another name.

Replace:

```text
Shreya ▼
Pranav
Rahul
...
```

with a logged-in identity control.

For example:

```text
Shreya ▼
  My bookings
  Log out
```

or a simple compact identity display with a Logout action.

Do not let the user switch identity from this control.

---

# Booking Ownership After Login

When Shreya is logged in:

```text
Current Auth user
      ↓
people.auth_user_id
      ↓
Shreya
```

When she creates a booking, the server automatically assigns:

```text
person_id = Shreya
```

The frontend must not send:

```text
book as Pranav
```

as a trusted field.

---

# Cancellation Ownership

The UI should show cancellation actions only for bookings belonging to the logged-in user.

Example:

```text
Booking: APP 10:00–11:00
Owner: Shreya
Logged in: Shreya

Cancel button → visible
```

Versus:

```text
Booking: APP 10:00–11:00
Owner: Pranav
Logged in: Shreya

Cancel button → hidden/disabled
```

However, the backend `cancel_booking` function remains the actual security boundary.

A malicious user manually calling the endpoint must still be unable to cancel another person's booking.

---

# Logout

Add a simple Logout action.

Logout should:

1. Call Supabase Auth sign-out.
2. Clear authenticated person state.
3. Return to the login screen.
4. Not clear unrelated safe UI preferences unless necessary.

Do not delete booking data or browser application settings on logout.

---

# Milestone K — Switch from Mock Repository

Only after:

- Schema is applied
- Seed/reference data exists
- Auth users exist
- `people.auth_user_id` mappings exist
- RLS is configured
- RPC functions work

switch the application from:

```text
MockBookingRepository
```

to:

```text
SupabaseBookingRepository
```

Keep the mock repository available for:

- Unit tests
- Story/demo fixtures
- Isolated frontend development

but it should no longer be the normal runtime source of truth for the real application.

Do not silently fall back to mock data when Supabase fails in the real application.

A backend failure should show an appropriate error state.

---

# Data Loading Behaviour

After login, load:

```text
current person
clusters
bookings for the required date/range
```

The application should continue to behave like the current UI.

When switching cluster/date:

- Query or use already-fetched relevant real booking data.
- Preserve current interactions.
- Keep loading indicators subtle.
- Do not blank the entire application unnecessarily.

---

# Create Booking Flow After Migration

The existing visual flow remains:

```text
Select date
    ↓
Select start time
    ↓
Adjust duration in 30-minute steps
    ↓
Select available cluster
    ↓
Confirm booking
```

On Confirm:

```text
Frontend performs UX validation
        ↓
SupabaseBookingRepository
        ↓
create_booking RPC
        ↓
PostgreSQL exclusion constraint
        ↓
success OR conflict
```

On success:

1. Close/complete the booking sheet.
2. Re-fetch relevant bookings.
3. Update timeline.
4. Show the existing tasteful success message/toast.

On conflict:

1. Re-fetch.
2. Update timeline.
3. Show friendly conflict message.
4. Keep app usable.

---

# Cancel Booking Flow After Migration

```text
User opens own booking
        ↓
Cancel
        ↓
SupabaseBookingRepository
        ↓
cancel_booking RPC
        ↓
PostgreSQL
```

On success:

1. Re-fetch schedule.
2. Remove the cancelled booking from active timeline.
3. Show confirmation.
4. Preserve cancelled record in the database.

---

# Do Not Add Booking Rules Yet

Do not implement arbitrary rules during this phase such as:

```text
Maximum 2 hours
Maximum 2 bookings per day
Only 3 days in advance
Working hours only
```

Those rules are not yet agreed.

Only enforce structural correctness:

- Authenticated person exists
- Cluster exists and is active
- Start/end valid
- 30-minute alignment
- No overlap
- Cancellation ownership

The future booking-rule phase should build on `create_booking()` so rules are enforced server-side, not only in React.

---

# Realtime Is Also Out of Scope

Do not implement Supabase Realtime in this phase.

For now:

- Load real data.
- Refresh after create/cancel.
- Refresh after a concurrency conflict.
- Manual browser refresh must always show the correct database state.

Realtime subscriptions will be added later.

---

# Required Tests — Database / Concurrency

Test at least:

### Adjacent slots

```text
Existing: 10:00–11:00
New:      11:00–12:00
Expected: allowed
```

### Exact overlap

```text
Existing: 10:00–11:00
New:      10:00–11:00
Expected: rejected
```

### Partial overlap at beginning

```text
Existing: 10:00–12:00
New:      09:30–10:30
Expected: rejected
```

### Partial overlap at end

```text
Existing: 10:00–12:00
New:      11:30–12:30
Expected: rejected
```

### New booking contains existing

```text
Existing: 10:00–11:00
New:      09:00–12:00
Expected: rejected
```

### Existing contains new

```text
Existing: 09:00–12:00
New:      10:00–11:00
Expected: rejected
```

### Different cluster

```text
APP:  10:00–11:00
DIAG: 10:00–11:00
Expected: allowed
```

### Cancelled booking

```text
APP 10:00–11:00 → cancelled
New APP 10:00–11:00
Expected: allowed
```

### Simultaneous race

Send two create requests for the same cluster/time as close together as practical.

Expected:

```text
exactly one success
exactly one conflict
```

---

# Required Tests — Authentication

Test:

- Correct username + correct BENCH credential logs in.
- Incorrect credential shows generic login failure.
- Username matching behaves according to normalization rules.
- No session shows login screen.
- Existing session restores after refresh.
- Logout returns to login.
- Logged-in person is loaded from `auth_user_id`.
- Unmapped Auth user cannot access booking UI.
- Inactive person cannot create bookings.
- PIN/password is never stored in localStorage.
- No secret/service-role key is bundled into frontend code.

Avoid overly specific errors such as:

```text
Username exists but password is wrong
```

Prefer a generic message:

> Name or BENCH PIN is incorrect.

---

# Required Tests — Authorization

Test:

- User can create a booking for themselves.
- User cannot choose another `person_id` through API manipulation.
- User can cancel their own confirmed booking.
- User cannot cancel another person's booking.
- Anonymous client cannot create a booking.
- Anonymous client cannot cancel a booking.
- Anonymous client cannot read team schedules if the intended policy is authenticated-only.
- Direct table mutation is blocked if RPC-only mutation is the chosen security design.

---

# Manual Two-User Acceptance Test

After implementation, perform a real multi-user test.

Use:

- Browser window A
- Incognito/private window B

Login as two different BENCH users.

Example:

```text
Window A → Shreya
Window B → Pranav
```

Both select:

```text
APP
10:00–11:00
same date
```

Attempt confirmation nearly simultaneously.

Expected:

```text
one user → Booking confirmed
other user → Conflict message
```

Refresh both windows.

Expected:

```text
both show exactly one booking
same owner
same cluster
same time
```

Then test cancellation ownership.

The non-owner must not be able to cancel it.

---

# Error Handling

Create clear domain/application errors instead of leaking Supabase internals.

Useful categories:

```text
AuthenticationError
UnauthorizedError
BookingConflictError
BackendUnavailableError
ValidationError
```

User-facing messages should remain simple.

Examples:

### Login

> Name or BENCH PIN is incorrect.

### Booking race

> This cluster was just booked for part of that time. Please choose another slot.

### Network failure

> BENCH couldn't reach the booking server. Please try again.

### Unauthorized cancellation

> You can only cancel your own bookings.

Do not show SQL, stack traces, constraint names, or Supabase keys in the UI.

---

# Logging

Development logs may include:

- Operation name
- Error category
- Non-sensitive IDs when useful

Never log:

- Password/PIN
- Supabase access tokens
- Refresh tokens
- Secret/service-role key
- Full credential payloads

---

# Security Requirements

Strict requirements:

- No company UID as password.
- No plaintext credential database.
- No credentials in React source.
- No password in localStorage/sessionStorage.
- No service-role key in Vite environment variables.
- No service-role key in browser network calls.
- No public write access to booking tables.
- Booking ownership determined server-side from Auth identity.
- Cancellation ownership enforced server-side.
- Overlap protection enforced by PostgreSQL.
- RLS enabled.
- Secrets excluded from Git.

Only browser-safe Supabase publishable/anon configuration belongs in the frontend.

---

# Suggested File Organization

Follow the current repository structure rather than forcing this exact layout.

Conceptually:

```text
src/
  auth/
    AuthProvider.tsx
    LoginScreen.tsx
    auth.ts

  repositories/
    BookingRepository.ts
    MockBookingRepository.ts
    SupabaseBookingRepository.ts

  lib/
    supabase.ts

  domain/
    booking.ts
    person.ts
    cluster.ts
    errors.ts

supabase/
  migrations/
    <timestamp>_initial_bench_schema.sql
    <timestamp>_booking_functions_and_security.sql

  seed.sql
```

Reuse existing files where equivalent abstractions already exist.

Do not duplicate the application's current architecture.

---

# Implementation Order for Codex

Follow this order.

## Step 1 — Inspect

- Read project documentation.
- Inspect current types and repositories.
- Inspect current mock data.
- Inspect current Supabase client from Phase 1.
- State a concise plan.

## Step 2 — Create migration SQL

Create:

- `people`
- `clusters`
- `bookings`
- indexes
- constraints
- overlap exclusion constraint
- RLS
- secure RPC functions
- grants

Do not apply insecure temporary policies.

## Step 3 — Create seed/reference data

Prepare:

- Current people
- Current clusters

Handle demo bookings carefully as described above.

## Step 4 — Pause for manual Supabase application if required

If migrations must be pasted/applied through Supabase dashboard:

- Tell me exactly which SQL file to run.
- Wait for confirmation if execution cannot be performed from the repository.

## Step 5 — Add authentication

- Create auth integration.
- Build minimal login screen.
- Restore session on reload.
- Load current person.
- Add logout.
- Remove person switching.

If manual creation of Auth users is required, provide the account mapping plan and pause as needed.

## Step 6 — Implement Supabase repository

- Preserve repository interface.
- Load real people/clusters/bookings.
- Create through RPC.
- Cancel through RPC.
- Map errors.

## Step 7 — Switch runtime data source

Use Supabase repository for the actual application.

Keep mock repository only for tests/dev fixtures.

## Step 8 — Verify UI

Ensure existing responsive booking UI still works.

Do not redesign it.

## Step 9 — Test

Run:

- lint
- type-check
- unit tests
- new repository/domain tests
- production build

Also provide the manual two-user concurrency test procedure.

## Step 10 — Stop

Do not start booking rules.

Do not start Realtime.

Do not start deployment work.

---

# Acceptance Criteria

Phase 2 is complete only when all of the following are true:

1. `people`, `clusters`, and `bookings` exist in PostgreSQL.
2. Database schema is stored in version-controlled migration SQL.
3. Existing reference people and cluster data are represented in PostgreSQL.
4. Active bookings are read from PostgreSQL.
5. New bookings are written to PostgreSQL.
6. Cancellation updates PostgreSQL rather than deleting mock state.
7. PostgreSQL prevents overlapping confirmed bookings for the same cluster.
8. Adjacent bookings remain allowed.
9. Cancelled bookings no longer block the slot.
10. Concurrency conflict is converted into a friendly UI error.
11. BENCH has a simple login screen.
12. Login uses Supabase Auth.
13. User-facing login remains name/username + BENCH-specific PIN/password.
14. Company UID is not used as the password.
15. Password/PIN is not stored in `people` or frontend source.
16. Session survives browser refresh.
17. Person identity comes from the authenticated account.
18. The old user-switch dropdown no longer permits impersonation.
19. New bookings are automatically owned by the logged-in person.
20. Users can cancel their own bookings.
21. Users cannot cancel another person's booking.
22. Anonymous users cannot mutate booking data.
23. RLS/security policies are enabled.
24. No service-role secret exists in frontend code or Vite client config.
25. Existing mobile and desktop booking UX remains intact.
26. Mock repository is no longer the normal runtime source of truth.
27. Lint succeeds.
28. Type-check succeeds.
29. Tests succeed.
30. Production build succeeds.
31. Codex provides clear manual instructions for a two-user race test.
32. Codex stops at the end of Phase 2.

---

# Final Instruction to Codex

This phase changes the application from a prototype into a real shared multi-user booking system.

Prioritize in this order:

1. **Data integrity**
2. **Concurrency correctness**
3. **Authentication/authorization**
4. **Preserving the existing UI**
5. **Clear error handling**
6. **Maintainable code**

Do not optimize for extra features.

Do not add booking policy rules that have not yet been decided.

Before modifying files, explain the planned changes and identify any manual Supabase dashboard actions I must perform.

After implementation, summarize:

- SQL migrations created
- Tables created
- Security/RLS model
- RPC functions
- Seed data
- Auth account setup required/performed
- Repository changes
- UI changes required for login
- Tests run
- Remaining manual steps

Then stop and wait for the next phase.
