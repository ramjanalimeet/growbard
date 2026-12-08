-- Cost categories (Meta Ads, Google Ads, software, ...). The API also creates
-- this table on first use, so deployments that skip migrations keep working.
CREATE TABLE IF NOT EXISTS ledger_categories (
  ledger_id INTEGER PRIMARY KEY REFERENCES ledger(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'general'
);
