'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon';
import { api, datePart, dhakaNow, initials, meetingMessage, stages, statusColor, whatsappLink } from './lib';

const dayName = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' });
const dayNumber = new Intl.DateTimeFormat('en-GB', { day: 'numeric', timeZone: 'UTC' });
const monthName = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' });
const monthTitle = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const longDay = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dhaka' });
const dhakaHour = (iso) => new Date(new Date(iso).valueOf() + 21_600_000).getUTCHours();
const asDate = (key) => new Date(key + 'T00:00:00Z');
const periods = [['Morning', (hour) => hour < 12], ['Afternoon', (hour) => hour >= 12 && hour < 17], ['Evening', (hour) => hour >= 17]];

const stripDays = 60;
const lengths = [15, 30, 45, 60, 90];
// Times offered: 8 AM to 10 PM, Dhaka.
const dayStart = 8 * 60;
const dayEnd = 22 * 60;

function manualSlots(key, step, after) {
  const slots = [];
  for (let minute = dayStart; minute <= dayEnd; minute += step) {
    const time = String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');
    const iso = new Date(key + 'T' + time + ':00+06:00').toISOString();
    if (Date.parse(iso) > after) slots.push(iso);
  }
  return slots;
}

function range(iso, minutes) {
  const end = new Date(new Date(iso).valueOf() + minutes * 60_000);
  return clock.format(new Date(iso)) + ' – ' + clock.format(end);
}

function LeadCard({ lead, onChange }) {
  return (
    <div className="booking-leadcard">
      <span className="drawer-avatar">{initials(lead.name)}</span>
      <span className="booking-leadcard-text">
        <strong>{lead.name}</strong>
        <small>{[lead.business, lead.phone].filter(Boolean).join(' · ')}</small>
      </span>
      {onChange && <button type="button" className="text-link" onClick={onChange}>Change</button>}
    </div>
  );
}

