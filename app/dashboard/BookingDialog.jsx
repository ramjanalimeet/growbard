'use client';

import { useEffect, useMemo, useState } from 'react';
import Icon from './Icon';
import { api, datePart, dhakaNow, initials, stages, statusColor } from './lib';

const dayName = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' });
const dayNumber = new Intl.DateTimeFormat('en-GB', { day: 'numeric', timeZone: 'UTC' });
const monthName = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' });
const longDay = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dhaka' });
const dhakaHour = (iso) => new Date(new Date(iso).valueOf() + 21_600_000).getUTCHours();
const asDate = (key) => new Date(key + 'T00:00:00Z');
const periods = [['Morning', (hour) => hour < 12], ['Afternoon', (hour) => hour >= 12 && hour < 17], ['Evening', (hour) => hour >= 17]];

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
  const calEnabled = Boolean(data.cal?.enabled);
  const onCal = Boolean(row?.cal_uid);
  const canLink = access('leads');

  const [leadRef, setLeadRef] = useState(row?.lead_reference ?? defaults.lead_reference ?? '');
  const [pickingLead, setPickingLead] = useState(false);
  const [title, setTitle] = useState(row?.title ?? defaults.title ?? '');
  const [mode, setMode] = useState(row ? (onCal ? 'cal' : 'manual') : calEnabled ? 'cal' : 'manual');
  const [types, setTypes] = useState(null);
  const [typeId, setTypeId] = useState(row?.cal_event_type_id ?? null);
  const [days, setDays] = useState(null);
  const [day, setDay] = useState(row ? datePart(row.starts).slice(0, 10) : '');
  const [slot, setSlot] = useState(onCal ? new Date(row.starts).toISOString() : '');
  const [starts, setStarts] = useState(row && !onCal ? datePart(row.starts) : '');
  const [email, setEmail] = useState(row?.email ?? '');
  const [notes, setNotes] = useState(row?.notes ?? '');
  const [status, setStatusValue] = useState(row?.status ?? 'scheduled');
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmation, setConfirmation] = useState('');

  const lead = leadRef ? data.orders.find((item) => item.reference === leadRef)
    || (row?.lead_reference === leadRef && row.lead_name ? { name: row.lead_name, business: row.lead_business, phone: row.lead_phone } : null) : null;
  const type = types?.find((item) => item.id === typeId);
  const length = type?.length || row?.duration || 30;
  const today = dhakaNow().toISOString().slice(0, 10);

  // Meeting types from Cal.com, once per dialog.
  useEffect(() => {
    if (!calEnabled || types) return;
    let live = true;
    api('cal/event-types').then(({ eventTypes }) => {
      if (!live) return;
      const visible = eventTypes.filter((item) => !item.hidden || item.id === row?.cal_event_type_id);
      setTypes(visible);
      setTypeId((current) => current ?? visible[0]?.id ?? null);
    }).catch((failure) => live && setLoadError(failure.message));
    return () => { live = false; };
  }, [calEnabled, types, row]);

  // Free slots for the next two weeks whenever the meeting type changes.
  useEffect(() => {
    if (mode !== 'cal' || !typeId) return;
    let live = true;
    setDays(null);
    setLoadError('');
    api('cal/slots?eventTypeId=' + typeId + '&from=' + today).then(({ days: found }) => {
      if (!live) return;
      setDays(found);
      setDay((current) => (onCal && current) || found.some((item) => item.date === current && item.slots.length) ? current
        : found.find((item) => item.slots.length)?.date || today);
    }).catch((failure) => live && setLoadError(failure.message));
    return () => { live = false; };
  }, [mode, typeId, today, onCal]);

  const strip = useMemo(() => Array.from({ length: 14 }, (_, index) => {
    const date = asDate(today);
    date.setUTCDate(date.getUTCDate() + index);
    const key = date.toISOString().slice(0, 10);
    return { key, date, slots: days?.find((item) => item.date === key)?.slots || [] };
  }), [days, today]);
  const daySlots = strip.find((item) => item.key === day)?.slots || [];
  // Keep the booked time visible while rescheduling, even when Cal.com no longer lists it as free.
  const shownSlots = onCal && slot && datePart(slot).slice(0, 10) === day && !daySlots.includes(slot) ? [slot, ...daySlots].sort() : daySlots;

  const emailRequired = mode === 'cal' && !onCal && Boolean(type?.emailRequired);
  const ready = title.trim() && (mode === 'cal' ? (onCal || typeId) && slot : starts);
  const summary = mode === 'cal' && slot
    ? longDay.format(asDate(datePart(slot).slice(0, 10))) + ' · ' + range(slot, length)
    : mode === 'manual' && starts ? longDay.format(asDate(starts.slice(0, 10))) + ' · ' + clock.format(new Date(starts + ':00+06:00')) : '';

  const submit = async (event) => {
    event.preventDefault();
    if (!ready || busy) return;
    const body = { title, email, notes, status };
    if (canLink) body.lead_reference = leadRef;
    if (mode === 'cal') {
      body.slot = slot;
      if (!onCal) body.cal_event_type_id = typeId;
    } else body.starts = starts;
    setBusy(true);
    setError('');
    try {
      await api('meetings' + (row ? '/' + row.id : ''), row ? 'PATCH' : 'POST', body);
      onClose();
      await refresh();
      setStatus(row ? 'Changes saved.' : mode === 'cal' ? 'Meeting created on Cal.com. The invite is on its way.' : 'Meeting created.');
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };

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
            <p id="delete-description">{onCal && row.status === 'scheduled' ? 'The meeting is also cancelled on Cal.com and the client is told. ' : ''}Type <strong>Confirm</strong> to continue.</p>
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
          <p>{onCal ? 'Booked on Cal.com · times in Dhaka' : mode === 'cal' ? 'Pick a free slot from your Cal.com calendar' : 'Times are in Dhaka'}</p>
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

          {onCal ? (
            <div className="booking-calnote">
              <span><Icon name="calendar" />{type ? type.title : 'Cal.com booking'}{row.duration ? ' · ' + row.duration + ' min' : ''}</span>
              {row.meeting_url && <a className="btn outline small" href={row.meeting_url} target="_blank" rel="noreferrer"><Icon name="external" />Meeting link</a>}
            </div>
          ) : calEnabled && (
            <fieldset className="field">
              <legend className="field-label">Meeting type</legend>
              <div className="booking-types" role="radiogroup">
                {(types || []).map((item) => (
                  <label key={item.id} className={mode === 'cal' && typeId === item.id ? 'is-on' : undefined}>
                    <input type="radio" name="meeting-type" checked={mode === 'cal' && typeId === item.id}
                      onChange={() => { setMode('cal'); setTypeId(item.id); setSlot(''); }} />
                    <strong>{item.title}</strong><small><Icon name="clock" />{item.length} min · Cal.com</small>
                  </label>
                ))}
                {!types && !loadError && <span className="booking-type-skeleton" aria-hidden="true" />}
                <label className={mode === 'manual' ? 'is-on' : undefined}>
                  <input type="radio" name="meeting-type" checked={mode === 'manual'} onChange={() => { setMode('manual'); setSlot(''); }} />
                  <strong>Custom time</strong><small><Icon name="edit" />Not on Cal.com</small>
                </label>
              </div>
            </fieldset>
          )}

          {mode === 'cal' ? (
            <div className="booking-picker">
              <div className="booking-days" role="listbox" aria-label="Day">
                {strip.map((item) => (
                  <button key={item.key} type="button" role="option" aria-selected={day === item.key} disabled={days !== null && !item.slots.length}
                    className={day === item.key ? 'is-on' : undefined} onClick={() => setDay(item.key)}>
                    <small>{item.key === today ? 'Today' : dayName.format(item.date)}</small>
                    <strong>{dayNumber.format(item.date)}</strong>
                    <small>{days === null ? monthName.format(item.date) : item.slots.length ? item.slots.length + ' free' : 'Full'}</small>
                  </button>
                ))}
              </div>
              <div className="booking-slots" aria-live="polite">
                {loadError ? <p className="booking-hint is-error">{loadError}</p>
                  : days === null ? <div className="booking-slot-skeleton" aria-label="Loading free times">{Array.from({ length: 8 }, (_, index) => <span key={index} />)}</div>
                  : !shownSlots.length ? <p className="booking-hint">No free times on this day. Try another day.</p>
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
              </div>
            </div>
          ) : (
            <label className="field">
              <span className="field-label">Date and time (Dhaka)<i aria-hidden="true">*</i></span>
              <input type="datetime-local" required value={starts} onChange={(event) => setStarts(event.target.value)} />
            </label>
          )}

          <div className="booking-pair">
            <label className="field">
              <span className="field-label">Client email{emailRequired && <i aria-hidden="true">*</i>}</span>
              <input type="email" value={email} maxLength={120} required={emailRequired} placeholder="client@example.com" onChange={(event) => setEmail(event.target.value)} />
              {mode === 'cal' && !onCal && <small className="booking-hint">Cal.com sends the invite and calendar event here.</small>}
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
            <Icon name="clock" />{summary || (mode === 'cal' ? 'Pick a time' : 'Choose a date and time')}
          </span>
          <button type="button" className="btn outline" onClick={onClose}>Cancel</button>
          <button className="btn dark" disabled={busy || !ready}>
            {busy ? <span className="spinner" aria-hidden="true" /> : <Icon name="check" />}
            {row ? 'Save changes' : mode === 'cal' ? 'Book meeting' : 'Create'}
          </button>
        </div>
      </form>
    </div>
  );
}
