# BUSH demo v3
Responsive BUSH youth club website, React + Vite. Uses the supplied transparent logo and BUSH building photo. Mobile navigation, news publishing, activity management and member bookings are included. Payment is intentionally not active.


## Run locally
```bash
npm install
npm run dev
```

## Offline demo mode
No `.env` file means local demo mode. Admin demo login:
- `admin@bush.demo`
- `demo1234`

Posts, activities and demo bookings persist in localStorage on this browser.

## Supabase setup
1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL Editor.
3. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from Supabase Project Settings → API.
4. Restart Vite after adding env values.
5. Create the demo admin account via the site's signup screen or Supabase Auth, then run the commented admin promotion SQL at the bottom of `supabase/schema.sql`, changing the email as needed.
6. Sign in with that account. Admin news/activity writes are backed by Supabase; member signups use Supabase Auth; bookings are stored in `activity_bookings`.


## Important limitations
- Payment is not integrated. Do not enter real payment details.
- Use fake test accounts and data only. This is not production-ready for youth/member information.
- Admin role must be promoted manually in SQL. Never allow public sign-up to grant admin.
- Supabase mode is configured via environment variables; this project does not provision or link a Supabase project automatically.

# Bush-demo
demo side av bush (før hoved siden) 
