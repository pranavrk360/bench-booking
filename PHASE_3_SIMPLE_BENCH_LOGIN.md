# Phase 3 — Simple BENCH Login

## Goal

Add a very simple login experience to BENCH now that the real backend and PostgreSQL booking flow exist.

The login should remain deliberately small and practical because BENCH is only used by a known team of approximately 10–12 people.

When the website opens, the user should see:

```text
┌───────────────────────────────┐
│          Welcome to BENCH     │
│                               │
│  Username                     │
│  [ Shreya                  ]  │
│                               │
│  PIN                          │
│  [ ••••••                  ]  │
│                               │
│        [ Enter BENCH ]        │
└───────────────────────────────┘
```

After successful login, the existing BENCH booking application should open normally.

This phase should focus only on authentication, session handling, and binding the logged-in person to the existing booking system.

---

# Important Phase Separation

This Phase 3 supersedes the login-related work that may have been mentioned in earlier Phase 2 planning.

Assume Phase 2 has already established:

- Supabase project
- PostgreSQL tables
- `people`
- `clusters`
- `bookings`
- Real booking reads/writes
- Database-level overlap protection
- Supabase-backed booking repository
- Secure booking/cancellation backend functions

Phase 3 should now add login on top of that existing backend.

Do not redo Phase 2 architecture unnecessarily.

---

# Product Context

BENCH is a small internal cluster-booking application.

Expected users:

```text
Approximately 10–12 known team members
```

There is no public registration.

There is no need for:

- Signup
- Self-registration
- Google login
- Microsoft login
- Social login
- Forgot-password workflow
- Email verification UI
- Public account creation
- Complex role management
- Enterprise identity management

Accounts will be created manually.

The user-facing experience should remain:

```text
Username + BENCH PIN
```

---

# Important Security Decision

Do **not** use the employee/company UID as the BENCH password.

A company UID is an identifier, not a strong secret.

Instead, give every user an app-specific BENCH PIN/password.

Examples:

```text
Username: shreya
BENCH PIN: <unique app-specific credential>

Username: pranav
BENCH PIN: <unique app-specific credential>
```

Do not use:

- Employee UID
- Employee number
- Date of birth
- Phone number
- Same PIN for everyone
- Easily guessable sequential PINs

---

# Credential Storage

Do not store PINs/passwords in:

- React source code
- JSON files
- `people` table
- `.env`
- localStorage
- sessionStorage
- Plaintext database columns

Use Supabase Auth to store and verify credentials.

The frontend must never know the stored password value.

---

# Authentication Model

The visible login remains username-based.

Supabase Auth internally expects an email/password-style identity.

Use a deterministic internal email mapping.

Example:

```text
Visible username:
shreya

Internal Supabase Auth email:
shreya@bench.local
```

Another example:

```text
Visible username:
pranav

Internal Supabase Auth email:
pranav@bench.local
```

The synthetic email is an implementation detail.

It should never be shown in the normal BENCH UI.

---

# Username Normalization

Create one reusable normalization function.

Example:

```text
"Shreya"    → "shreya"
" shreya "  → "shreya"
"SHREYA"    → "shreya"
```

Keep normalization simple.

Do not introduce complex transformations that could create collisions.

If two people have the same first name, assign explicit unique usernames.

Examples:

```text
shreya
pranav
rahul
aarav
```

The `display_name` stored in `people` can still contain the person's normal name.

---

# Existing `people` Mapping

Each BENCH user should already have or receive:

```text
people.id
people.username
people.display_name
people.auth_user_id
people.active
```

The critical mapping is:

```text
Supabase auth.users.id
        ↓
public.people.auth_user_id
```

This mapping allows BENCH to know:

```text
Who is currently logged in?
```

Do not trust a frontend dropdown or manually supplied name for identity after Phase 3.

---

# Manual User Creation

There are only about 10–12 users, so create accounts manually.

For each person:

