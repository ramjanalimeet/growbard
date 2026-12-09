import { cancelBooking, createBooking, internationalPhone, rescheduleBooking } from './cal.mjs';

export const meetingStatuses = ['scheduled', 'done', 'cancelled'];

const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';

function invalid(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}

export function listMeetings(db) {
  return db.prepare(`SELECT m.*, ml.lead_reference, o.name AS lead_name, o.phone AS lead_phone, o.business AS lead_business,
      coalesce(d.email, '') AS email, coalesce(d.notes, '') AS notes, coalesce(d.duration, 0) AS duration,
      coalesce(d.cal_uid, '') AS cal_uid, d.cal_event_type_id, coalesce(d.meeting_url, '') AS meeting_url
    FROM meetings m
    LEFT JOIN meeting_leads ml ON ml.meeting_id = m.id
    LEFT JOIN orders o ON o.reference = ml.lead_reference
    LEFT JOIN meeting_details d ON d.meeting_id = m.id
    ORDER BY m.starts`).all();
}

function details(db, id, values) {
  return db.prepare(`INSERT INTO meeting_details (meeting_id, email, notes, duration, cal_uid, cal_event_type_id, meeting_url)
    VALUES (${id}, ?, ?, ?, ?, ?, ?) ON CONFLICT(meeting_id) DO UPDATE SET email = excluded.email, notes = excluded.notes,
    duration = excluded.duration, cal_uid = excluded.cal_uid, cal_event_type_id = excluded.cal_event_type_id, meeting_url = excluded.meeting_url`)
    .bind(values.email, values.notes, values.duration, values.cal_uid, values.cal_event_type_id, values.meeting_url);
}

// `starts` is a Dhaka wall-clock value from a datetime-local input; `slot` is an ISO time picked from Cal.com.
function parseManual(starts) {
  const date = new Date(starts + '+06:00');
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(starts) || !Number.isFinite(date.valueOf()) ||
      new Date(date.valueOf() + 21_600_000).toISOString().slice(0, 16) !== starts) return null;
  return date.toISOString();
}

function parseSlot(slot) {
  const date = new Date(slot);
  return typeof slot === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(slot) && Number.isFinite(date.valueOf()) ? date.toISOString() : null;
}

async function current(db, id) {
  return db.prepare(`SELECT m.status, m.starts, coalesce(d.cal_uid, '') AS cal_uid, d.cal_event_type_id, coalesce(d.duration, 0) AS duration,
      coalesce(d.meeting_url, '') AS meeting_url, coalesce(d.email, '') AS email, coalesce(d.notes, '') AS notes
    FROM meetings m LEFT JOIN meeting_details d ON d.meeting_id = m.id WHERE m.id = ?`).bind(id).first();
}

export async function setMeetingStatus(db, calKey, id, status) {
  if (!meetingStatuses.includes(status)) invalid('Select a valid status.');
  const meeting = await current(db, id);
  if (!meeting) invalid('Booking not found.', 404);
  if (status === 'cancelled' && meeting.status !== 'cancelled' && meeting.cal_uid) await cancelBooking(calKey, meeting.cal_uid);
  await db.prepare('UPDATE meetings SET status = ? WHERE id = ?').bind(status, id).run();
}

export async function deleteMeeting(db, calKey, id) {
  const meeting = await current(db, id);
  if (!meeting) return false;
  if (meeting.cal_uid && meeting.status === 'scheduled' && new Date(meeting.starts).valueOf() > Date.now()) {
    await cancelBooking(calKey, meeting.cal_uid);
  }
  await db.batch([
    db.prepare('DELETE FROM meeting_leads WHERE meeting_id = ?').bind(id),
    db.prepare('DELETE FROM meeting_details WHERE meeting_id = ?').bind(id),
    db.prepare('DELETE FROM meetings WHERE id = ?').bind(id),
  ]);
  return true;
}

