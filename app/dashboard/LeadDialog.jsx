'use client';

import { useState } from 'react';
import Icon from './Icon';
import { api, initials, stages, statusColor } from './lib';

// Business types we usually work with; the field still takes anything.
const categories = ['ডেন্টাল ক্লিনিক', 'হাসপাতাল', 'ডায়াগনস্টিক সেন্টার', 'স্কিনকেয়ার', 'বিউটি পার্লার', 'ইন্টেরিয়র', 'রেস্টুরেন্ট', 'দোকান', 'কোচিং সেন্টার'];
const sources = ['Facebook', 'WhatsApp', 'Phone call', 'Referral', 'Walk-in'];

const toLatin = (value) => value.replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 2534)).replace(/[\s()-]/g, '');
const validPhone = (value) => /^(?:(?:\+?880|0)1[3-9]\d{8}|\+\d{8,15})$/.test(toLatin(value));

export default function LeadDialog({ onClose, refresh, setStatus, openLead }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [business, setBusiness] = useState('');
  const [area, setArea] = useState('');
  const [category, setCategory] = useState('');
  const [source, setSource] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatusValue] = useState('new');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const phoneOk = validPhone(phone);
  const ready = name.trim() && phoneOk;

  const submit = async (event) => {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError('');
    try {
      const note = [source && 'Source: ' + source, message.trim()].filter(Boolean).join('\n');
      const { reference } = await api('leads', 'POST', { name, phone, business, area, category, message: note, status });
      onClose();
      await refresh();
      setStatus('Lead added.');
      openLead(reference);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="record-dialog lead-dialog">
      <div className="record-head">
        <span className="record-head-icon" data-tone="blue">{name.trim() ? <b className="lead-dialog-initials">{initials(name)}</b> : <Icon name="user" />}</span>
        <div className="record-head-text">
          <h2 id="record-title">Add a lead</h2>
          <p>A client who called, messaged or walked in</p>
        </div>
        <button type="button" className="btn ghost icon-only" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button>
      </div>

      <form className="record-form" onSubmit={submit}>
        <div className="record-body lead-dialog-body">
          <div className="lead-dialog-grid">
            <label className="field">
              <span className="field-label">Name<i aria-hidden="true">*</i></span>
              <span className="lead-input"><Icon name="user" />
                <input autoFocus required maxLength={100} autoComplete="off" placeholder="e.g. Rakib Hasan" value={name} onChange={(event) => setName(event.target.value)} />
              </span>
            </label>
            <label className="field">
              <span className="field-label">Mobile / WhatsApp<i aria-hidden="true">*</i></span>
              <span className="lead-input" data-valid={phoneOk ? 'true' : undefined}><Icon name="phone" />
                <input type="tel" inputMode="tel" required maxLength={24} autoComplete="off" placeholder="01XXXXXXXXX" value={phone} onChange={(event) => setPhone(event.target.value)} />
                {phoneOk && <span className="lead-input-ok" aria-label="Number looks right"><Icon name="check" /></span>}
              </span>
            </label>
            <label className="field">
              <span className="field-label">Business</span>
              <span className="lead-input"><Icon name="folder" />
                <input maxLength={120} placeholder="e.g. Progoti Dental Care" value={business} onChange={(event) => setBusiness(event.target.value)} />
              </span>
            </label>
            <label className="field">
              <span className="field-label">Area</span>
              <span className="lead-input"><Icon name="home" />
                <input maxLength={100} placeholder="e.g. Mirpur, Dhaka" value={area} onChange={(event) => setArea(event.target.value)} />
              </span>
            </label>
          </div>

          <fieldset className="field">
            <legend className="field-label">Business type</legend>
            <div className="lead-chips">
              {categories.map((item) => (
                <button key={item} type="button" aria-pressed={category === item} className={category === item ? 'is-on' : undefined}
                  onClick={() => setCategory(category === item ? '' : item)}>{item}</button>
              ))}
              <input className="lead-chip-input" maxLength={80} placeholder="Other…" aria-label="Other business type"
                value={categories.includes(category) ? '' : category} onChange={(event) => setCategory(event.target.value)} />
            </div>
          </fieldset>

          <fieldset className="field">
            <legend className="field-label">Where did they come from?</legend>
            <div className="lead-chips">
              {sources.map((item) => (
                <button key={item} type="button" aria-pressed={source === item} className={source === item ? 'is-on' : undefined}
                  onClick={() => setSource(source === item ? '' : item)}>{item}</button>
              ))}
            </div>
          </fieldset>

          <label className="field">
            <span className="field-label">Note</span>
            <textarea rows={2} maxLength={900} placeholder="What do they need? e.g. website + Google profile, budget, best time to call" value={message} onChange={(event) => setMessage(event.target.value)} />
          </label>

          <fieldset className="field status-field">
            <legend className="field-label">Status</legend>
            <div className="status-options" role="radiogroup">
              {Object.entries(stages.leads).map(([key, label]) => (
                <label key={key} className={status === key ? 'is-on' : undefined} data-color={statusColor(key)}>
                  <input type="radio" name="status" value={key} checked={status === key} onChange={() => setStatusValue(key)} />
                  <span className="status-dot" aria-hidden="true" />{label}
                </label>
              ))}
            </div>
          </fieldset>
          <p id="record-error" role="alert">{error}</p>
        </div>

        <div className="record-foot">
          <span className="record-foot-spacer" />
          <button type="button" className="btn outline" onClick={onClose}>Cancel</button>
          <button className="btn dark" disabled={busy || !ready}>
            {busy ? <span className="spinner" aria-hidden="true" /> : <Icon name="plus" />}Add lead
          </button>
        </div>
      </form>
    </div>
  );
}