1. Choose the BENCH username.
2. Create the corresponding synthetic email.
3. Create a unique BENCH PIN/password.
4. Create the user in Supabase Auth.
5. Obtain the generated `auth.users.id`.
6. Update the matching `public.people.auth_user_id`.
7. Confirm the person is active.

Example mapping:

```text
public.people

display_name | username | auth_user_id
-------------|----------|-------------
Shreya       | shreya   | <uuid>
Pranav       | pranav   | <uuid>
Rahul        | rahul    | <uuid>
```

Codex must provide clear manual Supabase dashboard instructions when required.

Do not ask me to place a `service_role` key in frontend code.

---

# Login Screen

When BENCH opens and no valid session exists, render a dedicated login screen.

## Suggested Design

```text
                 BENCH
            Cluster booking

           Welcome to BENCH

Username
┌────────────────────────────┐
│ Shreya                     │
└────────────────────────────┘

BENCH PIN
┌────────────────────────────┐
│ ••••••••                   │
└────────────────────────────┘

┌────────────────────────────┐
│        Enter BENCH         │
└────────────────────────────┘
```

Keep it consistent with the existing BENCH visual language:

- Warm off-white background
- Deep green primary colour
- Strong typography
- Rounded fields
- Rounded primary button
- Subtle shadow
- Small BENCH logo
- Clean spacing
- Mobile-first
- No unnecessary marketing copy

Do not make it look like an enterprise SSO portal.

---

# Login Form Fields

## Username

Label:

```text
Username
```

or, if visually preferred:

```text
Your name
```

Recommended placeholder:

```text
Enter your username
```

Requirements:

- Trim whitespace.
- Normalize case.
- Do not autocomplete another person's identity incorrectly.
- Support keyboard submission.

---

## PIN

Label:

```text
BENCH PIN
```

Input type:

```text
password
```

Requirements:

- Hide entered characters.
- Support a show/hide PIN button if implemented cleanly.
- Never log the PIN.
- Never persist the PIN.
- Clear the PIN after failed login.
- Support Enter-key submission.

---

# Enter BENCH Button

Text:

```text
Enter BENCH
```

Behaviour:

- Disabled while required fields are empty.
- Shows a small loading state while authenticating.
- Prevent duplicate login submissions.
- Keeps layout stable while loading.

---

# Login Request

Conceptually:

```text
username
   ↓
normalize username
   ↓
derive synthetic email
   ↓
supabase.auth.signInWithPassword(...)
```

Example:

```ts
const username = normalizeUsername(inputUsername)
const internalEmail = `${username}@bench.local`

await supabase.auth.signInWithPassword({
  email: internalEmail,
  password: pin,
})
```

Do not hard-code credentials.

---

# Generic Login Error

Do not reveal whether:

- Username exists
- Password is incorrect
- Account is inactive
- Synthetic email exists

Show one generic message for credential failure:

```text
Name or BENCH PIN is incorrect.
```

This is preferable to messages such as:

```text
User exists but password is wrong.
```

---

# Authenticated Person Resolution

Successful Supabase Auth login is not enough by itself.

After login:

1. Get the authenticated Supabase user.
2. Read `auth.uid()`.
3. Find the matching `public.people` record through `auth_user_id`.
4. Verify the person is active.
5. Store the resulting BENCH person in application auth state.
6. Only then render the booking application.

Conceptually:

```text
Supabase Auth session
       ↓
auth user UUID
       ↓
people.auth_user_id
       ↓
BENCH person
```

---

# Unmapped Auth User

If Supabase authentication succeeds but no BENCH person record is mapped:

Do not open the booking application.

Show:

```text
Your BENCH account is not configured yet.
Please contact the BENCH administrator.
```

Do not expose database details.

---

# Inactive User

If:

```text
people.active = false
```

do not allow access.

Show a simple message such as:

```text
Your BENCH access is currently disabled.
```

