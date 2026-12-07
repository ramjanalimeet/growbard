CREATE TABLE IF NOT EXISTS orders (
  reference TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL,
  business TEXT NOT NULL, area TEXT NOT NULL, category TEXT NOT NULL,
  message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', created TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS meetings (
  id INTEGER PRIMARY KEY, title TEXT NOT NULL, starts TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled'
);

CREATE TABLE IF NOT EXISTS dashboard_sessions (
  token TEXT PRIMARY KEY, expires INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS dashboard_sessions_expiry ON dashboard_sessions (expires);

CREATE TABLE IF NOT EXISTS login_attempts (
  address TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS login_attempts_expiry ON login_attempts (expires);
