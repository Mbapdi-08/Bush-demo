# BUSH demo v3
Responsive BUSH youth club website, React + Vite, with a Node/Express API backed by MariaDB. Mobile navigation, news publishing, activity management and member registration/bookings are included. Payment is intentionally not active yet.

## Run locally
```bash
npm install
npm run dev
```
This alone runs the site in **offline demo mode** (see below). To back it with the real database, follow the full setup below.

## Offline demo mode
With no `.env` file (or `VITE_API_URL` unset), the frontend runs standalone against `localStorage`. Admin demo login:
- `admin@bush.demo`
- `demo1234`

Posts, activities and demo bookings persist in `localStorage` on this browser. Registration fields (name, birth date, phone, guardian info) are collected in the signup form but not persisted beyond this browser in demo mode — set up the backend below to actually store members in a database.

## Member registration model
- Everyone registers with full name, birth date, phone, email and password.
- Anyone **under 18** at signup must also provide a foresatt (guardian) name and phone number, and the guardian must tick a digital consent checkbox confirming they approve the membership. This is enforced both in the signup form and in the database (a trigger in `database/schema.sql`), so it can't be bypassed from the client.
- Members **18 and over** skip the guardian step entirely.
- Everyone (including logged-out visitors) can see how many people are signed up for an activity (`GET /api/attendance-counts` — aggregate count only). Only admins can see *who* signed up, via the "Se påmeldte" button in the admin panel, which lists name, phone and guardian contact per activity.
- A member can never grant themself the `admin` role — the signup/login API never accepts a role from the client, and it has to be set directly in the database.

## Architecture
This is **not** Supabase/Postgres — it's a plain MariaDB database with no built-in auth or row-level security. All access control (who can log in, who can write news/activities, who can see a booking roster) is enforced by the Express API in `server/`, not by the database itself:

```
React (src/)  →  fetch, credentials: include  →  Express API (server/)  →  mysql2  →  MariaDB (database/schema.sql)
```
- Auth is a signed JWT in an httpOnly cookie (`server/auth.js`), not a third-party auth service.
- Passwords are hashed with bcrypt before they're stored — the database never sees a plaintext password.
- There is currently **no email verification** on signup (unlike the previous Supabase-based setup) — an account is active immediately after registering. Treat this as a known simplification, not a finished auth system.

## Full setup (MariaDB + API + frontend)

### 1. Install & start MariaDB (macOS / Homebrew)
```bash
brew install mariadb
brew services start mariadb
```
`brew services start` runs MariaDB in the background and restarts it on login. Check it's running with `brew services list`.

### 2. Create the database and tables
On a fresh Homebrew install, MariaDB authenticates you as whichever Mac user account you're logged in as — there's no separate root password to set up first. From the project root:
```bash
mariadb < database/schema.sql
```
(or open an interactive prompt with `mariadb` and run `SOURCE database/schema.sql;`). This creates the `bush_demo` database with `users`, `news_posts`, `activities`, `activity_bookings`, the `activity_attendance_counts` view, and the guardian-consent trigger for members under 18.

### 3. Create a dedicated database user for the API
Don't let the backend connect as your own Mac-authenticated account — give it its own MariaDB user with only the permissions it needs:
```sql
CREATE USER 'bush_app'@'127.0.0.1' IDENTIFIED BY 'choose-a-real-password-here';
GRANT SELECT, INSERT, UPDATE, DELETE ON bush_demo.* TO 'bush_app'@'127.0.0.1';
FLUSH PRIVILEGES;
```
Run that via `mariadb -e "..."` or inside the `mariadb` prompt.

### 4. Configure and start the API server
```bash
cp server/.env.example server/.env
```
Fill in `server/.env` with the `bush_app` password you just set, and a long random `JWT_SECRET` (e.g. `openssl rand -hex 32`). Then:
```bash
npm run server
```
This starts the API on `http://localhost:4000` (configurable via `PORT` in `server/.env`).

### 5. Point the frontend at the API
```bash
cp .env.example .env
```
`.env` just needs `VITE_API_URL=http://localhost:4000`. Restart `npm run dev` after adding it — Vite only reads `.env` on startup.

### 6. Create your admin account
Sign up through the site itself ("Bli medlem" / "Opprett konto") — there's no separate admin-creation flow, you just promote an existing account afterwards:
```bash
mariadb bush_demo -e "UPDATE users SET role='admin' WHERE email='din-epost@eksempel.no';"
```
Log out and back in (or refresh) to pick up the new role.

### Useful terminal commands once it's running
```bash
mariadb bush_demo         # connect straight into the database
```
```sql
SHOW TABLES;
DESCRIBE users;
SELECT * FROM activities;
```
Exit with `exit` or Ctrl-D. Stop the database with `brew services stop mariadb` when you're done; stop the API with Ctrl-C in its terminal.

## Important limitations
- Payment is not integrated yet. Do not enter real payment details anywhere in this project.
- There is no email verification on signup yet — don't treat this as a finished identity system.
- Use fake test accounts and data only until this has had a proper security/privacy review — this handles data about minors.
- Admin role must be promoted manually in SQL. Never add a way for sign-up itself to grant admin.
- `server/.env` holds real database credentials and a JWT signing secret — it's gitignored; never commit it.