---

# Authentication Gate

When the website starts:

```text
App loads
   ↓
Check existing Supabase session
   ↓
Loading/auth bootstrap state
   ↓
┌──────────────────────────────┐
│ Valid session?               │
└──────────────────────────────┘
       │                 │
      YES               NO
       │                 │
Load person           Login screen
       │
Booking app
```

Do not briefly show the booking application before the auth check finishes.

---

# Initial Loading State

While checking session state, show a small branded loading screen.

Example:

```text
BENCH
Loading your workspace...
```

Do not show:

- Blank white page
- Full booking UI
- Flash of login screen followed by booking page

Keep the transition smooth.

---

# Session Persistence

Use Supabase Auth session persistence.

Expected behaviour:

```text
User logs in
   ↓
Uses BENCH
   ↓
Refreshes page
   ↓
Still logged in
```

Do not create a custom session system.

Do not store the PIN.

Do not create your own authentication token.

Use Supabase Auth's existing browser session handling.

---

# Auth State Provider

Create or reuse a centralized authentication context/provider.

Conceptual structure:

```text
AuthProvider
   │
   ├── session
   ├── currentPerson
   ├── loading
   ├── login()
   └── logout()
```

Potential state:

```ts
type AuthState = {
  session: Session | null
  currentPerson: Person | null
  loading: boolean
}
```

Adapt to the existing project architecture.

Do not scatter auth state across multiple UI components.

---

# Login Method

Expose an application-level function such as:

```ts
login(username, pin)
```

Responsibilities:

1. Normalize username.
2. Derive internal auth email.
3. Authenticate through Supabase.
4. Load mapped `people` record.
5. Validate `active`.
6. Update centralized auth state.
7. Return a clean domain result/error.

---

# Logout

Add a Logout action.

Behaviour:

```text
User chooses Logout
   ↓
supabase.auth.signOut()
   ↓
Clear currentPerson
   ↓
Return to login screen
```

Do not clear unrelated safe preferences unnecessarily.

For example:

- Selected theme may remain
- PWA installation remains
- Non-sensitive UI settings may remain

---

# Replace Person Selector

Before login, BENCH used a person dropdown to simulate identity.

After Phase 3, users must not be able to impersonate someone else by changing the dropdown.

Replace:

```text
Shreya ▼
Pranav
Rahul
Aarav
```

with an authenticated identity control.

Example:

```text
Shreya ▼
────────────
My bookings
Log out
```

or:

```text
Shreya
[ Log out ]
```

Do not include other people's names as selectable identities.

---

# Booking Ownership

After login, booking ownership must come from authentication.

When Shreya is logged in:

```text
Supabase Auth user
       ↓
people.auth_user_id
       ↓
Shreya
       ↓
New booking owner = Shreya
```

Do not allow the booking form to choose another person.

Remove any user selector from the booking modal/sheet if one still exists.

The UI may display:

```text
Booking as
Shreya
```

but it should be read-only.

---

# Booking Sheet Change

Current booking UI may include:

```text
BOOKING AS
[ Shreya ▼ ]
```

Change this to a non-editable identity display.

For example:

```text
BOOKING AS
Shreya
```

or:

```text
Booking as Shreya
```

No dropdown.

---

# Cancellation Ownership

When a booking is opened:

If:

```text
booking.person_id === currentPerson.id
```

show:

```text
Cancel booking
```

Otherwise:

- Do not show a destructive cancellation action.
- Show booking details only.

Remember:

Frontend visibility is only UX.

The backend from Phase 2 must remain the real authorization boundary.

---

# Login UI Responsive Behaviour

## Desktop

Use a centered login card.

Suggested width:

```text
approximately 380–440 px
```

The card should not become excessively wide.

---

## Mobile

Use nearly full available width.

Maintain:

- Comfortable side margins
- Large touch targets
- No unnecessary scrolling
- Keyboard-friendly spacing

