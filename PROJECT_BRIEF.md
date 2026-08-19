# Remote Cluster Booking System — Project Brief

## 1. Purpose

Build a lightweight shared booking application for a small project team to reserve hardware clusters and prevent confusion or booking conflicts.

The system is not an enterprise asset-management platform. Its purpose is simply to show who has reserved a cluster and for what time period.

## 2. Team and Usage

- Maximum users: approximately 20 people
- Users know one another
- A booking only needs the user's name
- No sensitive internal project data is stored
- The application will be used from both laptops and mobile phones
- All users must see the same current booking schedule

## 3. Bookable Resources

The resource being booked is a cluster, not individual hardware components or benches.

Initial example clusters:

- APP
- DIAG
- COMM
- HMI
- OPEN HARDWARE

Cluster names must come from the database and must not be hard-coded into the UI, so clusters can be added, renamed, disabled, or reordered later.

## 4. Core Booking Data

Each booking initially contains:

- Cluster
- Person
- Date
- Start time
- End time
- Creation timestamp
- Status, such as confirmed or cancelled

Example:

- Cluster: DIAG
- Booked by: Shreya
- Date: 2026-08-06
- Time: 10:00–12:00

## 5. Core Functional Requirements

The first version must allow users to:

1. View all clusters.
2. See whether each cluster is available or booked.
3. View bookings for a selected day.
4. Select their name.
5. Select a cluster.
6. Select a start and end time.
7. Create a booking.
8. Cancel a booking.
9. See changes made by other users without confusion.
10. Receive a clear message when another person has just booked the same slot.

## 6. Concurrency Requirement

Two users must never be able to create overlapping active bookings for the same cluster.

Example:

- Existing booking: APP, 10:00–12:00
- Requested booking: APP, 11:00–13:00
- Result: rejected

Adjacent bookings are allowed:

- Existing booking: APP, 10:00–12:00
- Requested booking: APP, 12:00–13:00
- Result: allowed

This protection must be enforced by PostgreSQL or an atomic server-side database function. Frontend-only availability checks are not sufficient.

## 7. Booking Rules

Rules will be decided later. The design must make it easy to add rules such as:

- Maximum booking duration
- Maximum bookings per person
- Maximum booking time per day
- How far in advance a booking can be made
- Whether recurring bookings are permitted
- Cancellation restrictions
- Working-hour limits
- Fair-use or priority rules

Do not implement arbitrary booking limits until they are explicitly agreed.

## 8. User Identity

No formal login is required for the first version.

Recommended approach:

- Maintain a database list of approximately 20 people.
- Let the user choose their name from a dropdown.
- Remember the chosen person locally in the browser.
- Allow the person to change the selected name when required.

Using a predefined people list avoids spelling variations and makes future per-user rules reliable.

## 9. User Experience

The UI is a primary requirement.

It should be:

- Beautiful and modern
- Highly interactive
- Mobile-first
- Responsive on laptops and phones
- Fast and simple
- Clear enough to understand without training
- Visually obvious when a cluster is available, currently booked, or unavailable
- Comfortable to use as an installed mobile PWA

Suggested views:

### Dashboard

Show cluster cards with:

- Cluster name
- Current status
- Current booking owner, when booked
- Booked-until time
- Next available time
- A direct booking action

### Schedule

Show:

- Selected date
- Cluster filters
- Timeline or time-slot view
- Existing bookings
- Available periods

### Booking Dialog

Collect:

- Person
- Cluster
- Date
- Start time
- End time

### My Bookings

Since there is no login, show bookings belonging to the currently selected person.

## 10. Recommended Technology Stack

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui or another accessible component library
- Progressive Web App support

### Backend

- Supabase APIs
- PostgreSQL functions where atomic booking logic is required
- Supabase Realtime for live updates

A separate Express, Spring Boot, or other application server is not required for the initial version.

### Database

- PostgreSQL hosted by Supabase

### Hosting

- Static frontend hosting such as Cloudflare Pages
- Supabase for database and backend services

### Mobile

Start as a Progressive Web App.

The same application should:

- Open in mobile browsers
- Be installable with “Add to Home Screen”
- Use an application icon
- Launch in standalone display mode

Capacitor can be considered later only if a packaged Android or iOS application becomes necessary.

## 11. Initial Database Model

### people

- id
- name
- active
- display_order
- created_at

### clusters

- id
- name
- description
- active
- display_order
- created_at

### bookings

- id
- cluster_id
- person_id
- start_at
- end_at
- status
- created_at
- cancelled_at

Use timezone-aware timestamps.

## 12. Database Integrity

The database must enforce:

- End time is later than start time
- Referenced cluster exists
- Referenced person exists
- No overlapping confirmed bookings for the same cluster
- Cancelled bookings do not block new bookings

Prefer a PostgreSQL exclusion constraint using a timestamp range, or an equivalent atomic booking function.

## 13. Realtime Behaviour

When any user creates or cancels a booking:

1. Save the change in PostgreSQL.
2. Notify connected clients through Supabase Realtime.
3. Refresh the relevant cluster and schedule views.
4. Keep the database as the source of truth.

The UI may optimistically update only if it safely handles a database rejection.

## 14. MVP Scope

Implement first:

- Project scaffold
- Responsive layout
- Seeded people and clusters
- Cluster dashboard
- Daily schedule
- Booking creation
- Booking cancellation
- Database-level overlap prevention
- Realtime refresh
- PWA manifest and installability
- Useful loading, empty, success, and conflict states

Do not add initially:

- Enterprise authentication
- Email notifications
- Outlook integration
- Approval workflows
- Waitlists
- Analytics
- QR codes
- Native mobile packaging
- Recurring bookings
- Complex administrator roles

## 15. Engineering Priorities

In order:

1. Correct booking and concurrency behaviour
2. Clear and attractive user experience
3. Mobile responsiveness
4. Simple maintainable code
5. Easy future addition of booking rules
6. Minimal operating cost

## 16. Current Status

The problem and broad architecture have been agreed.

The next development step is to scaffold the frontend, establish the visual design system, and create a local mock-data version before connecting Supabase.
