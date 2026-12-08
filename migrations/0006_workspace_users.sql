CREATE TABLE IF NOT EXISTS workspace_users (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  permissions TEXT NOT NULL DEFAULT '{}',
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0, 1)),
  session_version INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE dashboard_sessions ADD COLUMN user_id INTEGER REFERENCES workspace_users(id);
ALTER TABLE dashboard_sessions ADD COLUMN user_version INTEGER;
