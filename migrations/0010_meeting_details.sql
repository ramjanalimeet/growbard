-- Extra booking details: invite email, notes, length and the Cal.com booking it
-- mirrors. The API also creates this table on first use, so deployments that skip
-- migrations keep working.
CREATE TABLE IF NOT EXISTS meeting_details (
  meeting_id INTEGER PRIMARY KEY REFERENCES meetings(id) ON DELETE CASCADE,
  email TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  duration INTEGER NOT NULL DEFAULT 0,
  cal_uid TEXT NOT NULL DEFAULT '',
  cal_event_type_id INTEGER,
  meeting_url TEXT NOT NULL DEFAULT ''
);
