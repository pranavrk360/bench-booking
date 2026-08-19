# BENCH user administration

BENCH accounts are created manually. Never place a PIN/password in this repository, the `people` table, browser storage, or frontend environment variables.

## Add a user

1. Choose an explicit, unique lowercase username.
2. Insert the person into `public.people` with `auth_user_id` initially null.
3. In **Supabase Dashboard → Authentication → Users**, create a confirmed email/password user using `<username>@bench.local`.
4. Assign a unique, random BENCH-specific PIN/password. Never use a company UID, employee number, or a shared PIN.
5. Copy the Auth user's UUID.
6. Link it to the person:

```sql
update public.people
set auth_user_id = '<AUTH_USER_UUID>'
where username = '<username>';
```

7. Verify `active = true` and test login. Give the username and credential directly to that person through an appropriate private channel.

## Disable a user

Set the person inactive:

```sql
update public.people set active = false where username = '<username>';
```

Also ban or remove the corresponding Supabase Auth account if access must be stopped immediately. Historical bookings remain linked to the person record.

## Auth settings

- Keep public signup disabled; administrators create the known accounts.
- Synthetic `@bench.local` accounts must be created as confirmed because no inbox exists.
- Do not expose the Supabase secret/service-role key to the browser.