/**
 * Creates or edits a booking. With `cal_event_type_id` and `slot` a new booking is also booked on Cal.com
 * (and an existing Cal.com booking is rescheduled when its slot changes); otherwise `starts` sets the time by hand.
 * `canSeeLeads` / `canEditLeads` come from the caller's permissions.
 */
export async function saveMeeting(db, calKey, id, body, { canSeeLeads, canEditLeads }) {
  const title = text(body.title, 120);
  const status = text(body.status, 24) || 'scheduled';
  if (!title) invalid('Enter a booking subject.');
  if (!meetingStatuses.includes(status)) invalid('Select a valid status.');
  const email = text(body.email, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalid('Enter a valid email address.');
  const notes = text(body.notes, 1000);

  // Optional link to a lead: a reference links it, an empty value unlinks it, no key leaves it alone.
  const linking = Object.hasOwn(body, 'lead_reference');
  const leadReference = linking ? text(body.lead_reference, 12).toUpperCase() : '';
  let lead = null;
  if (leadReference) {
    if (!canSeeLeads) invalid('You do not have permission to link a lead.', 403);
    if (!/^[A-F0-9]{12}$/.test(leadReference)) invalid('Select an existing lead.');
    lead = await db.prepare('SELECT name, phone, status FROM orders WHERE reference = ?').bind(leadReference).first();
    if (!lead) invalid('Select an existing lead.');
  }

  const existing = id ? await current(db, id) : null;
  if (id && !existing) invalid('Booking not found.', 404);
  const eventTypeId = Number(body.cal_event_type_id) || null;
  const slot = parseSlot(body.slot);
  const useCal = Boolean(eventTypeId) && !existing?.cal_uid;

  const record = {
    email, notes, duration: existing?.duration || 0, cal_uid: existing?.cal_uid || '',
    cal_event_type_id: existing?.cal_event_type_id ?? null, meeting_url: existing?.meeting_url || '',
  };
  let starts;
  let created = null;
  if (useCal) {
    if (!Number.isSafeInteger(eventTypeId) || eventTypeId <= 0) invalid('Select a meeting type.');
    if (!slot) invalid('Pick a time slot.');
    if (status === 'cancelled') invalid('A new Cal.com booking cannot start as cancelled.');
    const booking = await createBooking(calKey, {
      eventTypeId, start: slot, name: lead?.name || title, email, phone: internationalPhone(lead?.phone),
      title, notes, lead: leadReference,
    });
    created = booking.uid;
    starts = booking.start;
    Object.assign(record, { duration: booking.duration, cal_uid: booking.uid, cal_event_type_id: eventTypeId, meeting_url: booking.url });
  } else if (existing?.cal_uid) {
    starts = existing.starts;
    if (slot && slot !== existing.starts) {
      if (existing.status === 'cancelled' || status === 'cancelled') invalid('A cancelled Cal.com booking cannot be rescheduled.');
      const booking = await rescheduleBooking(calKey, existing.cal_uid, slot);
      starts = booking.start;
      Object.assign(record, { cal_uid: booking.uid, duration: booking.duration || record.duration, meeting_url: booking.url || record.meeting_url });
    }
    if (status === 'cancelled' && existing.status !== 'cancelled') await cancelBooking(calKey, record.cal_uid);
  } else {
    starts = parseManual(text(body.starts, 16));
    if (!starts) invalid('Enter a valid date and time.');
  }

  const link = (target) => leadReference
    ? db.prepare(`INSERT INTO meeting_leads (meeting_id, lead_reference) VALUES (${target}, ?)
        ON CONFLICT(meeting_id) DO UPDATE SET lead_reference = excluded.lead_reference`).bind(leadReference)
    : db.prepare(`DELETE FROM meeting_leads WHERE meeting_id = ${target}`);

  try {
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
  } catch (error) {
    // Keep Cal.com and the dashboard in step: undo a booking we just made if it could not be saved here.
    if (created) await cancelBooking(calKey, created, 'Could not be saved in Growbard').catch(() => {});
    throw error;
  }
  return { starts, meeting_url: record.meeting_url };
}
