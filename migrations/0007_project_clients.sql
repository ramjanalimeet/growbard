-- Client contact details for projects. The API also creates this table on
-- first use, so deployments that skip migrations keep working.
CREATE TABLE IF NOT EXISTS project_clients (
  project_id INTEGER PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT ''
);
