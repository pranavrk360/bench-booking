# BENCH UI Improvement Prompt

## Objective

Refine the current BENCH booking interface without redesigning the whole application.

The existing implementation is already close to the intended experience. Preserve the current visual language, layout structure, responsive behaviour, mock repository, booking logic, and timeline design.

This change should focus only on two improvements:

1. Make the main **Book a cluster** action larger, more prominent, and centred.
2. Replace the current start/end-time interaction with a simpler **start time + duration stepper** flow using 30-minute increments.

Do not connect Supabase yet. Continue using the existing mock data and repository architecture.

---

## 1. Main Page: Prominent Centred Booking Button

The current **Book a cluster** button is positioned toward the right side of the page.

Change it so that it becomes the main call-to-action of the page.

### Requirements

- Place the button centrally below the heading and supporting sentence.
- Increase its visual size.
- Keep it clearly visible above the cluster and date selectors.
- Use the existing deep-green primary style.
- Keep the button visually consistent with the current design system.
- Include the existing booking/calendar icon if appropriate.
- Use a minimum touch-friendly height of approximately 52–56 px.
- Give it enough horizontal padding so it feels important without becoming excessively wide.
- On desktop, use a centred button with a comfortable fixed or content-based width.
- On mobile, allow it to become nearly full-width while preserving side margins.
- Keep the text:

> Book a cluster

### Suggested Structure

```text
Book a cluster.
See the day clearly. Pick an open time. Done.

            [  Book a cluster  ]
```

The button should not compete with the selected-person dropdown or header. It should clearly be the primary action after the page title.

---

## 2. Booking Flow: Start Time + 30-Minute Duration Stepper

The current booking form uses two separate dropdowns:

- Starts
- Ends

Replace this as the primary interaction with:

- A start-time selector
- A duration control using minus and plus buttons
- Duration increases or decreases in 30-minute steps

The interaction should feel similar to selecting a sports-court slot.

---

## 3. Time Selection Layout

Use a compact time-selection card.

### Suggested UI

```text
TIME

08:30

[-]   1 hr 30 min   [+]

08:30 ───────────── 10:00
```

Or, on a wider screen:

```text
Start time                     Duration

[ 08:30 ▼ ]             [ − ]  1 hr 30 min  [ + ]

Booking time: 08:30–10:00
```

### Behaviour

1. The user selects a start time.
2. The default duration is 30 minutes or 1 hour.
3. Pressing `+` adds 30 minutes.
4. Pressing `−` removes 30 minutes.
5. The calculated end time updates immediately.
6. The selected range is reflected immediately in the availability strip.
7. Cluster availability is recalculated immediately.
8. The booking summary updates immediately.

---

## 4. Start-Time Selector

### Requirements

- The start-time selector must use 30-minute increments.
- Valid values range from `00:00` through `23:30`.
- Disable start times that are already booked for the selected cluster.
- A user must not be able to start inside an existing booking.
- When the user clicks an empty timeline slot, preselect that slot as the start time.
- Preserve the selected date, person, and cluster.
- Use the same time format throughout the application.

### Example Values

```text
08:00
08:30
09:00
09:30
10:00
```

---

## 5. Duration Stepper

### Controls

Use:

```text
[ − ]   1 hr 30 min   [ + ]
```

### Rules

- Each click changes duration by exactly 30 minutes.
- Minimum duration: 30 minutes.
- Maximum duration: until the end of the day or until the next conflicting booking.
- The duration must never extend beyond `24:00`.
- Disable the minus button at the minimum duration.
- Disable the plus button when another 30-minute slot cannot be added.
- Do not allow the selected booking range to cross an existing booking.
- Do not allow the duration to extend into an unavailable slot.
- If the next 30-minute slot is booked, the plus button must be disabled.
- Explain disabled states with accessible helper text or a tooltip where useful.

### Duration Labels

Display human-readable values:

```text
30 min
1 hr
1 hr 30 min
2 hr
2 hr 30 min
```

Avoid showing only raw minutes such as `90 min` when a clearer hour-and-minute format is available.

---

## 6. Calculated End Time

The end time should be calculated from:

```text
end time = start time + selected duration
```

The user should not need to select the end time separately.

Show the result clearly:

```text
08:30–10:00
```

or:

```text
Ends at 10:00
```

The end time must update instantly whenever the user changes:

- Start time
- Duration
- Date
- Cluster

---

## 7. Interactive Availability Strip

Keep the current availability strip, but make it work together with the new time controls.

### Required States

- Available slots: light neutral or pale green
- Selected start slot: strong primary green
- Selected continuation slots: slightly lighter primary green
- Booked slots: grey and disabled
- Slots outside the valid range: disabled
- Hovered or focused slot: visible interactive state

### Behaviour

- Selecting a start time highlights the first 30-minute slot.
- Pressing `+` extends the highlighted selection by one slot.
- Pressing `−` removes the final selected slot.
- The selection must appear as one continuous range.
- The availability strip must automatically scroll to the selected start time where practical.
- Booked regions should continue to show the booking owner where space permits.
- Users may still tap an available slot to change the start time.
- The duration stepper remains the primary method for extending the booking.

