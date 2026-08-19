Redesign the current BENCH prototype into a utility-first cluster booking
interface.

Read AGENTS.md and PROJECT_BRIEF.md before making changes. Inspect the current
implementation and preserve the existing React, TypeScript, styling, and mock
repository architecture wherever practical.

Do not connect Supabase yet. Continue using mock data.

PRODUCT DIRECTION

The current interface is visually polished, but it looks too much like a
marketing landing page. This application is a small internal utility for about
20 people. Its main purpose is to let someone immediately see who has booked a
cluster and reserve an available time.

The redesign should be simple, beautiful, interactive, and no-nonsense.

The live cluster schedule must become the primary content of the page.

MAIN PAGE

Create one primary booking screen with the following structure:

1. Compact header

- BENCH logo and subtitle on the left.
- Current-person selector on the right.
- Remember the selected person in localStorage.
- Remove the Overview/Schedule navigation if it no longer provides useful
  separation.
- Avoid large empty header areas.

2. Compact booking introduction

Show a concise title:

“Book a cluster.”

Optionally include a short supporting sentence, but do not use an oversized
marketing hero.

Include a prominent “Book a cluster” button.

The booking schedule should remain visible above the fold on a normal laptop.

3. Cluster selector

Create an attractive segmented control or horizontally scrollable chip selector
containing:

- APP
- DIAG
- COMM
- HMI
- OPEN HARDWARE

The selected cluster must be visually obvious.

Switching clusters must update the timeline without leaving the page.

Keep the selected date when changing clusters.

4. Date selector

Create a horizontally scrollable date strip containing:

- Today
- Tomorrow
- The next several calendar dates

Each option should show useful information such as weekday and date.

Keep the selected cluster when changing dates.

5. Live 24-hour timeline

Display the selected cluster’s schedule for the selected day.

Requirements:

- Represent the entire day from 00:00 to 24:00.
- Split the day into 30-minute intervals.
- There are therefore 48 slots.
- Do not squeeze all 48 slots into the viewport.
- Make the timeline horizontally scrollable.
- Give each half-hour slot enough width for readable labels and touch input.
- Automatically scroll near the current time when Today is opened.
- Add a “Now” control to return to the current time.
- Add subtle scroll snapping.
- Show hour labels clearly and half-hour markers more subtly.
- Show a vertical current-time indicator when viewing Today.
- Keep the time labels visible while scrolling where practical.

Render each booking as one continuous bar spanning its start and end slots.

Each booking bar must show:

- Person name
- Start and end time when space permits

Use a stable colour for each person. The same person should receive the same
colour everywhere in the application. Use a deterministic mapping from person
ID or name to an accessible pastel colour palette.

Do not communicate booking ownership through colour alone. Always include the
person’s name.

Empty timeline areas should have clear hover, focus, and tap states.

Clicking an empty slot must open the booking interface with:

- Current person preselected
- Current cluster preselected
- Current date preselected
- Clicked time used as the initial start time
- A sensible default end time, such as one hour later

Clicking an existing booking should open its details.

6. Current-status summary

Near the timeline, show a small contextual summary.

Examples:

- “APP is available now.”
- “APP is booked by Pranav until 14:30.”
- “Next available at 14:30.”
- “Free for the rest of today.”

Keep this secondary to the timeline.

BOOKING INTERFACE

The “Book a cluster” button and empty timeline slots must open the same booking
component.

Use:

- A bottom sheet on mobile
- A modal or right-side sheet on larger screens

The component should feel like a focused booking flow rather than a long form.

Include:

1. Selected person

Show the current person at the top. Allow changing the person if necessary.

2. Date selection

Use the same date-chip style as the main screen.

3. Start and end time

Provide accessible start-time and end-time selectors.

Times must use 30-minute increments.

Rules:

- End time must be later than start time.
- 24:00 may be used only as an end time.
- Invalid selections must be explained clearly.
- Show the calculated duration.

4. Interactive availability strip

Below the time selectors, show an interactive time strip for the selected date
and cluster.

- Available slots are selectable.
- Existing booked slots are greyed out and disabled.
- The currently selected range uses the primary accent colour.
- Booked regions should show the booking owner where space permits.
- Selecting a start and end range must never cross an unavailable booking.
- On mobile, support tap-start and tap-end interaction.
- On desktop, drag selection may be added if it is reliable and accessible.
- Keep the start/end dropdowns as an accessible alternative.

5. Cluster availability for selected time

For the selected date, start time, and end time, display all clusters and their
availability.

Example:

