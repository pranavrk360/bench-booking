-- BENCH reference data only. This script is idempotent.
-- Demo bookings are deliberately excluded from the shared database.

insert into public.people (username, display_name, display_order)
values
  ('aarav', 'Aarav', 0),
  ('maya', 'Maya', 1),
  ('shreya', 'Shreya', 2),
  ('dev', 'Dev', 3),
  ('leena', 'Leena', 4),
  ('kabir', 'Kabir', 5)
on conflict do nothing;

insert into public.clusters (name, description, display_order)
values
  ('APP', 'Application integration and validation', 0),
  ('DIAG', 'Diagnostics and fault tracing', 1),
  ('COMM', 'Communication stack testing', 2),
  ('HMI', 'Human-machine interface validation', 3),
  ('OPEN HARDWARE', 'Flexible bench for shared experiments', 4)
on conflict do nothing;

