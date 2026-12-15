-- BUSH database schema for MariaDB/MySQL.
-- Run with: mariadb -u root < database/schema.sql
-- (or open a `mariadb` shell and run `SOURCE database/schema.sql;`)
--
-- IMPORTANT — this is different from Supabase/Postgres in one big way:
-- MariaDB has no row-level security (RLS). Supabase enforced "members can
-- only see their own booking" and "only admins can write news/activities"
-- inside the database itself. Here, ALL of that access control has to be
-- enforced by whatever backend API sits in front of this database — the
-- database alone will happily let any query touch any row. Use fake test
-- accounts and data only until that backend access control is actually in
-- place.

CREATE DATABASE IF NOT EXISTS bush_demo
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE bush_demo;

-- Members. There is no separate "auth" system here (no Supabase Auth) —
-- this table holds the login credentials (password_hash) as well as the
-- profile/registration data. A future backend API is responsible for
-- hashing passwords (e.g. bcrypt) before they ever reach this table.
CREATE TABLE IF NOT EXISTS users (
  id              UUID NOT NULL DEFAULT UUID() PRIMARY KEY,
  email           VARCHAR(255) NOT NULL UNIQUE,
  password_hash   VARCHAR(255) NOT NULL,
  full_name       VARCHAR(120) NOT NULL DEFAULT '',
  birth_date      DATE NULL,
  phone           VARCHAR(30) NULL,
  guardian_name   VARCHAR(120) NULL,
  guardian_phone  VARCHAR(30) NULL,
  guardian_consent_given TINYINT(1) NOT NULL DEFAULT 0,
  guardian_consent_at    DATETIME NULL,
  role            ENUM('member', 'admin') NOT NULL DEFAULT 'member',
  email_verified  TINYINT(1) NOT NULL DEFAULT 0,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE = InnoDB;

-- MariaDB's CHECK constraints must be deterministic, so they can't call
-- CURDATE()/NOW() (unlike the Postgres CHECK we used with Supabase). The
-- guardian-for-minors rule is enforced here with triggers instead, which
-- run the same check at the time of INSERT/UPDATE and can reject the row.
DELIMITER $$

CREATE TRIGGER trg_users_guardian_insert
BEFORE INSERT ON users
FOR EACH ROW
BEGIN
  IF NEW.guardian_consent_given = 1 AND NEW.guardian_consent_at IS NULL THEN
    SET NEW.guardian_consent_at = NOW();
  END IF;
  IF NEW.birth_date IS NOT NULL
     AND TIMESTAMPDIFF(YEAR, NEW.birth_date, CURDATE()) < 18
     AND (
       NEW.guardian_name IS NULL OR NEW.guardian_name = ''
       OR NEW.guardian_phone IS NULL OR NEW.guardian_phone = ''
       OR NEW.guardian_consent_given = 0
     ) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Members under 18 need guardian name, phone and digital consent';
  END IF;
END$$

CREATE TRIGGER trg_users_guardian_update
BEFORE UPDATE ON users
FOR EACH ROW
BEGIN
  IF NEW.guardian_consent_given = 1 AND (OLD.guardian_consent_given = 0 OR OLD.guardian_consent_given IS NULL) THEN
    SET NEW.guardian_consent_at = NOW();
  END IF;
  IF NEW.birth_date IS NOT NULL
     AND TIMESTAMPDIFF(YEAR, NEW.birth_date, CURDATE()) < 18
     AND (
       NEW.guardian_name IS NULL OR NEW.guardian_name = ''
       OR NEW.guardian_phone IS NULL OR NEW.guardian_phone = ''
       OR NEW.guardian_consent_given = 0
     ) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Members under 18 need guardian name, phone and digital consent';
  END IF;
END$$

DELIMITER ;

CREATE TABLE IF NOT EXISTS news_posts (
  id           UUID NOT NULL DEFAULT UUID() PRIMARY KEY,
  title        VARCHAR(120) NOT NULL,
  body         TEXT NOT NULL,
  author_name  VARCHAR(120) NOT NULL DEFAULT 'BUSH',
  published    TINYINT(1) NOT NULL DEFAULT 1,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_news_title_len CHECK (CHAR_LENGTH(title) BETWEEN 1 AND 120),
  CONSTRAINT chk_news_body_len CHECK (CHAR_LENGTH(body) BETWEEN 1 AND 4000)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS activities (
  id          UUID NOT NULL DEFAULT UUID() PRIMARY KEY,
  title       VARCHAR(120) NOT NULL,
  room        VARCHAR(100) NOT NULL,
  event_date  DATE NOT NULL,
  event_time  TIME NOT NULL DEFAULT '18:00:00',
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_activity_title_len CHECK (CHAR_LENGTH(title) BETWEEN 1 AND 120)
) ENGINE = InnoDB;

CREATE INDEX idx_activities_room ON activities(room);

CREATE TABLE IF NOT EXISTS activity_bookings (
  id           UUID NOT NULL DEFAULT UUID() PRIMARY KEY,
  activity_id  UUID NOT NULL,
  user_id      UUID NOT NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_activity_user (activity_id, user_id),
  CONSTRAINT fk_booking_activity FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE,
  CONSTRAINT fk_booking_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE INDEX idx_bookings_user ON activity_bookings(user_id);

-- Aggregate-only view: everyone is allowed to know *how many* are signed up
-- for an activity. Who specifically is signed up (names/contacts) should
-- only ever be queried by the backend for an authenticated admin — there is
-- no database-level wall against that here, it's on the API layer to enforce.
CREATE OR REPLACE VIEW activity_attendance_counts AS
SELECT activity_id, COUNT(*) AS attendee_count
FROM activity_bookings
GROUP BY activity_id;

-- Promote an account to admin only after it has registered through the app.
-- Replace the email and run this manually, it's never automatic:
-- UPDATE users SET role = 'admin' WHERE email = 'admin@bush.demo';
