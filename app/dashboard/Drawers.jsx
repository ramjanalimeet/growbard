'use client';

import { useState } from 'react';
import Icon from './Icon';
import { ActionButton, Badge, Modal, StageSelect } from './ui';
import { api, billingLabels, meetingMessage, whatsappLink, cents, dateLabel, dhakaTime, initials, ledgerTotal, rowsFor, stages } from './lib';


function DrawerShell({ open, onClose, labelledBy, children }) {
  return (
    <Modal open={open} onClose={onClose} className="drawer" labelledBy={labelledBy}>
      <div className="drawer-body">{children}</div>
    </Modal>
  );
}

function Field({ label, children }) {
  return (
    <div className="drawer-field">
      <dt>{label}</dt>
      <dd>{children || <span className="muted">—</span>}</dd>
    </div>
  );
}

function Section({ title, action, children }) {
  return (
    <section className="drawer-section">
      <div className="drawer-section-head"><h3>{title}</h3>{action}</div>
      {children}
    </section>
  );
}

function DeleteZone({ kind, name, onDelete }) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const matches = value.trim().toLowerCase() === String(name).trim().toLowerCase() && value.trim() !== '';
  return (
    <section className="drawer-section danger-zone">
      <div className="drawer-section-head"><h3>Delete {kind}</h3></div>
      <p>This permanently deletes the {kind}. Type <strong>{name}</strong> to confirm.</p>
      <form onSubmit={async (event) => {
        event.preventDefault();
        if (!matches) return;
        setBusy(true);
        setError('');
        try { await onDelete(value); }
        catch (failure) { setError(failure.message); setBusy(false); }
      }}>
        <input aria-label={'Type the ' + kind + ' name to confirm'} placeholder={name} autoComplete="off" spellCheck={false}
          value={value} disabled={busy} onChange={(event) => setValue(event.target.value)} />
        <button type="submit" className="btn danger" disabled={!matches || busy}><Icon name="trash" />Delete {kind}</button>
      </form>
      {error && <p className="form-error" role="alert">{error}</p>}
    </section>
  );
}

/* ---------- Lead drawer ---------- */

