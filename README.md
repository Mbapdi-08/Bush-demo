# BUSH demo v3
Responsive BUSH youth club website, React + Vite. Uses the supplied transparent logo and BUSH building photo. Mobile navigation, news publishing, activity management and member registration/bookings are included. Payment is intentionally not active yet.

## Run locally
```bash
npm install
npm run dev
```

## Offline demo mode
No `.env` file means local demo mode. Admin demo login:
- `admin@bush.demo`
- `demo1234`

Posts, activities and demo bookings persist in localStorage on this browser. Registration fields (name, birth date, phone, guardian info) are collected in the signup form but not persisted beyond this session in demo mode — connect Supabase (below) to actually store members.

## Member registration model
- Everyone registers with full name, birth date, phone, email and password.
- Anyone **under 18** at signup must also provide a foresatt (guardian) name and phone number, and the guardian must tick a digital consent checkbox confirming they approve the membership. This is enforced both in the signup form and as a database constraint (`guardian_required_for_minors` in `supabase/schema.sql`), so it can't be bypassed from the client.
- Members **18 and over** skip the guardian step entirely.
- Everyone (including logged-out visitors) can see how many people are signed up for an activity (`activity_attendance_counts` view — aggregate count only). Only admins can see *who* signed up, via the "Se påmeldte" button in the admin panel, which lists name, phone and guardian contact per activity.
- A member can never grant themself the `admin` role — that's enforced by a row-level security policy, not just the UI.

## Supabase setup (step by step)
1. Go to [supabase.com](https://supabase.com), sign in (or create a free account), and click **New project**. Pick an organization, give the project a name (e.g. `bush-demo`), set a database password (save it somewhere safe — you likely won't need it day to day), pick a region close to Norway (e.g. `eu-north-1` / Stockholm), and create it. It takes a minute or two to provision.
2. Once the project is ready, open the **SQL Editor** (left sidebar), paste in the entire contents of [`supabase/schema.sql`](supabase/schema.sql), and run it. This creates the `profiles`, `news_posts`, `activities` and `activity_bookings` tables, the guardian-consent constraint, the attendance-count view, and all row-level security policies.
3. Go to **Project Settings → API**. Copy the **Project URL** and the **anon / public key**.
4. Copy `.env.example` to `.env` in this project, and fill in:
   ```
   VITE_SUPABASE_URL=<Project URL>
   VITE_SUPABASE_ANON_KEY=<anon/public key>
   ```
5. Restart `npm run dev` after adding the env values — Vite only reads `.env` on startup.
6. Sign up through the site itself (the "Bli medlem" / "Opprett konto" form) to create your first real account — this is also how you create the admin account; you just promote it afterwards.
7. By default, Supabase requires email confirmation before a new account can log in. Check the inbox for the address you signed up with (or, in **Authentication → Users** in the Supabase dashboard, you can manually confirm a test user while developing).
8. To make that account an admin, go back to the SQL Editor and run (with your own email):
   ```sql
   update public.profiles set role='admin' where email='din-epost@eksempel.no';
   ```
9. Sign in with that account. Admin news/activity writes, member signups and bookings are now all backed by Supabase instead of localStorage.

## Important limitations
- Payment is not integrated yet. Do not enter real payment details anywhere in this project.
- Use fake test accounts and data only until this has had a proper security/privacy review — this handles data about minors.
- Admin role must be promoted manually in SQL. Never allow public sign-up to grant admin.
- Supabase mode is configured via environment variables; this project does not provision or link a Supabase project automatically — follow the steps above once per environment.

# Bush-demo
demo side av bush (før hoved siden) 