- APP — Available
- DIAG — Booked by Pranav
- COMM — Available
- HMI — Available
- OPEN HARDWARE — Booked until 11:30

Unavailable clusters must be visibly disabled but still explain why they are
unavailable.

Changing the selected time must immediately recalculate cluster availability.

Changing the selected cluster must immediately refresh its unavailable time
slots.

This should support both workflows:

- Choose a cluster and find a time
- Choose a time and find an available cluster

6. Booking summary

Before confirmation, show a compact summary:

- Person
- Cluster
- Date
- Start and end time
- Duration

Disable the confirmation button until the selection is valid and conflict-free.

7. Booking result

On successful booking:

- Save through the existing mock repository.
- Close the sheet or modal.
- Refresh the timeline immediately.
- Show a tasteful success toast.

If the selected interval has become unavailable, show a clear conflict message
and refresh the latest schedule.

BOOKING DETAILS AND CANCELLATION

Clicking an existing booking should show:

- Cluster
- Person
- Date
- Start and end time
- Duration

Allow cancellation when the booking belongs to the currently selected person.

Since this version has no authentication, use the current selected-person model
already established by the project.

After cancellation:

- Refresh the schedule immediately.
- Show a confirmation toast.

VISUAL DIRECTION

Retain the strongest qualities of the existing design:

- Warm off-white background
- Deep green primary colour
- Soft pastel accents
- Strong typography
- Rounded containers
- Subtle shadows
- Clean spacing

However:

- Reduce oversized marketing elements.
- Prioritize information density without making the interface feel crowded.
- Avoid generic admin-dashboard styling.
- Avoid making the timeline look like an Excel spreadsheet.
- Use subtle transitions when switching clusters, dates, and booking states.
- Respect reduced-motion preferences.
- Maintain accessible colour contrast.
- Include visible keyboard focus states.
- Ensure all interactive controls have suitable touch targets.

RESPONSIVE BEHAVIOUR

Desktop:

- Use a comfortable maximum content width.
- Show a wide timeline viewport.
- Use a modal or side sheet for booking.
- Support hover details where appropriate.

Mobile:

- Use a compact header.
- Make cluster and date selectors horizontally scrollable.
- Keep the timeline horizontally swipeable.
- Do not shrink half-hour slots until they become difficult to touch.
- Use a full-width bottom sheet for booking.
- Keep the primary confirmation action reachable and preferably sticky near the
  bottom of the sheet.

MOCK DATA

Add enough realistic mock bookings to demonstrate:

- Multiple bookings on the same day
- Different booking durations
- Different people and colours
- Free gaps between bookings
- One cluster that is currently occupied
- One cluster that is free for the rest of the day
- Bookings on Today and Tomorrow

Keep all mock data behind the existing repository or service interface.

IMPLEMENTATION NOTES

Create reusable utilities for:

- Producing the 48 half-hour slots
- Converting timestamps to slot indexes
- Converting slot indexes to display times
- Detecting booking overlaps
- Calculating duration
- Determining cluster availability for a selected interval
- Assigning deterministic person colours

Prefer CSS Grid for the timeline.

A booking starting at slot N and ending at slot M should span the relevant grid
columns rather than being rendered as many disconnected blocks.

Do not rely only on colours. Use labels, icons, patterns, or text where needed.

TESTS

Add tests for the pure booking utilities, including:

- Adjacent bookings do not overlap
- Partially overlapping bookings are rejected
- A booking containing another booking overlaps
- Equal start and end time is invalid
- Slot conversion for 00:00
- Slot conversion for 23:30
- 24:00 handling as an end time
- Duration calculations
- Cluster availability for a selected interval

ACCEPTANCE CRITERIA

The redesign is complete when:

1. The selected cluster’s live timeline is visible prominently on the main
   screen.
2. The user can switch clusters without navigation.
3. The user can switch between Today, Tomorrow, and future dates.
4. The timeline covers all 24 hours in 30-minute slots.
5. The timeline remains readable through horizontal scrolling.
6. Existing bookings appear as colour-coded continuous bars containing person
   names.
7. Clicking an empty slot opens a prefilled booking interface.
8. Booked slots are visibly disabled inside the booking interface.
9. Cluster availability updates for the selected date and time range.
10. A valid mock booking appears immediately after confirmation.
11. The experience works cleanly on desktop and mobile.
12. Lint, type-check, tests, and production build succeed.

Before editing, inspect the current files and briefly state the implementation
plan.

After implementation, run all available lint, type-check, test, and build
commands. Summarize the changed files and any product decisions that still
require confirmation.