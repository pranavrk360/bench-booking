# Phase 5 — Booking Rules, Dynamic Booking Window, and Shared Booking Notes

## Goal

Add the first agreed BENCH business rules and improve collaboration around each booking.

This phase adds three features:

1. **Maximum 3-hour duration per booking**
2. **Dynamic booking-window expansion on Fridays**
3. **Shared booking notes/comments that can be added during booking and updated later**

The existing booking, authentication, PostgreSQL, concurrency, ownership, cancellation, and responsive UI behaviour must remain intact.

---

## Rule 1 — Maximum 3 Hours Per Booking

A single booking may be a maximum of:

```text
3 hours
```

Since BENCH uses 30-minute slots, the maximum booking length is:

```text
6 × 30-minute slots
```

A person who needs the cluster for longer must create another booking.

Example:

```text
Need cluster for 6 hours

Booking 1:
09:00–12:00

Booking 2:
12:00–15:00
```

This is valid.

Do **not** interpret the rule as “maximum 3 hours per person per day.”

The rule is:

> Maximum 3 hours per individual booking.

Therefore, the same person may create multiple bookings, including adjacent bookings, provided each booking individually remains within the 3-hour maximum and all other booking rules are satisfied.

### UI behaviour

Keep the existing 30-minute duration stepper.

When duration reaches:

```text
3 hr
```

disable the `+` button.

Suggested helper text:

```text
Maximum 3 hours per booking.
Need more time? Create another booking after this one.
```

### Backend enforcement

The existing `create_booking()` RPC must reject any booking longer than 3 hours.

Frontend validation is only for UX. PostgreSQL/RPC remains the final authority.

A manipulated browser request must not be able to create:

```text
09:00–13:00
```

as one booking.

Suggested user-facing error:

```text
A booking can be up to 3 hours. Create another booking if you need more time.
```

Adjacent follow-up bookings such as:

```text
09:00–12:00
12:00–15:00
```

must remain allowed.

---

## Rule 2 — Dynamic Booking Window on Friday

The booking UI currently exposes a four-day booking window.

This generally works, but Friday creates an edge case.

If today is Friday, a normal four-calendar-day window becomes:

```text
Friday
Saturday
Sunday
Monday
```

Saturday and Sunday are normally non-working days, but they must remain bookable because occasional weekend work may happen.

Therefore:

- Do **not** hide Saturday.
- Do **not** hide Sunday.
- Do **not** disable weekends.
- Do **not** treat weekends as holidays.

### Agreed Friday rule

When today is Friday, expand the visible booking window from:

```text
4 calendar days
```

to:

```text
6 calendar days
```

So Friday should show:

```text
Friday
Saturday
Sunday
Monday
Tuesday
Wednesday
```

This preserves weekend booking while exposing enough upcoming workdays.

### Normal days

For now, preserve the existing four-day window on non-Friday days.

Examples:

```text
Monday    → Mon Tue Wed Thu
Tuesday   → Tue Wed Thu Fri
Wednesday → Wed Thu Fri Sat
Thursday  → Thu Fri Sat Sun
Saturday  → Sat Sun Mon Tue
Sunday    → Sun Mon Tue Wed
```

### Implementation

Create or update a reusable date-window utility such as:

```ts
getBookableDates(today)
```

Behaviour:

```text
if today is Friday:
    return 6 calendar dates

otherwise:
    return 4 calendar dates
```

Use the BENCH application timezone when determining the day of week.

The current date-chip UI should remain horizontally scrollable on mobile.

---

## Rule 3 — Shared Booking Notes / Comments

Every booking should support a small shared note.

This allows useful technical context such as:

```text
SW 24.08 flashed
```

```text
Cluster is resetting intermittently
```

```text
Working on startup issue
```

```text
Testing DIAG DID response
```

```text
Do not reflash until 15:00
```

```text
Current SW: build 271
```

The note is visible to all authenticated BENCH users who can see the booking.

This is not intended to become a chat application. Keep it lightweight.

### Note during booking creation

Add an optional field inside the booking sheet.

Suggested label:

```text
Booking note
```

Suggested placeholder:

```text
Optional — SW version, issue being tested, cluster status...
```

A user must still be able to create a booking without entering a note.

### Note after booking creation

The booking owner must be able to add or update the note after the booking has already been created.

Example:

```text
Initial booking:
09:00–12:00
APP
No note
```

At 10:15 the user discovers:

```text
Cluster keeps resetting after wakeup
```