export default function BookingDialog({ editor, data, access, onClose, refresh, setStatus }) {
  const { row, defaults = {} } = editor;
  const canLink = access('leads');

  const [leadRef, setLeadRef] = useState(row?.lead_reference ?? defaults.lead_reference ?? '');
  const [pickingLead, setPickingLead] = useState(false);
  const [title, setTitle] = useState(row?.title ?? defaults.title ?? '');
  const [length, setLength] = useState(row ? row.duration || 0 : 30);
  const [link, setLink] = useState(row?.meeting_url ?? '');
  const [day, setDay] = useState(row ? datePart(row.starts).slice(0, 10) : '');
  const [slot, setSlot] = useState(row ? new Date(row.starts).toISOString() : '');
  const [fine, setFine] = useState(() => Boolean(row) && new Date(row.starts).getUTCMinutes() % 30 !== 0);
  const stripRef = useRef(null);
  const [email, setEmail] = useState(row?.email ?? '');
  const [notes, setNotes] = useState(row?.notes ?? '');
  const [status, setStatusValue] = useState(row?.status ?? 'scheduled');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [done, setDone] = useState(null);

  const lead = leadRef ? data.orders.find((item) => item.reference === leadRef)
    || (row?.lead_reference === leadRef && row.lead_name ? { name: row.lead_name, business: row.lead_business, phone: row.lead_phone } : null) : null;
  const today = dhakaNow().toISOString().slice(0, 10);

  const strip = useMemo(() => {
    const now = Date.now();
    return Array.from({ length: stripDays }, (_, index) => {
      const date = asDate(today);
      date.setUTCDate(date.getUTCDate() + index);
      const key = date.toISOString().slice(0, 10);
      const slots = manualSlots(key, fine ? 15 : 30, now);
      return { key, date, slots };
    });
  }, [today, fine]);
  const activeDay = day || strip.find((item) => item.slots.length)?.key || today;
  const daySlots = strip.find((item) => item.key === activeDay)?.slots || [];
  // Keep the booked time visible while editing, even when it is no longer offered (taken, past, or off the grid).
  const shownSlots = slot && datePart(slot).slice(0, 10) === activeDay && !daySlots.includes(slot) ? [slot, ...daySlots].sort() : daySlots;

  // Keep the chosen day in view in the strip.
  useEffect(() => {
    stripRef.current?.querySelector('.is-on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [activeDay]);
  const scrollStrip = (direction) => stripRef.current?.scrollBy({ left: direction * stripRef.current.clientWidth * 0.8, behavior: 'smooth' });

  const ready = title.trim() && slot;
  const summary = slot ? longDay.format(asDate(datePart(slot).slice(0, 10))) + ' · ' + (length ? range(slot, length) : clock.format(new Date(slot))) : '';

  const submit = async (event) => {
    event.preventDefault();
    if (!ready || busy) return;
    const body = { title, email, notes, status, starts: datePart(slot), duration: length, meeting_url: link.trim() };
    if (canLink) body.lead_reference = leadRef;
    setBusy(true);
    setError('');
    try {
      const saved = await api('meetings' + (row ? '/' + row.id : ''), row ? 'PATCH' : 'POST', body);
      const starts = saved.starts || new Date(slot).toISOString();
      const moved = Boolean(row) && new Date(row.starts).toISOString() !== starts;
      await refresh();
      setStatus(row ? 'Changes saved.' : 'Meeting booked.');
      // Offer a WhatsApp confirmation so the client has the time (and link) right away.
      if (lead?.phone && status === 'scheduled' && (!row || moved)) {
        setDone({ starts, url: saved.meeting_url || '', duration: length, rescheduled: moved });
      } else onClose();
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };

  if (done) {
    const message = meetingMessage({ name: lead.name, ...done });
    const waLink = whatsappLink(lead.phone, message);
    return (
      <div className="record-dialog booking-dialog booking-done">
        <div className="record-head">
          <span className="record-head-icon" data-tone="green"><Icon name="check" /></span>
          <div className="record-head-text">
            <h2 id="record-title">{done.rescheduled ? 'Meeting moved' : 'Meeting booked'}</h2>
            <p>{longDay.format(asDate(datePart(done.starts).slice(0, 10))) + ' · ' + (done.duration ? range(done.starts, done.duration) : clock.format(new Date(done.starts)))}</p>
          </div>
          <button type="button" className="btn ghost icon-only" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="record-body booking-body">
          <LeadCard lead={lead} />
          <div className="booking-done-note">
            <strong>Let {lead.name} know right away</strong>
            <p>Send this confirmation on WhatsApp so the client has the time{done.url ? ' and meeting link' : ''} right away.</p>
          </div>
          <pre className="booking-done-message">{message}</pre>
        </div>
        <div className="record-foot booking-foot">
          <span className="record-foot-spacer" />
          <button type="button" className="btn outline" onClick={onClose}>Done</button>
          <a className="btn whatsapp" href={waLink} target="_blank" rel="noreferrer" onClick={() => setTimeout(onClose, 300)}><Icon name="chat" />Send on WhatsApp</a>
        </div>
      </div>
    );
  }

  if (deleting) {
    return (
      <div className="record-dialog is-deleting">
        <div className="record-head">
          <span className="record-head-icon" data-tone="danger"><Icon name="trash" /></span>
          <div className="record-head-text"><h2 id="record-title">Delete booking</h2><p>This cannot be undone.</p></div>
          <button type="button" className="btn ghost icon-only" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button>
        </div>
        <form className="record-form" onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setError('');
          try {
            await api('meetings/' + row.id, 'DELETE', { confirmation });
            onClose();
            await refresh();
            setStatus('Booking deleted.');
          } catch (failure) { setError(failure.message); }
          finally { setBusy(false); }
        }}>
          <div className="record-body">
            <div className="delete-summary"><strong>{row.title}</strong></div>
            <p id="delete-description">Type <strong>Confirm</strong> to continue.</p>
            <label className="field is-wide"><span className="field-label">Confirmation</span>
              <input autoFocus required autoComplete="off" spellCheck={false} placeholder="Confirm" aria-describedby="delete-description"
                value={confirmation} disabled={busy} onChange={(event) => setConfirmation(event.target.value)} /></label>
            <p id="delete-error" role="alert">{error}</p>
          </div>
          <div className="record-foot">
            <button type="button" className="btn outline" onClick={() => { setDeleting(false); setError(''); }}>Back</button>
            <span className="record-foot-spacer" />
            <button type="submit" className="btn danger" disabled={busy || confirmation !== 'Confirm'}><Icon name="trash" />Delete booking</button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="record-dialog booking-dialog">
      <div className="record-head">
        <span className="record-head-icon" data-tone="violet"><Icon name="calendar" /></span>
        <div className="record-head-text">
          <h2 id="record-title">{row ? 'Edit meeting' : 'Schedule a meeting'}</h2>
          <p>Pick a day and time · Dhaka time</p>
        </div>
        <button type="button" className="btn ghost icon-only" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button>
      </div>

      <form className="record-form" onSubmit={submit}>
        <div className="record-body booking-body">
          {canLink && (lead && !pickingLead
            ? <LeadCard lead={lead} onChange={() => setPickingLead(true)} />
            : (
              <label className="field">
                <span className="field-label">Lead</span>
                <select value={leadRef} autoFocus={pickingLead} onChange={(event) => { setLeadRef(event.target.value); setPickingLead(false); }}>
                  <option value="">No lead</option>
                  {data.orders.map((item) => <option key={item.reference} value={item.reference}>{[item.name, item.business].filter(Boolean).join(' · ')}</option>)}
                </select>
              </label>
            ))}

          <label className="field">
            <span className="field-label">Subject<i aria-hidden="true">*</i></span>
            <input value={title} maxLength={120} required placeholder="e.g. Discovery call" onChange={(event) => setTitle(event.target.value)} />
          </label>

          <fieldset className="field">
            <legend className="field-label">Length</legend>
            <div className="booking-lengths" role="radiogroup">
              {[...lengths, ...(length && !lengths.includes(length) ? [length] : [])].sort((x, y) => x - y).map((minutes) => (
                <button key={minutes} type="button" role="radio" aria-checked={length === minutes} className={length === minutes ? 'is-on' : undefined}
                  onClick={() => setLength(length === minutes ? 0 : minutes)}>{minutes < 60 ? minutes + ' min' : minutes / 60 + ' hr'}</button>
              ))}
            </div>
          </fieldset>

          <div className="booking-picker">
            <div className="booking-picker-head">
              <strong>{monthTitle.format(asDate(activeDay))}</strong>
              <span className="booking-picker-nav">
                <button type="button" className="btn ghost icon-only" aria-label="Earlier days" onClick={() => scrollStrip(-1)}><Icon name="chevron" className="workspace-icon is-flipped" /></button>
                <button type="button" className="btn ghost icon-only" aria-label="Later days" onClick={() => scrollStrip(1)}><Icon name="chevron" /></button>
              </span>
            </div>
            <div className="booking-days" ref={stripRef} role="listbox" aria-label="Day">
              {strip.map((item) => (
                <button key={item.key} type="button" role="option" aria-selected={activeDay === item.key} disabled={!item.slots.length}
                  className={activeDay === item.key ? 'is-on' : undefined} onClick={() => setDay(item.key)}>
                  <small>{item.key === today ? 'Today' : dayName.format(item.date)}</small>
                  <strong>{dayNumber.format(item.date)}</strong>
                  <small>{monthName.format(item.date)}</small>
                </button>
              ))}
            </div>
            <div className="booking-slots" aria-live="polite">
              {!shownSlots.length ? <p className="booking-hint">No times left on this day. Try another day.</p>
                : periods.map(([label, test]) => {
                  const group = shownSlots.filter((item) => test(dhakaHour(item)));
                  return group.length ? (
                    <div key={label} className="booking-slot-group">
                      <span className="field-label">{label}</span>
                      <div>{group.map((item) => (
                        <button key={item} type="button" aria-pressed={slot === item} className={slot === item ? 'is-on' : undefined} onClick={() => setSlot(item)}>
                          {clock.format(new Date(item))}
                        </button>
                      ))}</div>
                    </div>
                  ) : null;
                })}
              <button type="button" className="text-link booking-step" onClick={() => setFine(!fine)}>
                {fine ? 'Show times every 30 minutes' : 'Need another time? Show every 15 minutes'}
              </button>
            </div>
          </div>

          <label className="field">
            <span className="field-label">Meeting link</span>
            <input type="url" inputMode="url" value={link} maxLength={300} placeholder="https://meet.google.com/…" onChange={(event) => setLink(event.target.value)} />
            <small className="booking-hint">Google Meet, Zoom or any link. It goes into the WhatsApp confirmation.</small>
          </label>

          <div className="booking-pair">
            <label className="field">
              <span className="field-label">Client email</span>
              <input type="email" value={email} maxLength={120} placeholder="client@example.com" onChange={(event) => setEmail(event.target.value)} />
            </label>
            {row && (
              <fieldset className="field status-field">
                <legend className="field-label">Status</legend>
                <div className="status-options" role="radiogroup">
                  {Object.entries(stages.bookings).map(([key, label]) => (
                    <label key={key} className={status === key ? 'is-on' : undefined} data-color={statusColor(key)}>
                      <input type="radio" name="status" value={key} checked={status === key} onChange={() => setStatusValue(key)} />
                      <span className="status-dot" aria-hidden="true" />{label}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </div>

          <label className="field">
            <span className="field-label">Notes</span>
            <textarea rows={2} value={notes} maxLength={1000} placeholder="Agenda, what to prepare…" onChange={(event) => setNotes(event.target.value)} />
          </label>
          <p id="record-error" role="alert">{error}</p>
        </div>

        <div className="record-foot booking-foot">
          {row && <button type="button" className="btn ghost danger-text" onClick={() => { setDeleting(true); setConfirmation(''); setError(''); }}><Icon name="trash" />Delete</button>}
          <span className={'booking-summary' + (summary ? '' : ' is-empty')}>
            <Icon name="clock" />{summary || 'Pick a day and time'}
          </span>
          <button type="button" className="btn outline" onClick={onClose}>Cancel</button>
          <button className="btn dark" disabled={busy || !ready}>
            {busy ? <span className="spinner" aria-hidden="true" /> : <Icon name="check" />}
            {row ? 'Save changes' : 'Book meeting'}
          </button>
        </div>
      </form>
    </div>
  );
}