When the mobile keyboard opens:

- Login button should remain reachable.
- Inputs should not be hidden behind the keyboard.
- Avoid fixed vertical positioning that breaks on short screens.

---

# Accessibility

Login must support:

- Proper `<label>` elements
- Keyboard navigation
- Visible focus states
- Enter-to-submit
- Accessible password visibility control if used
- Sufficient contrast
- Loading state announcement
- Error message association with the form
- Minimum touch-target sizing

Do not use placeholders as the only labels.

---

# Error States

Create clean application-level auth errors.

Possible internal categories:

```text
InvalidCredentialsError
AccountNotConfiguredError
InactiveUserError
AuthUnavailableError
```

User-facing messages:

### Invalid credentials

```text
Name or BENCH PIN is incorrect.
```

### Account not mapped

```text
Your BENCH account is not configured yet.
```

### Disabled account

```text
Your BENCH access is currently disabled.
```

### Network/backend unavailable

```text
BENCH couldn't sign you in right now. Please try again.
```

Do not display raw Supabase exceptions.

---

# Loading States

Provide loading feedback for:

## App startup

```text
Loading BENCH...
```

## Login

Button becomes something like:

```text
Entering BENCH...
```

and is temporarily disabled.

## Logout

A subtle loading state is sufficient.

---

# Security Requirements

Strict requirements:

- No employee/company UID as password.
- No plaintext PIN storage.
- No password/PIN in React source.
- No PIN in localStorage.
- No PIN in sessionStorage.
- No PIN in query parameters.
- No PIN in logs.
- No Supabase service-role key in the frontend.
- No authentication based purely on frontend state.
- Current person must be resolved from authenticated Supabase identity.
- Inactive/unmapped users must be blocked.
- Booking ownership must come from authenticated identity.

---

# Supabase Auth Configuration

Codex should inspect current Supabase Auth settings and tell me which manual configuration is necessary.

Because synthetic internal emails are being used, ensure the manually created users can sign in without requiring access to a real inbox.

Do not weaken production security settings broadly.

The expected model is:

```text
Admin manually creates known BENCH accounts
        ↓
User receives username + BENCH PIN
        ↓
No public signup
```

If public signup is currently enabled and not needed, document how to disable it.

---

# Manual Account Setup Documentation

Create a project document such as:

```text
docs/BENCH_USER_SETUP.md
```

It should explain how the BENCH administrator adds a new user.

Example process:

```text
1. Add person to public.people
2. Choose unique username
3. Create synthetic auth email
4. Generate BENCH-specific PIN/password
5. Create Supabase Auth user
6. Copy auth user UUID
7. Link people.auth_user_id
8. Verify people.active = true
9. Give username + BENCH PIN to the user
```

Also document how to disable a user:

```text
people.active = false
```

and, if appropriate, disable/remove the corresponding Auth account.

Do not put actual user PINs in the documentation.

---

# Testing

Add or update tests for:

## Username normalization

```text
"Shreya" → "shreya"
" SHREYA " → "shreya"
```

## Login form

- Username required
- PIN required
- Button disabled while empty
- Loading state prevents duplicate submission
- Invalid login shows generic error
- PIN is cleared after failed login if appropriate

## Auth bootstrap

- No session → login screen
- Valid session → booking app
- Session + mapped person → access
- Session + unmapped person → blocked
- Session + inactive person → blocked

## Session persistence

- Login succeeds
- App reload restores authenticated user

## Logout

- Logout clears app auth state
- Login screen appears again

## Identity

- Old person-switch dropdown is removed
- Booking sheet shows logged-in person read-only
- User cannot select another person's identity

## Ownership UI

- Own booking shows Cancel
- Other person's booking does not show Cancel

---

# Manual Acceptance Test

Perform this manually after implementation.

## User A

Open normal browser.

Login:

```text
Shreya
<Shreya's BENCH PIN>
```

Expected:

- Booking app opens.
- Header shows Shreya.
- Booking dialog says booking as Shreya.
- No person-switching dropdown exists.

Refresh.

Expected:

- Still logged in.

---

## User B

Open Incognito/private window.

Login:

```text
Pranav
<Pranav's BENCH PIN>
```

Expected:

- Separate authenticated session.
- Header shows Pranav.
- Booking dialog says booking as Pranav.

---

## Ownership Test

Shreya creates a booking.

In Pranav's browser:

- Booking is visible.
- Pranav cannot cancel it.

In Shreya's browser:

- Cancel action is available.

---

## Logout Test

Logout from Shreya's browser.

Expected:

```text
Welcome to BENCH
Username
PIN
Enter BENCH
```

Refresh again.

Expected:

- Remains logged out.

---

# Files Likely to Change

Follow the existing project structure.

Typical changes may include:

```text
src/auth/AuthProvider.tsx
src/auth/LoginScreen.tsx
src/auth/auth.ts
src/lib/supabase.ts
src/App.tsx
src/components/Header.tsx
src/components/BookingSheet.tsx
src/components/BookingDetails.tsx
src/domain/errors.ts
docs/BENCH_USER_SETUP.md
```

Do not create duplicate abstractions if equivalent files already exist.

---

# Explicitly Out of Scope

Do **not** add during Phase 3:

- Booking limits
- Maximum booking duration rule
- Daily quota
- Advance-booking rule
- Priority rules
- Realtime subscriptions
- Admin dashboard
- Password-reset UI
- Public signup
- Company SSO
- Microsoft Entra integration
- Google login
- Notifications
- Analytics
- Deployment changes unless required for authentication testing

---

# Acceptance Criteria

Phase 3 is complete when:

1. Opening BENCH without a session shows the login screen.
2. Login screen matches the simple BENCH design.
3. User enters username + BENCH PIN.
4. Supabase Auth performs credential validation.
5. No plaintext credential store exists.
6. Company UID is not used as password.
7. Successful login resolves the matching `people` row.
8. Unmapped Auth users are blocked.
9. Inactive people are blocked.
10. Existing session survives refresh.
11. Logged-in person's name appears in the application header.
12. Old person-switch functionality is removed.
13. Booking UI displays logged-in person as read-only.
14. New booking ownership comes from authentication.
15. Users see cancellation controls only for their own bookings.
16. Logout works.
17. Logout returns to login screen.
18. PIN/password is never persisted in frontend storage.
19. No service-role key is present in frontend code.
20. Mobile login UI works cleanly.
21. Desktop login UI works cleanly.
22. Keyboard login works.
23. Friendly errors are shown.
24. Existing booking/timeline behaviour remains intact.
25. Lint succeeds.
26. Type-check succeeds.
27. Tests succeed.
28. Production build succeeds.
29. `BENCH_USER_SETUP.md` documents manual user creation.
30. Codex stops after Phase 3.

---

# Instructions for Codex

Before editing:

1. Read `AGENTS.md`.
2. Read `PROJECT_BRIEF.md`.
3. Read Phase 1 and Phase 2 documentation.
4. Inspect the existing Supabase integration.
5. Inspect the `people` table/model.
6. Inspect current booking ownership logic.
7. Inspect the existing top-right person selector.
8. Inspect the booking sheet's “Booking as” control.
9. State a concise implementation plan.
10. Identify any manual Supabase Auth configuration I must perform.

Then implement Phase 3 only.

Do not start booking rules.

Do not start Realtime.

Do not redesign the existing booking experience beyond the identity/login changes described here.

After implementation:

1. Run lint.
2. Run type-check.
3. Run tests.
4. Run production build.
5. Summarize changed files.
6. Explain manual account-creation steps.
7. Provide the two-user acceptance-test procedure.
8. Confirm that passwords/PINs are not stored in application data.
9. Stop after Phase 3.