The owner should be able to open the booking details and add or update the note.

The updated note should then be visible to the rest of the team.

### Who can edit?

For the initial version:

```text
All authenticated users → can VIEW the note
Booking owner            → can ADD or EDIT the note
Other users              → read-only
```

Do not allow another user to overwrite the owner's note.

### Booking details UI

When opening an existing booking, show:

```text
APP
09:00–12:00
Booked by Shreya

Note
Testing startup reset on build 271.
Cluster currently resets after wakeup.
```

If the current user owns the booking:

```text
[ Edit note ]
[ Cancel booking ]
```

If another user opens it, show the note read-only.

### Note editing UX

Keep editing simple:

```text
Booking details
        ↓
Edit note
        ↓
Textarea becomes editable
        ↓
[ Save note ]
```

After saving:

- Persist to PostgreSQL
- Refresh/update booking details
- Show a small success toast

Example:

```text
Note updated.
```

---

## Database Design for Notes

Prefer a simple nullable note field on `bookings`.

Conceptually:

```sql
alter table public.bookings
add column note text;
```

A dedicated threaded-comments table is not required yet because the current requirement is one shared editable booking note.

### Note length

Recommended maximum:

```text
500 characters
```

Enforce this in both UI and backend.

A character counter may appear as the user approaches the limit.

### Secure note update

Do not allow unrestricted direct browser updates to `bookings`.

Create an approved server-side function such as:

```text
update_booking_note(
    p_booking_id,
    p_note
)
```

The function must:

1. Require authentication.
2. Resolve the current person through `auth.uid()`.
3. Find the booking.
4. Verify the booking belongs to the current person.
5. Reject unauthorized users.
6. Validate note length.
7. Update the note.
8. Return the updated booking.

Do not accept a frontend-supplied `person_id` as proof of ownership.

### Note normalization

Before storing:

- Trim leading/trailing whitespace.
- Empty or whitespace-only input may become `NULL`.
- Preserve normal line breaks.
- Render as plain text.
- Do not use unsafe HTML rendering.

### Cancelled bookings

If a booking is cancelled:

- Preserve the note in PostgreSQL.
- Preserve booking history.
- Do not erase the note.

---

## Timeline Presentation

Do not overcrowd the main timeline with full notes.

The booking bar should remain primarily:

```text
Shreya
09:00–12:00
```

If a booking has a note, add a subtle note indicator:

```text
Shreya  📝
09:00–12:00
```

Clicking the booking opens the full details.

Do not rely only on the icon; add an accessible label such as:

```text
Booking has a note
```

---

## Backend Rules Summary

`create_booking()` should now enforce:

```text
Authenticated user
        +
Mapped active BENCH person
        +
Active cluster
        +
Valid booking time
        +
30-minute alignment
        +
Duration >= 30 minutes
        +
Duration <= 3 hours
        +
No cluster overlap
        +
Optional note <= 500 characters
```

Keep existing concurrency protection unchanged.

---

## Frontend Rules Summary

Booking sheet:

```text
Start time
Duration stepper
Maximum 3 hours
Cluster availability
Optional booking note
Booking summary
Confirm booking
```

Booking details:

```text
Owner
Cluster
Date
Time
Duration
Note

Owner:
    Edit note
    Cancel booking

Other user:
    View only
```

---

## Migration Requirements

Create a new migration.

Do not edit previously applied migrations in place.

Conceptually:

```text
supabase/migrations/
  <new timestamp>_booking_rules_and_notes.sql
```

It should include:

- `bookings.note`
- Note length constraint where appropriate
- Updated `create_booking()` validation
- Updated/compatible function signature if note is accepted at creation
- `update_booking_note()` RPC
- Correct grants
- Ownership validation
- Existing RLS compatibility

Preserve:

- Existing bookings
- Existing cancellation state
- Existing overlap constraint
- Existing Auth mappings

Existing rows should simply receive:

```text
note = NULL
```

Do not drop or recreate `bookings`.

---

## Repository Changes

Extend the existing Supabase repository rather than bypassing it.

Possible additions:

```ts
createBooking({
  clusterId,
  startAt,
  endAt,
  note
})

updateBookingNote(
  bookingId,
  note
)
```

Adapt these signatures to the existing repository architecture.

Do not place raw Supabase calls directly inside UI components.

---

## Error Handling

Add friendly errors.

### Duration

```text
A booking can be up to 3 hours. Create another booking if you need more time.
```

### Note too long

