ALTER TABLE projects ADD COLUMN created TEXT NOT NULL DEFAULT '';

CREATE TRIGGER IF NOT EXISTS detach_ledger_before_project_delete
BEFORE DELETE ON projects
BEGIN
  UPDATE ledger SET project_id = NULL WHERE project_id = OLD.id;
END;
