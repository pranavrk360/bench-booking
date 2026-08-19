# AGENTS.md

## Project

This repository contains a mobile-first remote cluster booking system for a small team of approximately 20 people.

Read `PROJECT_BRIEF.md` before planning or modifying the application. Treat it as the current source of truth for product requirements.

## Product Principles

- Keep the product small and understandable.
- The resource being booked is a cluster, not individual hardware.
- Do not introduce enterprise complexity without a demonstrated need.
- The visual and interaction quality is a primary requirement.
- Design mobile-first while maintaining a strong laptop experience.
- Preserve extensibility for booking rules that will be agreed later.
- Do not invent unconfirmed booking policies.

## Preferred Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui or similarly accessible components
- PWA support
- Supabase
- PostgreSQL
- Supabase Realtime

Do not introduce a separate backend server unless the existing Supabase/PostgreSQL design cannot safely satisfy a requirement.

## Architecture Rules

- PostgreSQL is the source of truth.
- Prevent overlapping bookings at the database level.
- Never rely only on frontend availability validation.
- Use timezone-aware timestamps.
- Keep cluster and people data in the database, not hard-coded in UI components.
- Place atomic booking logic in PostgreSQL constraints/functions where appropriate.
- Keep data-access code separated from presentation components.
- Keep future booking-rule validation modular.

## UI Expectations

- Build a polished, modern, interactive interface.
- Use accessible components and semantic HTML.
- Support touch screens and small mobile widths.
- Include clear loading, empty, success, error, and concurrency-conflict states.
- Make current availability immediately understandable.
- Avoid spreadsheet-like visual design unless a timeline specifically benefits from a grid.

## Coding Expectations

- Use strict TypeScript.
- Prefer small, focused components.
- Avoid `any` unless documented and unavoidable.
- Validate external data.
- Keep domain types explicit.
- Add tests for booking overlap and rule logic.
- Do not expose Supabase service-role secrets in the frontend.
- Use environment variables for public configuration.
- Explain schema migrations and destructive commands before running them.

## Workflow

For each substantial task:

1. Read relevant project files.
2. State a concise implementation plan.
3. Make focused changes.
4. Run available lint, type-check, test, and build commands.
5. Summarize changed files and unresolved decisions.

When a product rule is missing, preserve extensibility and mark the decision clearly rather than silently inventing behaviour.

## First Task

Create the initial local frontend prototype using mock data:

- Scaffold React + TypeScript + Vite.
- Add Tailwind CSS and an accessible component approach.
- Establish a clean folder structure.
- Build a polished responsive dashboard.
- Show example clusters: APP, DIAG, COMM, HMI, and OPEN HARDWARE.
- Display available/booked status and current booking information.
- Add a booking dialog using mock people and bookings.
- Add a daily schedule view.
- Do not connect Supabase yet.
- Keep the mock data behind a repository/service interface so it can later be replaced cleanly.
- Run the application and verify the production build.
