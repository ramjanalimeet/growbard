// Cal.com API v2 client. The key comes from the CAL_API_KEY Worker secret and never reaches the browser.
const base = 'https://api.cal.com/v2';
const versions = { eventTypes: '2026-06-12', slots: '2024-09-04', bookings: '2026-02-25' };
export const calTimeZone = 'Asia/Dhaka';

function failure(message, status = 502) {
  return Object.assign(new Error(message), { status });
}

async function call(key, path, version, { method = 'GET', body, query } = {}) {
  if (!key) throw failure('Cal.com is not connected. Add the CAL_API_KEY secret to the Worker.', 503);
  const url = new URL(base + path);
  for (const [name, value] of Object.entries(query || {})) if (value != null) url.searchParams.set(name, String(value));
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: { Authorization: 'Bearer ' + key, 'cal-api-version': version, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw failure('Could not reach Cal.com. Please try again.');
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.status === 'error') {
    const detail = payload.error?.message || payload.message;
    const message = Array.isArray(detail) ? detail.join(' ') : detail;
    throw Object.assign(failure('Cal.com: ' + (message || 'request failed (' + response.status + ').'), response.status >= 500 ? 502 : 400),
      { calStatus: response.status });
  }
  return payload.data;
}

// Bangladeshi numbers are stored as 01XXXXXXXXX, 8801… or +8801…; Cal.com wants international format.
export function internationalPhone(phone) {
  const digits = String(phone || '').replace(/[^\d+]/g, '');
  if (/^\+\d{8,15}$/.test(digits)) return digits;
  if (/^880\d{10}$/.test(digits)) return '+' + digits;
  if (/^01\d{9}$/.test(digits)) return '+88' + digits;
  return '';
}

export async function listEventTypes(key) {
  const rows = await call(key, '/event-types', versions.eventTypes);
  return (rows || []).map((row) => {
    const fields = row.bookingFields || [];
    const email = fields.find((item) => item.slug === 'email' || item.type === 'email');
    return {
      id: row.id, slug: row.slug, title: row.title, length: row.lengthInMinutes, hidden: Boolean(row.hidden),
      url: row.bookingUrl || '', emailRequired: email ? Boolean(email.required) && !email.hidden : false,
    };
  });
}

// Free slots for the next `days` days, grouped by Dhaka date: [{ date, slots: [iso, …] }].
export async function listSlots(key, eventTypeId, from, days = 30) {
  const end = new Date(from + 'T00:00:00Z');
  end.setUTCDate(end.getUTCDate() + days - 1);
  const data = await call(key, '/slots', versions.slots, {
    query: { eventTypeId, start: from, end: end.toISOString().slice(0, 10), timeZone: calTimeZone },
  });
  return Object.entries(data || {}).sort(([a], [b]) => a.localeCompare(b)).map(([date, slots]) => ({
    date, slots: slots.map((slot) => new Date(typeof slot === 'string' ? slot : slot.start).toISOString()),
  }));
}

function summary(booking) {
  const url = booking.meetingUrl || (/^https?:\/\//.test(booking.location || '') ? booking.location : '');
  return { uid: booking.uid, start: new Date(booking.start).toISOString(), duration: booking.duration || 0, url };
}

export async function createBooking(key, { eventTypeId, start, name, email, phone, title, notes, lead }) {
  const attendee = { name, timeZone: calTimeZone, language: 'en' };
  if (email) attendee.email = email;
  if (phone) attendee.phoneNumber = phone;
  const responses = { title };
  if (notes) responses.notes = notes;
  const booking = await call(key, '/bookings', versions.bookings, {
    method: 'POST',
    body: { eventTypeId, start, attendee, bookingFieldsResponses: responses, metadata: lead ? { growbard_lead: lead } : {} },
  });
  return summary(Array.isArray(booking) ? booking[0] : booking);
}

export async function rescheduleBooking(key, uid, start) {
  const booking = await call(key, '/bookings/' + encodeURIComponent(uid) + '/reschedule', versions.bookings, {
    method: 'POST', body: { start, reschedulingReason: 'Rescheduled from the Growbard dashboard' },
  });
  return summary(booking);
}

export async function cancelBooking(key, uid, reason = 'Cancelled from the Growbard dashboard') {
  try {
    await call(key, '/bookings/' + encodeURIComponent(uid) + '/cancel', versions.bookings, { method: 'POST', body: { cancellationReason: reason } });
  } catch (error) {
    // Already cancelled, in the past, or removed on Cal.com: nothing left to cancel there.
    if ([400, 404, 409, 410].includes(error.calStatus)) return;
    throw error;
  }
}
