export const meetingStatuses = ['scheduled', 'done', 'cancelled'];

const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';

function invalid(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}

export function listMeetings(db) {
  return db.prepare(`SELECT m.*, ml.lead_reference, o.name AS lead_name, o.phone AS lead_phone, o.business AS lead_business,
      coalesce(d.email, '') AS email, coalesce(d.notes, '') AS notes, coalesce(d.duration, 0) AS duration,
      coalesce(d.meeting_url, '') AS meeting_url
    FROM meetings m
    LEFT JOIN meeting_leads ml ON ml.meeting_id = m.id
    LEFT JOIN orders o ON o.reference = ml.lead_reference
    LEFT JOIN meeting_details d ON d.meeting_id = m.id
    ORDER BY m.starts`).all();
}

// Older bookings may carry Cal.com ids from before bookings were made by hand; they are kept as they are.
function details(db, id, values) {
  return db.prepare(`INSERT INTO meeting_details (meeting_id, email, notes, duration, meeting_url)
    VALUES (${id}, ?, ?, ?, ?) ON CONFLICT(meeting_id) DO UPDATE SET email = excluded.email, notes = excluded.notes,
    duration = excluded.duration, meeting_url = excluded.meeting_url`)
    .bind(values.email, values.notes, values.duration, values.meeting_url);
}

// `starts` is a Dhaka wall-clock value, YYYY-MM-DDTHH:MM.
function parseStarts(starts) {
  const date = new Date(starts + '+06:00');
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(starts) || !Number.isFinite(date.valueOf()) ||
      new Date(date.valueOf() + 21_600_000).toISOString().slice(0, 16) !== starts) return null;
  return date.toISOString();
}

function parseLink(value) {
  const link = text(value, 300);
  if (!link) return '';
  try {
    const url = new URL(link);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.toString();
  } catch {}
  return invalid('Enter a valid meeting link, starting with https://.');
}

export async function setMeetingStatus(db, id, status) {
  if (!meetingStatuses.includes(status)) invalid('Select a valid status.');
  const updated = await db.prepare('UPDATE meetings SET status = ? WHERE id = ?').bind(status, id).run();
  if (!updated.meta.changes) invalid('Booking not found.', 404);
}

export async function deleteMeeting(db, id) {
  const meeting = await db.prepare('SELECT id FROM meetings WHERE id = ?').bind(id).first();
  if (!meeting) return false;
  await db.batch([
    db.prepare('DELETE FROM meeting_leads WHERE meeting_id = ?').bind(id),
    db.prepare('DELETE FROM meeting_details WHERE meeting_id = ?').bind(id),
    db.prepare('DELETE FROM meetings WHERE id = ?').bind(id),
  ]);
  return true;
}

/**
 * Creates or edits a booking. `starts` is the Dhaka date and time; `duration` (minutes) and `meeting_url` are optional.
 * `canSeeLeads` / `canEditLeads` come from the caller's permissions.
 */
export async function saveMeeting(db, id, body, { canSeeLeads, canEditLeads }) {
  const title = text(body.title, 120);
  const status = text(body.status, 24) || 'scheduled';
  if (!title) invalid('Enter a booking subject.');
  if (!meetingStatuses.includes(status)) invalid('Select a valid status.');
  const starts = parseStarts(text(body.starts, 16));
  if (!starts) invalid('Enter a valid date and time.');
  const email = text(body.email, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalid('Enter a valid email address.');
  const duration = Number(body.duration) || 0;
  if (!Number.isInteger(duration) || duration < 0 || duration > 480) invalid('Select a valid length.');
  const record = { email, notes: text(body.notes, 1000), duration, meeting_url: parseLink(body.meeting_url) };

  // Optional link to a lead: a reference links it, an empty value unlinks it, no key leaves it alone.
  const linking = Object.hasOwn(body, 'lead_reference');
  const leadReference = linking ? text(body.lead_reference, 12).toUpperCase() : '';
  let lead = null;
  if (leadReference) {
    if (!canSeeLeads) invalid('You do not have permission to link a lead.', 403);
    if (!/^[A-F0-9]{12}$/.test(leadReference)) invalid('Select an existing lead.');
    lead = await db.prepare('SELECT status FROM orders WHERE reference = ?').bind(leadReference).first();
    if (!lead) invalid('Select an existing lead.');
  }
  if (id && !await db.prepare('SELECT id FROM meetings WHERE id = ?').bind(id).first()) invalid('Booking not found.', 404);

  const link = (target) => leadReference
    ? db.prepare(`INSERT INTO meeting_leads (meeting_id, lead_reference) VALUES (${target}, ?)
        ON CONFLICT(meeting_id) DO UPDATE SET lead_reference = excluded.lead_reference`).bind(leadReference)
    : db.prepare(`DELETE FROM meeting_leads WHERE meeting_id = ${target}`);

  if (id) {
    const statements = [db.prepare('UPDATE meetings SET title = ?, starts = ?, status = ? WHERE id = ?').bind(title, starts, status, id), details(db, id, record)];
    if (linking) statements.push(link(id));
    await db.batch(statements);
  } else {
    const statements = [db.prepare('INSERT INTO meetings (title, starts, status) VALUES (?, ?, ?)').bind(title, starts, status),
      details(db, '(SELECT max(id) FROM meetings)', record)];
    if (leadReference) {
      statements.push(link('(SELECT max(id) FROM meetings)'));
      // Booking a meeting means the lead has been reached: move a new lead to Contacted.
      if (lead.status === 'new' && canEditLeads) {
        statements.push(db.prepare("UPDATE orders SET status = 'contacted' WHERE reference = ? AND status = 'new'").bind(leadReference));
      }
    }
    await db.batch(statements);
  }
  return { starts, meeting_url: record.meeting_url };
}
