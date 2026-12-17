import "./env.js";
import { randomUUID } from "node:crypto";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { pool } from "./db.js";
import {
  hashPassword,
  verifyPassword,
  signToken,
  setAuthCookie,
  clearAuthCookie,
  authRequired,
  adminRequired,
  calcAge,
  sanitizeUser,
} from "./auth.js";

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((o) => o.trim())
  : null;
const localhostRegex = /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/;

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins ? allowedOrigins.includes(origin) : localhostRegex.test(origin)) {
        return callback(null, true);
      }
      callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  }),
);

// ---------- auth ----------

app.post("/api/auth/signup", async (req, res) => {
  const {
    email,
    password,
    full_name,
    birth_date,
    phone,
    guardian_name,
    guardian_phone,
    guardian_consent,
  } = req.body || {};

  if (!email || !password || password.length < 6 || !full_name?.trim() || !birth_date || !phone?.trim()) {
    return res.status(400).json({
      error: "Fyll ut e-post, passord (min. 6 tegn), fullt navn, fødselsdato og telefon",
    });
  }

  const age = calcAge(birth_date);
  const isMinor = age !== null && age < 18;
  if (isMinor && (!guardian_name?.trim() || !guardian_phone?.trim() || !guardian_consent)) {
    return res.status(400).json({
      error: "Medlemmet er under 18 år og trenger foresatt sitt navn, telefon og digitale samtykke",
    });
  }

  try {
    const [existing] = await pool.query("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: "E-postadressen er allerede registrert" });
    }

    const id = randomUUID();
    const password_hash = await hashPassword(password);
    await pool.query(
      `INSERT INTO users
        (id, email, password_hash, full_name, birth_date, phone, guardian_name, guardian_phone, guardian_consent_given)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        email,
        password_hash,
        full_name.trim(),
        birth_date,
        phone.trim(),
        isMinor ? guardian_name.trim() : null,
        isMinor ? guardian_phone.trim() : null,
        isMinor ? 1 : 0,
      ],
    );

    const [[user]] = await pool.query("SELECT * FROM users WHERE id = ?", [id]);
    setAuthCookie(res, signToken(user));
    res.status(201).json({ user: sanitizeUser(user) });
  } catch (err) {
    if (err.sqlState === "45000") {
      return res.status(400).json({ error: err.sqlMessage });
    }
    console.error(err);
    res.status(500).json({ error: "Kunne ikke opprette konto" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "E-post og passord kreves" });
  }
  try {
    const [[user]] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return res.status(401).json({ error: "Feil e-post eller passord" });
    }
    setAuthCookie(res, signToken(user));
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Innlogging feilet" });
  }
});

app.post("/api/auth/logout", (req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

app.get("/api/auth/me", authRequired, async (req, res) => {
  const [[user]] = await pool.query("SELECT * FROM users WHERE id = ?", [req.auth.id]);
  if (!user) return res.status(401).json({ error: "Bruker finnes ikke lenger" });
  res.json({ user: sanitizeUser(user) });
});

// ---------- news ----------

app.get("/api/news", async (_req, res) => {
  const [rows] = await pool.query(
    "SELECT id, title, body, author_name, created_at FROM news_posts WHERE published = 1 ORDER BY created_at DESC",
  );
  res.json(rows);
});

app.post("/api/news", authRequired, adminRequired, async (req, res) => {
  const { title, body } = req.body || {};
  if (!title?.trim() || !body?.trim() || title.length > 120 || body.length > 4000) {
    return res.status(400).json({ error: "Ugyldig tittel eller tekst" });
  }
  const id = randomUUID();
  await pool.query(
    "INSERT INTO news_posts (id, title, body, author_name) VALUES (?, ?, ?, ?)",
    [id, title.trim(), body.trim(), "BUSH"],
  );
  const [[post]] = await pool.query("SELECT * FROM news_posts WHERE id = ?", [id]);
  res.status(201).json(post);
});

app.delete("/api/news/:id", authRequired, adminRequired, async (req, res) => {
  await pool.query("DELETE FROM news_posts WHERE id = ?", [req.params.id]);
  res.json({ ok: true });
});

// ---------- activities ----------

app.get("/api/activities", async (req, res) => {
  const { room } = req.query;
  const [rows] = room
    ? await pool.query(
        "SELECT * FROM activities WHERE room = ? ORDER BY event_date, event_time",
        [room],
      )
    : await pool.query("SELECT * FROM activities ORDER BY event_date, event_time");
  res.json(rows);
});

app.post("/api/activities", authRequired, adminRequired, async (req, res) => {
  const { title, room, event_date, event_time } = req.body || {};
  if (!title?.trim() || !room?.trim() || !event_date || !event_time) {
    return res.status(400).json({ error: "Fyll ut navn, rom, dato og tid" });
  }
  const id = randomUUID();
  await pool.query(
    "INSERT INTO activities (id, title, room, event_date, event_time) VALUES (?, ?, ?, ?, ?)",
    [id, title.trim(), room.trim(), event_date, event_time],
  );
  const [[activity]] = await pool.query("SELECT * FROM activities WHERE id = ?", [id]);
  res.status(201).json(activity);
});

app.delete("/api/activities/:id", authRequired, adminRequired, async (req, res) => {
  await pool.query("DELETE FROM activities WHERE id = ?", [req.params.id]);
  res.json({ ok: true });
});

app.get("/api/attendance-counts", async (_req, res) => {
  const [rows] = await pool.query("SELECT * FROM activity_attendance_counts");
  res.json(rows);
});

app.get("/api/activities/:id/roster", authRequired, adminRequired, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT u.id AS user_id, u.full_name, u.phone, u.guardian_name, u.guardian_phone
     FROM activity_bookings b
     JOIN users u ON u.id = b.user_id
     WHERE b.activity_id = ?`,
    [req.params.id],
  );
  res.json(rows);
});

app.post("/api/activities/:id/book", authRequired, async (req, res) => {
  const id = randomUUID();
  try {
    await pool.query(
      "INSERT INTO activity_bookings (id, activity_id, user_id) VALUES (?, ?, ?)",
      [id, req.params.id, req.auth.id],
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Allerede påmeldt denne aktiviteten" });
    }
    console.error(err);
    res.status(500).json({ error: "Booking feilet" });
  }
});

app.get("/api/bookings/me", authRequired, async (req, res) => {
  const [rows] = await pool.query(
    "SELECT activity_id FROM activity_bookings WHERE user_id = ?",
    [req.auth.id],
  );
  res.json(rows.map((r) => r.activity_id));
});

// ---------- admin dashboard ----------

app.get("/api/admin/stats", authRequired, adminRequired, async (_req, res) => {
  const [[{ count }]] = await pool.query(
    "SELECT COUNT(*) AS count FROM users WHERE role = 'member'",
  );
  const [members] = await pool.query(
    "SELECT id, full_name, email, created_at FROM users WHERE role = 'member' ORDER BY created_at DESC LIMIT 20",
  );
  const [popularActivities] = await pool.query(
    `SELECT a.id, a.title, a.room, COUNT(b.id) AS attendee_count
     FROM activities a
     LEFT JOIN activity_bookings b ON b.activity_id = a.id
     GROUP BY a.id, a.title, a.room
     ORDER BY attendee_count DESC, a.event_date ASC
     LIMIT 5`,
  );
  res.json({ memberCount: count, members, popularActivities });
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`BUSH API listening on http://localhost:${port}`));