export function LeadDrawer({ lead, data, access, onClose, refresh, setStatus, openProject, openEditor }) {
  const project = lead && data.projects.find((item) => item.lead_reference === lead.reference);
  const meetings = lead && access('bookings') ? data.meetings.filter((item) => item.lead_reference === lead.reference) : [];
  const canBook = access('bookings', true);
  const scheduleMeeting = () => openEditor('bookings', null, {
    title: 'Meeting with ' + lead.name + (lead.business ? ' — ' + lead.business : ''), lead_reference: lead.reference,
  });
  const canEdit = access('leads', true);
  const wa = lead && whatsappLink(lead.phone);
  return (
    <DrawerShell open={Boolean(lead)} onClose={onClose} labelledBy="lead-drawer-title">
      {lead && (
        <>
          <header className="drawer-header">
            <span className="drawer-avatar">{initials(lead.name)}</span>
            <div className="drawer-title">
              <h2 id="lead-drawer-title">{lead.name}</h2>
              <p>{lead.business || 'Lead'} · {lead.reference}</p>
            </div>
            <button type="button" className="btn icon-only" aria-label="Close panel" onClick={onClose}><Icon name="close" /></button>
          </header>

          <div className="drawer-toolbar">
            {canEdit ? <StageSelect view="leads" row={lead} onSaved={refresh} onError={setStatus} /> : <Badge view="leads" status={lead.status} />}
            <a className="btn outline" href={'tel:' + lead.phone}><Icon name="phone" />Call</a>
            {wa && <a className="btn outline" href={wa} target="_blank" rel="noreferrer"><Icon name="chat" />WhatsApp</a>}
          </div>

          <Section title="Lead details">
            <dl className="drawer-fields">
              <Field label="Phone"><a href={'tel:' + lead.phone}>{lead.phone}</a></Field>
              <Field label="Business">{lead.business}</Field>
              <Field label="Area">{lead.area}</Field>
              <Field label="Category">{lead.category}</Field>
              <Field label="Received">{dhakaTime.format(new Date(lead.created))}</Field>
              <Field label="Reference"><code>{lead.reference}</code></Field>
            </dl>
          </Section>

          {(lead.utm_source || lead.utm_medium || lead.utm_campaign || lead.utm_content || lead.utm_term) && (
            <Section title="Campaign attribution">
              <dl className="drawer-fields" style={{ overflowWrap: 'anywhere' }}>
                <Field label="Source">{lead.utm_source}</Field>
                <Field label="Medium">{lead.utm_medium}</Field>
                <Field label="Campaign">{lead.utm_campaign}</Field>
                <Field label="Content">{lead.utm_content}</Field>
                <Field label="Term">{lead.utm_term}</Field>
              </dl>
            </Section>
          )}

          <Section title="Message">
            <p className="drawer-note">{lead.message || 'No message was left with this request.'}</p>
          </Section>

          {access('bookings') && (
            <Section title={'Meetings (' + meetings.length + ')'} action={canBook && meetings.length > 0 && (
              <button type="button" className="btn outline small" onClick={scheduleMeeting}><Icon name="plus" />Add</button>
            )}>
              {meetings.length ? (
                <ul className="ledger-list meeting-list">
                  {meetings.map((meeting) => (
                    <li key={meeting.id}>
                      <button type="button" disabled={!canBook} onClick={() => openEditor('bookings', meeting)}>
                        <span className="cell-avatar is-square"><Icon name="calendar" /></span>
                        <span className="ledger-main"><strong>{meeting.title}</strong><small>{[dhakaTime.format(new Date(meeting.starts)), meeting.duration ? meeting.duration + ' min' : ''].filter(Boolean).join(' · ')}</small></span>
                        <Badge view="bookings" status={meeting.status} />
                      </button>
                      {meeting.status === 'scheduled' && new Date(meeting.starts).valueOf() > Date.now() && whatsappLink(lead.phone) && (
                        <a className="meeting-wa" target="_blank" rel="noreferrer" aria-label={'Send ' + meeting.title + ' details on WhatsApp'} title="Send details on WhatsApp"
                          href={whatsappLink(lead.phone, meetingMessage({ name: lead.name, starts: meeting.starts, duration: meeting.duration, url: meeting.meeting_url }))}><Icon name="chat" /></a>
                      )}
                      {meeting.meeting_url && meeting.status === 'scheduled' && (
                        <a className="meeting-join" href={meeting.meeting_url} target="_blank" rel="noreferrer" aria-label={'Join ' + meeting.title}><Icon name="external" />Join</a>
                      )}
                    </li>
                  ))}
                </ul>
              ) : canBook ? (
                <div className="drawer-empty">
                  <p>Book a call or meeting with this lead. It shows up in Bookings.</p>
                  <ActionButton label="Schedule meeting" icon="calendar" className="btn dark" onError={setStatus} onAction={scheduleMeeting} />
                </div>
              ) : <p className="drawer-note muted">No meetings yet.</p>}
            </Section>
          )}

          {access('projects') && (
            <Section title="Project">
              {project ? (
                <button type="button" className="linked-card" onClick={() => openProject(project.id)}>
                  <span className="cell-avatar is-square"><Icon name="folder" /></span>
                  <span><strong>{project.title}</strong><small>{billingLabels[project.billing_type]} · {stages.projects[project.status]}</small></span>
                  <Icon name="chevron" />
                </button>
              ) : canEdit && access('projects', true) ? (
                <div className="drawer-empty">
                  <p>Turn this lead into a project to track billing and payments.</p>
                  <ActionButton label="Create project" icon="plus" className="btn dark" onError={setStatus} onAction={async () => {
                    await api('orders/' + lead.reference + '/project', 'POST');
                    const fresh = await refresh();
                    const created = fresh?.projects.find((item) => item.lead_reference === lead.reference);
                    setStatus('Project created from lead.');
                    if (created) openProject(created.id);
                  }} />
                </div>
              ) : <p className="drawer-note muted">No project yet.</p>}
            </Section>
          )}

          {canEdit && (
            <DeleteZone kind="lead" name={lead.name} onDelete={async (confirmation) => {
              await api('orders/' + lead.reference, 'DELETE', { confirmation });
              onClose();
              await refresh();
              setStatus('Lead deleted.');
            }} />
          )}
        </>
      )}
    </DrawerShell>
  );
}