```text
Keep the booking note under 500 characters.
```

### Unauthorized note edit

```text
Only the person who booked this slot can edit its note.
```

### Backend failure

```text
BENCH couldn't update the note. Please try again.
```

Do not expose SQL errors.

---

## Tests — Maximum Duration

Add tests for:

### Allowed

```text
30 min
1 hr
2 hr 30 min
3 hr
```

### Rejected

```text
3 hr 30 min
4 hr
6 hr
```

### Sequential bookings

```text
09:00–12:00
12:00–15:00

Expected:
Allowed as two separate bookings
```

### Stepper

```text
At 2 hr 30 min:
+ → 3 hr

At 3 hr:
+ disabled
```

---

## Tests — Friday Booking Window

### Friday

Expected:

```text
6 dates
Fri
Sat
Sun
Mon
Tue
Wed
```

### Monday

Expected:

```text
4 dates
Mon
Tue
Wed
Thu
```

### Saturday

Expected:

```text
4 dates
Sat
Sun
Mon
Tue
```

### Sunday

Expected:

```text
4 dates
Sun
Mon
Tue
Wed
```

Also verify:

- Weekend dates remain selectable.
- Tuesday and Wednesday remain bookable in the Friday-expanded window.
- Day calculations use BENCH local timezone.

---

## Tests — Booking Notes

Test:

- Booking can be created with no note.
- Booking can be created with a note.
- Note is returned when loading bookings.
- Owner can add note after creation.
- Owner can edit existing note.
- Non-owner cannot modify note.
- Whitespace-only note becomes empty/null.
- Note over 500 characters is rejected.
- Note renders as plain text.
- Cancelled booking preserves note.
- Note indicator appears for bookings with a note.
- Booking details display the full note.

---

## Explicitly Out of Scope

Do not add yet unless separately requested:

- Threaded comments
- Multiple comments per booking
- Replies
- Mentions
- Reactions
- Attachments
- Screenshots
- Log files
- Admin comment moderation
- Weekend blocking
- Holiday calendar
- Company calendar integration
- Per-day booking quota
- Per-user daily hour limit
- Restriction against sequential bookings
- Automatic extension of one booking
- Recurring bookings

---

## Acceptance Criteria

This phase is complete when:

1. One booking cannot exceed 3 hours.
2. 3-hour bookings remain valid.
3. 3.5-hour bookings are rejected by the backend.
4. Users may create another adjacent booking after the first one.
5. Frontend duration stepper stops at 3 hours.
6. Friday displays six calendar dates.
7. Friday window includes Saturday, Sunday, Monday, Tuesday, and Wednesday.
8. Other days keep the current four-day window.
9. Weekend dates remain bookable.
10. Booking creation includes an optional note field.
11. A booking can be created without a note.
12. A booking can be created with a note.
13. Booking notes are stored in PostgreSQL.
14. Notes are visible to authenticated team members.
15. Booking owner can add a note after booking creation.
16. Booking owner can edit the note.
17. Other users cannot edit the note.
18. Notes are limited to 500 characters.
19. Notes are rendered safely as plain text.
20. Booking timeline shows a subtle note indicator.
21. Booking details show the full note.
22. Existing booking/cancellation behaviour still works.
23. Existing overlap/concurrency protection still works.
24. Existing authentication and RLS remain intact.
25. Existing mobile layout remains intact.
26. Existing desktop layout remains intact.
27. Lint succeeds.
28. Type-check succeeds.
29. Tests succeed.
30. Production build succeeds.

---

## Instructions for Codex

Before editing:

1. Read `AGENTS.md`.
2. Read `PROJECT_BRIEF.md`.
3. Read the existing Supabase/PostgreSQL migration files.
4. Read the current booking RPC implementation.
5. Inspect the current date-window utility.
6. Inspect the current duration-stepper logic.
7. Inspect booking details and booking-sheet components.
8. Inspect the current repository interface.
9. State a concise implementation plan.
10. Identify the new migration that will be required.

Then implement only the rules described in this document.

Do not redesign the existing BENCH application.

Preserve the current visual language and interactions.

After implementation:

1. Run lint.
2. Run type-check.
3. Run all tests.
4. Run production build.
5. Summarize changed files.
6. Summarize SQL migration changes.
7. Confirm the 3-hour maximum is enforced server-side.
8. Confirm Friday produces a six-day date window.
9. Confirm weekends remain bookable.
10. Confirm note ownership is enforced server-side.
11. Stop after this phase.
