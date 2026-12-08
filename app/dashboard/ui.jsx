'use client';

import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { api, stages, statusColor } from './lib';

/* ---------- Small building blocks ---------- */

export function Modal({ open, onClose, className, labelledBy, children }) {
  const ref = useRef(null);
  const openRef = useRef(open);
  openRef.current = open;
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} className={className} aria-labelledby={labelledBy} onClose={() => { if (openRef.current) onClose(); }}>
      {open ? children : null}
    </dialog>
  );
}

export function ActionButton({ label, icon, onAction, onError, className = 'btn outline' }) {
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" className={className} disabled={busy} onClick={async () => {
      setBusy(true);
      try { await onAction(); }
      catch (error) { onError?.(error.message); }
      finally { setBusy(false); }
    }}>
      {icon && <Icon name={icon} />}{label}
    </button>
  );
}

export function Badge({ view, status }) {
  return <span className="workspace-chip" data-color={statusColor(status)}>{stages[view][status] || status}</span>;
}

export function Detail({ label, caption }) {
  return <div>{label}{caption ? <small>{caption}</small> : null}</div>;
}

export function StageSelect({ view, row, onSaved, onError }) {
  const [value, setValue] = useState(row.status);
  const [busy, setBusy] = useState(false);
  useEffect(() => setValue(row.status), [row.status]);
  return (
    <select className="workspace-stage" aria-label="Status" data-color={statusColor(value)} value={value} disabled={busy}
      onChange={async (event) => {
        const next = event.target.value;
        setValue(next);
        setBusy(true);
        try {
          await api(view === 'leads' ? 'orders/' + row.reference : 'meetings/' + row.id, 'PATCH', { status: next });
          await onSaved();
        } catch (error) {
          setValue(row.status);
          onError(error.message);
        } finally {
          setBusy(false);
        }
      }}>
      {Object.entries(stages[view]).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select>
  );
}