---

## 8. Conflict Handling

The interface must prevent invalid selections before confirmation.

### Examples

#### Allowed

```text
Existing booking: 10:00–11:00
Selected start: 09:00
Duration: 1 hour
Result: 09:00–10:00
```

#### Not Allowed

```text
Existing booking: 10:00–11:00
Selected start: 09:00
Current duration: 1 hour
User presses +30 min
Requested result: 09:00–10:30
```

In this situation:

- Do not extend the selection.
- Keep the previous valid duration.
- Disable the plus button.
- Optionally show:

> The next 30-minute slot is already booked.

Also handle the possibility that mock data changes between selection and confirmation. The repository must still perform the final overlap check.

---

## 9. Cluster Availability

The cluster availability section must continue to respond to the selected time range.

When the user changes start time or duration:

- Recalculate all cluster availability immediately.
- Mark conflicting clusters as unavailable.
- Show the booking owner or booked-until time.
- Keep available clusters selectable.
- If the currently selected cluster becomes invalid, require the user to select another available cluster.

Example:

```text
APP              Booked by Aarav
DIAG             Available
COMM             Available
HMI              Available
OPEN HARDWARE    Booked until 10:30
```

---

## 10. Booking Summary

Before confirmation, show a compact summary containing:

```text
Person: Shreya
Cluster: DIAG
Date: 6 Aug
Time: 08:30–10:00
Duration: 1 hr 30 min
```

Disable **Confirm booking** unless:

- A person is selected.
- A date is selected.
- A valid start time is selected.
- Duration is at least 30 minutes.
- A cluster is selected.
- The selected range is conflict-free.

---

## 11. Responsive Behaviour

### Desktop

- Keep the booking UI as a modal or side sheet.
- Place the start-time selector and duration stepper on the same row when enough width is available.
- Keep the calculated booking time visible nearby.
- Centre the main page booking button.

### Mobile

- Use a full-width bottom sheet.
- Stack the start-time selector and duration control if needed.
- Keep the minus and plus buttons large enough for touch.
- Keep the confirmation button sticky near the bottom.
- The main page booking button should be nearly full-width with comfortable side margins.
- Avoid horizontal overflow in the booking controls.

---

## 12. Accessibility

- Use actual buttons for `−` and `+`.
- Add accessible labels such as:
  - `Decrease booking duration by 30 minutes`
  - `Increase booking duration by 30 minutes`
- Announce the updated duration and end time to assistive technology where practical.
- Keep clear keyboard focus states.
- The start-time selector must remain keyboard accessible.
- Do not rely only on colour to represent selected and unavailable slots.
- Use disabled states correctly rather than only changing opacity.

---

## 13. Suggested Component Structure

Reuse existing components where possible.

Potential components:

```text
PrimaryBookingButton
StartTimeSelector
DurationStepper
AvailabilityStrip
ClusterAvailabilityList
BookingSummary
BookingSheet
```

Potential pure utilities:

```text
addMinutesToSlot
formatDuration
calculateEndSlot
getMaximumAvailableDuration
canExtendSelection
canReduceSelection
getAvailableStartSlots
```

Do not tightly couple the duration controls to the visual components. Keep the booking calculations in pure utilities.

---

## 14. Tests

Add or update tests for:

- Default duration is valid.
- Plus adds exactly 30 minutes.
- Minus removes exactly 30 minutes.
- Minus cannot reduce below 30 minutes.
- Plus cannot extend past 24:00.
- Plus cannot extend into an existing booking.
- Start time cannot be selected inside an existing booking.
- End time is calculated correctly.
- Duration formatting:
  - 30 minutes → `30 min`
  - 60 minutes → `1 hr`
  - 90 minutes → `1 hr 30 min`
- Clicking a timeline slot preselects the correct start time.
- Cluster availability recalculates when duration changes.
- Confirmation remains disabled for an invalid or conflicting selection.

---

## 15. Acceptance Criteria

The improvement is complete when:

1. The main **Book a cluster** button is larger and centred below the page introduction.
2. The button remains responsive and nearly full-width on mobile.
3. The booking form uses one start-time selector.
4. The end time is calculated automatically.
5. Duration is controlled using minus and plus buttons.
6. Every click changes the duration by 30 minutes.
7. The duration cannot go below 30 minutes.
8. The duration cannot cross a booked slot.
9. The duration cannot extend past midnight.
10. The availability strip updates immediately.
11. The booking summary updates immediately.
12. Cluster availability updates immediately.
13. A timeline slot click preselects the start time.
14. Existing booking and cancellation behaviour continues to work.
15. Lint, type-check, tests, and production build succeed.

---

## Implementation Instruction for Codex

Before editing:

1. Read `AGENTS.md` and `PROJECT_BRIEF.md`.
2. Inspect the current booking-page implementation.
3. Identify the existing components and utilities that should be reused.
4. Briefly state the implementation plan.
5. Do not redesign unrelated sections.

After implementation:

1. Run lint.
2. Run type-check.
3. Run all tests.
4. Run the production build.
5. Summarize the changed files.
6. Mention any remaining product decisions.
