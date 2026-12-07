CREATE TABLE IF NOT EXISTS fund_deposits (
  id INTEGER PRIMARY KEY,
  request_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK(amount > 0),
  booked_on TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT ''
);
