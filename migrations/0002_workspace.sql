CREATE TABLE IF NOT EXISTS employees (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'active',
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY, title TEXT NOT NULL, client TEXT NOT NULL DEFAULT '',
  lead_reference TEXT UNIQUE, due TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'planned', notes TEXT NOT NULL DEFAULT ''
);

INSERT OR IGNORE INTO projects (title, client, lead_reference, status, notes)
SELECT coalesce(nullif(business, ''), name), name, reference,
       CASE status WHEN 'completed' THEN 'completed' ELSE 'active' END, message
FROM orders WHERE status IN ('in_progress', 'completed');

CREATE TABLE IF NOT EXISTS ledger (
  id INTEGER PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('earnings','costs')),
  title TEXT NOT NULL, amount INTEGER NOT NULL CHECK(amount > 0),
  booked_on TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
  project_id INTEGER REFERENCES projects(id), notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS offer_content (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  headline TEXT NOT NULL, description TEXT NOT NULL, button TEXT NOT NULL
);
