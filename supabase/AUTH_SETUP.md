# BENCH Auth account setup

Complete these steps after applying the migration and seed SQL.

## 1. Create Auth accounts

In the Supabase dashboard, open **Authentication** and create one user for each active BENCH person. Use the canonical username plus the internal domain:

| BENCH username | Internal Auth email |
| --- | --- |
| `aarav` | `aarav@bench.local` | uig43652
| `maya` | `maya@bench.local` |   uig12345
| `shreya` | `shreya@bench.local` |uig54321
| `dev` | `dev@bench.local` |uig67890
| `leena` | `leena@bench.local` |uig
| `kabir` | `kabir@bench.local` |

Assign a different, random BENCH-specific PIN/password to each account. Do not use company IDs, employee numbers, reused passwords, or one shared PIN. Mark each account as confirmed so no synthetic inbox is required.

## 2. Link Auth users to people

Copy each created user's UUID from Authentication, then run the following in the SQL Editor after replacing every placeholder:

```sql
update public.people set auth_user_id = '<AARAV_AUTH_UUID>' where username = 'aarav';
update public.people set auth_user_id = '<MAYA_AUTH_UUID>' where username = 'maya';
update public.people set auth_user_id = '<SHREYA_AUTH_UUID>' where username = 'shreya';
update public.people set auth_user_id = '<DEV_AUTH_UUID>' where username = 'dev';
update public.people set auth_user_id = '<LEENA_AUTH_UUID>' where username = 'leena';
update public.people set auth_user_id = '<KABIR_AUTH_UUID>' where username = 'kabir';
```

Verify all active users are linked exactly once:

```sql
select username, display_name, auth_user_id, active
from public.people
order by display_order;
```

Do not put Auth UUIDs, PINs/passwords, access tokens, or service-role keys in frontend source files.

