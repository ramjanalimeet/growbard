ALTER TABLE projects ADD COLUMN billing_type TEXT NOT NULL DEFAULT 'one_time' CHECK (billing_type IN ('one_time', 'monthly'));
ALTER TABLE projects ADD COLUMN starts_on TEXT NOT NULL DEFAULT '';
ALTER TABLE projects ADD COLUMN monthly_rate INTEGER NOT NULL DEFAULT 0 CHECK (monthly_rate >= 0);
ALTER TABLE projects ADD COLUMN estimated_value INTEGER NOT NULL DEFAULT 0 CHECK (estimated_value >= 0);