/* ---------- Project drawer ---------- */

function ClientForm({ project, lead, canEdit, refresh, setStatus }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const defaults = {
    phone: project.client_phone || lead?.phone || '',
    email: project.client_email || '',
    company: project.client_company || lead?.business || '',
    address: project.client_address || lead?.area || '',
  };
  if (!canEdit) {
    return (
      <dl className="drawer-fields">
        <Field label="Client">{project.client}</Field>
        <Field label="Phone">{defaults.phone && <a href={'tel:' + defaults.phone}>{defaults.phone}</a>}</Field>
        <Field label="Email">{defaults.email && <a href={'mailto:' + defaults.email}>{defaults.email}</a>}</Field>
        <Field label="Company">{defaults.company}</Field>
        <Field label="Address">{defaults.address}</Field>
      </dl>
    );
  }
  return (
    <form key={JSON.stringify(defaults)} className="client-form" onSubmit={async (event) => {
      event.preventDefault();
      setBusy(true);
      setError('');
      try {
        await api('projects/' + project.id + '/client', 'PUT', Object.fromEntries(new FormData(event.currentTarget)));
        await refresh();
        setStatus('Client details saved.');
      } catch (failure) { setError(failure.message); }
      finally { setBusy(false); }
    }}>
      <div className="client-grid">
        <label>Phone<input name="phone" type="tel" maxLength={32} defaultValue={defaults.phone} placeholder="01XXXXXXXXX" /></label>
        <label>Email<input name="email" type="email" maxLength={120} defaultValue={defaults.email} placeholder="client@example.com" /></label>
        <label>Company<input name="company" maxLength={120} defaultValue={defaults.company} /></label>
        <label>Address<input name="address" maxLength={240} defaultValue={defaults.address} /></label>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="client-actions"><button className="btn outline" disabled={busy}><Icon name="check" />{busy ? 'Saving…' : 'Save client details'}</button></div>
    </form>
  );
}

