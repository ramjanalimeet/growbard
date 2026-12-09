-- Links a booking (meeting) to the lead it was scheduled for. The API also
-- creates this table on first use, so deployments that skip migrations keep working.
CREATE TABLE IF NOT EXISTS meeting_leads (
  meeting_id INTEGER PRIMARY KEY REFERENCES meetings(id) ON DELETE CASCADE,
  lead_reference TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS meeting_leads_lead ON meeting_leads (lead_reference);