function LedgerList({ rows, kind, canEdit, openEditor, empty }) {
  if (!rows.length) return <p className="drawer-note muted">{empty}</p>;
  return (
    <ul className="ledger-list">
      {rows.map((row) => (
        <li key={row.id}>
          <button type="button" disabled={!canEdit} onClick={() => openEditor(kind, row)}>
            <span className="ledger-main"><strong>{row.title}</strong><small>{dateLabel(row.booked_on)}{row.notes ? ' · ' + row.notes : ''}</small></span>
            <Badge view={kind} status={row.status} />
            <span className="ledger-amount">{cents(row.amount)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function ProjectDrawer({ project, data, access, onClose, refresh, setStatus, openEditor, openLead }) {
  const canEdit = access('projects', true);
  const lead = project?.lead_reference && data.orders?.find((row) => row.reference === project.lead_reference);
  const payments = project && access('earnings') ? rowsFor(data, 'earnings').filter((row) => row.project_id === project.id) : [];
  const costs = project && access('costs') ? rowsFor(data, 'costs').filter((row) => row.project_id === project.id) : [];
  const received = project ? ledgerTotal(data, 'earnings', (status, row) => status === 'settled' && row.project_id === project.id) : 0;
  const pending = project ? ledgerTotal(data, 'earnings', (status, row) => status === 'pending' && row.project_id === project.id) : 0;
  const paidCosts = project ? ledgerTotal(data, 'costs', (status, row) => status === 'settled' && row.project_id === project.id) : 0;
  const value = project ? (project.billing_type === 'monthly' && !project.estimated_value ? project.monthly_rate : project.estimated_value) : 0;
  const outstanding = Math.max(0, value - received);
  const progress = value > 0 ? Math.min(100, Math.round(received / value * 100)) : 0;

  return (
    <DrawerShell open={Boolean(project)} onClose={onClose} labelledBy="project-drawer-title">
      {project && (
        <>
          <header className="drawer-header">
            <span className="drawer-avatar is-square"><Icon name="folder" /></span>
            <div className="drawer-title">
              <h2 id="project-drawer-title">{project.title}</h2>
              <p>{project.client || 'No client yet'}{project.lead_reference ? ' · ' + project.lead_reference : ''}</p>
            </div>
            <button type="button" className="btn icon-only" aria-label="Close panel" onClick={onClose}><Icon name="close" /></button>
          </header>

          <div className="drawer-toolbar">
            <Badge view="projects" status={project.status} />
            <span className="drawer-chip">{billingLabels[project.billing_type]}</span>
            {canEdit && <button type="button" className="btn outline" onClick={() => openEditor('projects', project)}><Icon name="edit" />Edit project</button>}
            {access('earnings', true) && (
              <button type="button" className="btn dark" onClick={() => openEditor('earnings', null, { title: 'Payment for ' + project.title, project_id: project.id, status: 'settled' })}>
                <Icon name="plus" />Add payment
              </button>
            )}
          </div>

          {access('earnings') && (
            <section className="drawer-stats" aria-label="Project finances">
              <div><small>Project value</small><strong>{value ? cents(value) : '—'}</strong></div>
              <div><small>Received</small><strong className="is-good">{cents(received)}</strong></div>
              <div><small>Outstanding</small><strong className={outstanding ? 'is-warn' : undefined}>{value ? cents(outstanding) : '—'}</strong></div>
              {access('costs') && <div><small>Profit</small><strong>{cents(received - paidCosts)}</strong></div>}
              {value > 0 && (
                <div className="drawer-progress">
                  <span className="progress-bar is-large"><span style={{ width: progress + '%' }} /></span>
                  <small>{progress}% collected{pending ? ' · ' + cents(pending) + ' pending' : ''}</small>
                </div>
              )}
            </section>
          )}

          <Section title="Overview">
            <dl className="drawer-fields">
              <Field label="Status"><Badge view="projects" status={project.status} /></Field>
              <Field label="Billing">{billingLabels[project.billing_type]}</Field>
              {project.billing_type === 'monthly' && <Field label="Monthly rate">{project.monthly_rate ? cents(project.monthly_rate) : ''}</Field>}
              <Field label="Estimated value">{project.estimated_value ? cents(project.estimated_value) : ''}</Field>
              <Field label="Start date">{dateLabel(project.starts_on)}</Field>
              <Field label="Due date">{dateLabel(project.due)}</Field>
              {project.created && <Field label="Created">{dhakaTime.format(new Date(project.created))}</Field>}
              {lead && access('leads') && (
                <Field label="Lead"><button type="button" className="text-link" onClick={() => openLead(lead.reference)}>{lead.name}</button></Field>
              )}
            </dl>
            {project.notes && <p className="drawer-note">{project.notes}</p>}
          </Section>

          <Section title="Client details">
            <ClientForm project={project} lead={lead} canEdit={canEdit} refresh={refresh} setStatus={setStatus} />
          </Section>

          {access('earnings') && (
            <Section title={'Payments (' + payments.length + ')'} action={access('earnings', true) && (
              <button type="button" className="btn outline small" onClick={() => openEditor('earnings', null, { title: 'Payment for ' + project.title, project_id: project.id, status: 'settled' })}><Icon name="plus" />Add</button>
            )}>
              <LedgerList rows={payments} kind="earnings" canEdit={access('earnings', true)} openEditor={openEditor} empty="No payments recorded yet." />
            </Section>
          )}

          {access('costs') && (
            <Section title={'Costs (' + costs.length + ')'} action={access('costs', true) && (
              <button type="button" className="btn outline small" onClick={() => openEditor('costs', null, { title: project.title + ' cost', project_id: project.id, status: 'settled' })}><Icon name="plus" />Add</button>
            )}>
              <LedgerList rows={costs} kind="costs" canEdit={access('costs', true)} openEditor={openEditor} empty="No costs linked to this project." />
            </Section>
          )}

          {canEdit && (
            <DeleteZone kind="project" name={project.title} onDelete={async (confirmation) => {
              await api('projects/' + project.id, 'DELETE', { confirmation });
              onClose();
              await refresh();
              setStatus('Project deleted. Its payments and costs stay in the ledger.');
            }} />
          )}
        </>
      )}
    </DrawerShell>
  );
}
