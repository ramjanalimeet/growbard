'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon';
import { ActionButton, Badge, Detail, Modal, StageSelect } from './ui';
import { LeadDrawer, ProjectDrawer } from './Drawers';
import BookingDialog from './BookingDialog';
import LeadDialog from './LeadDialog';
import {
  api, billingLabels, canAccess, categoryColor, costCategories, costCategoryGroups, marketingCategories, cents, clockTime, datePart, dateLabel, dhakaNow, dhakaTime, digits, emptyCopy,
  fieldsByView, formatMoney, headerKind, headers, initials, ledgerFields, pageEmoji, statusColor, ledgerTotal, monthLabel, moneyHeaders, navGroups,
  routes, rowsFor, stages, titles, tone, tones, userSections, viewCopy, viewIcons, views, meetingMessage, whatsappLink,
} from './lib';

const aliases = { orders: 'leads', contacts: 'leads', meetings: 'bookings' };
const badgeMonth = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'Asia/Dhaka' });
const badgeDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', timeZone: 'Asia/Dhaka' });
const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Dhaka' });
const shortDay = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'Asia/Dhaka' });
// +8801712345678 → 01712345678 so Bangladeshi numbers read the way people say them
const localPhone = (phone) => String(phone || '').replace(/^\+?880(?=1\d{9}$)/, '0');
// "Just now", "25m ago", "3h ago", "Yesterday", "Mon", "9 Dec": short enough for a phone card
function timeAgo(value, now = Date.now()) {
  const date = new Date(value);
  const minutes = Math.floor((now - date) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return minutes + 'm ago';
  if (minutes < 24 * 60) return Math.floor(minutes / 60) + 'h ago';
  if (minutes < 48 * 60) return 'Yesterday';
  if (minutes < 7 * 24 * 60) return shortDay.format(date);
  return shortDate.format(date);
}
const shortWhen = new Intl.DateTimeFormat('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dhaka' });

function hashView() {
  const candidate = typeof location === 'undefined' ? '' : location.hash.slice(1);
  const view = Object.hasOwn(aliases, candidate) ? aliases[candidate] : candidate;
  if (Object.hasOwn(views, view)) return view;
  // On phones the dashboard opens straight on the leads list.
  return typeof matchMedia !== 'undefined' && matchMedia('(max-width: 740px)').matches ? 'leads' : 'overview';
}

function go(view) {
  if (location.hash.slice(1) !== view) location.hash = view;
}

/* ---------- Login ---------- */

function LoginView({ onSignedIn }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reveal, setReveal] = useState(false);
  const points = [
    ['inbox', 'Every lead in one inbox', 'From the first message on your website to a signed project.'],
    ['folder', 'Projects with their money', 'Client details, payments and costs side by side.'],
    ['balance', 'Your fund at a glance', 'Income, Meta and Google ad spend, and what is left.'],
  ];
  return (
    <main className="login-view">
      <section className="login-brand" aria-label="About Growbard">
        <a className="login-logo" href="/offer"><img src="/assets/growbard-mark.svg" width="34" height="34" alt="" /><strong>Growbard</strong></a>
        <div className="login-brand-copy">
          <h2>Leads, projects and finance in one calm place.</h2>
          <ul className="login-points">
            {points.map(([icon, title, text]) => (
              <li key={title}><span className="login-point-icon"><Icon name={icon} /></span><span><strong>{title}</strong><small>{text}</small></span></li>
            ))}
          </ul>
        </div>
        <div className="login-preview" aria-hidden="true">
          <div><small>New leads</small><strong>24</strong><i style={{ width: '72%' }} /></div>
          <div><small>Income this month</small><strong>৳1,84,500</strong><i style={{ width: '58%' }} /></div>
          <div><small>Marketing spend</small><strong>৳22,300</strong><i style={{ width: '34%' }} /></div>
        </div>
      </section>
      <section className="login-side">
        <form className="login-card" onSubmit={async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          setBusy(true);
          setError('');
          try {
            await api('login', 'POST', Object.fromEntries(new FormData(form)));
            form.reset();
            await onSignedIn();
          } catch (failure) { setError(failure.message); }
          finally { setBusy(false); }
        }}>
          <a className="login-logo is-compact" href="/offer"><img src="/assets/growbard-mark.svg" width="30" height="30" alt="" /><strong>Growbard</strong></a>
          <div className="login-heading">
            <h1>Welcome back</h1>
            <p>Sign in to your Growbard workspace.</p>
          </div>
          <label>Username
            <span className="login-input"><Icon name="user" />
              <input name="username" maxLength={254} autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="Username or email" autoFocus /></span>
          </label>
          <label>Password
            <span className="login-input"><Icon name="lock" />
              <input name="password" type={reveal ? 'text' : 'password'} required autoComplete="current-password" placeholder="Your password" />
              <button type="button" className="login-reveal" onClick={() => setReveal((value) => !value)} aria-label={reveal ? 'Hide password' : 'Show password'}>{reveal ? 'Hide' : 'Show'}</button>
            </span>
          </label>
          <p id="login-error" role="alert">{error}</p>
          <button className="btn dark login-submit" disabled={busy}>{busy ? <><span className="spinner" aria-hidden="true" />Signing in…</> : <>Sign in<Icon name="arrow" /></>}</button>
          <p className="login-foot"><Icon name="check" />Secure sign-in · Asia/Dhaka</p>
          <a className="login-back" href="/offer"><Icon name="external" />Back to website</a>
        </form>
      </section>
    </main>
  );
}

/* ---------- Search palette (Ctrl+K) ---------- */

function SearchPalette({ open, onClose, data, access, current, onSearch, onOpenRecord }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const sections = Object.keys(views).filter((view) => access(view) && (!needle || views[view].toLowerCase().includes(needle)))
      .map((view) => ({ key: 'view-' + view, icon: viewIcons[view], label: views[view], hint: 'Page', view }));
    if (!needle) return sections;
    const records = [];
    const add = (view, label, hint, row) => records.length < 8 && records.push({ key: view + records.length, icon: viewIcons[view], label, hint, view, search: label, row });
    if (access('leads')) for (const row of data.orders) if ([row.name, row.business, row.phone, row.reference].some((v) => String(v ?? '').toLowerCase().includes(needle))) add('leads', row.name, 'Lead', row);
    if (access('projects')) for (const row of data.projects) if ([row.title, row.client].some((v) => String(v ?? '').toLowerCase().includes(needle))) add('projects', row.title, 'Project', row);
    if (access('bookings')) for (const row of data.meetings) if (String(row.title).toLowerCase().includes(needle)) add('bookings', row.title, 'Booking');
    const inCurrent = ['leads', 'bookings', 'projects', 'earnings', 'costs'].includes(current)
      ? [{ key: 'search-current', icon: 'search', label: 'Search “' + query.trim() + '”', hint: 'in ' + views[current], view: current, search: query.trim() }] : [];
    return [...inCurrent, ...records, ...sections];
  }, [query, data, access, current]);

  useEffect(() => { if (open) { setQuery(''); setActive(0); } }, [open]);

  const choose = (item) => {
    if (!item) return;
    if (item.row) onOpenRecord(item.view, item.row);
    else onSearch(item.view, item.search || '');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} className="search-dialog" labelledBy="search-title">
      <h2 id="search-title" className="visually-hidden">Search</h2>
      <div className="search-field">
        <Icon name="search" />
        <input autoFocus type="text" autoComplete="off" spellCheck={false} placeholder="Search leads, projects, bookings or pages…" aria-label="Search"
          role="combobox" aria-expanded="true" aria-controls="search-results" aria-autocomplete="list" value={query}
          aria-activedescendant={results[active] ? 'search-' + results[active].key : undefined}
          onChange={(event) => { setQuery(event.target.value); setActive(0); }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') { event.preventDefault(); setActive((i) => Math.min(i + 1, results.length - 1)); }
            else if (event.key === 'ArrowUp') { event.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
            else if (event.key === 'Enter') { event.preventDefault(); choose(results[active]); }
            else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(); }
          }} />
        <kbd>esc</kbd>
      </div>
      <p className="search-section">{query.trim() ? 'Results' : 'Jump to'}</p>
      <ul id="search-results" className="search-results" role="listbox" aria-label="Results">
        {results.length ? results.map((item, index) => (
          <li key={item.key} id={'search-' + item.key} role="option" aria-selected={index === active}
            onClick={() => choose(item)} onMouseMove={() => setActive(index)}>
            <span className="search-icon" aria-hidden="true"><Icon name={item.icon} /></span>
            <span className="search-label">{item.label}</span>
            <small>{item.hint}</small>
            {index === active && <span className="search-enter" aria-hidden="true">↵</span>}
          </li>
        )) : <li className="search-empty">No results</li>}
      </ul>
      <div className="search-footer"><span><kbd>↑</kbd><kbd>↓</kbd> to navigate</span><span><kbd>↵</kbd> to open</span></div>
    </Modal>
  );
}

/* ---------- Metrics, chart and overview ---------- */

function buildMetrics(data, current, period) {
  const total = (kind, include) => ledgerTotal(data, kind, include);
  const isSettled = (status) => status === 'settled';
  const earnings = total('earnings', isSettled);
  const deposits = data.deposits.reduce((sum, row) => sum + row.amount, 0);
  const active = data.projects.filter((row) => ['active', 'review'].includes(row.status));
  const planned = data.projects.filter((row) => row.status === 'planned');
  const projectIncome = total('earnings', (status, row) => status === 'settled' && row.project_id != null);
  if (current === 'leads') {
    const leads = data.orders;
    const thisMonth = datePart(new Date().toISOString()).slice(0, 7);
    const converted = leads.filter((row) => row.status === 'completed' || data.projects.some((project) => project.lead_reference === row.reference)).length;
    return [
      ['Total leads', 'inbox', '', digits.format(leads.length), digits.format(leads.filter((row) => datePart(row.created).startsWith(thisMonth)).length) + ' this month'],
      ['New', 'clock', '', digits.format(leads.filter((row) => row.status === 'new').length), 'Waiting for first contact'],
      ['In progress', 'chat', '', digits.format(leads.filter((row) => ['contacted', 'in_progress'].includes(row.status)).length), 'Contacted or in discussion'],
      ['Converted', 'check', '', digits.format(converted), 'Completed or turned into a project'],
      ['Conversion rate', 'earnings', '', leads.length ? Math.round(converted / leads.length * 100) + '%' : '—'],
    ];
  }
  if (current === 'bookings') {
    const now = Date.now();
    const week = now + 7 * 86_400_000;
    const scheduled = data.meetings.filter((row) => row.status === 'scheduled');
    return [
      ['Upcoming', 'calendar', '', digits.format(scheduled.filter((row) => new Date(row.starts).valueOf() >= now).length)],
      ['Next 7 days', 'clock', '', digits.format(scheduled.filter((row) => { const t = new Date(row.starts).valueOf(); return t >= now && t <= week; }).length)],
      ['Completed', 'check', '', digits.format(data.meetings.filter((row) => row.status === 'done').length)],
      ['Cancelled', 'close', '', digits.format(data.meetings.filter((row) => row.status === 'cancelled').length)],
    ];
  }
  if (current === 'costs') {
    const thisMonth = datePart(new Date().toISOString()).slice(0, 7);
    const monthPaid = (row) => row.booked_on.startsWith(thisMonth);
    const marketing = (status, row) => status === 'settled' && marketingCategories.includes(row.category) && monthPaid(row);
    const meta = total('costs', (status, row) => marketing(status, row) && row.category === 'meta_ads');
    const google = total('costs', (status, row) => marketing(status, row) && row.category === 'google_ads');
    return [
      ['Paid this month', 'calendar', '', cents(total('costs', (status, row) => status === 'settled' && monthPaid(row))), monthLabel(thisMonth)],
      ['Marketing this month', 'megaphone', '', cents(total('costs', marketing)), 'Meta Ads ' + cents(meta) + ' · Google Ads ' + cents(google)],
      ['Pending costs', 'clock', '', cents(total('costs', (status) => status === 'pending'))],
      ['Total paid', 'costs', '', cents(total('costs', isSettled))],
      ['Project costs', 'folder', '', cents(total('costs', (status, row) => status === 'settled' && row.project_id != null)), 'Paid costs linked to projects'],
    ];
  }
  if (current === 'projects') {
    return [
      ['Active projects', 'folder', '', digits.format(active.length)],
      ['Pending projects', 'clock', '', digits.format(planned.length)],
      ['Total projects', 'folder', '', digits.format(data.projects.length)],
      ['Pending opportunity', 'clock', '', cents(planned.reduce((sum, row) => sum + row.estimated_value, 0))],
      ['Earnings received', 'earnings', '', cents(projectIncome), 'Payments linked to projects'],
    ];
  }
  if (current === 'earnings') {
    const thisMonth = datePart(new Date().toISOString()).slice(0, 7);
    const previous = new Date(thisMonth + '-01T00:00:00Z');
    previous.setUTCMonth(previous.getUTCMonth() - 1);
    const lastMonth = previous.toISOString().slice(0, 7);
    const incomeFor = (prefix) => total('earnings', (status, row) => status === 'settled' && row.booked_on.startsWith(prefix));
    return [
      ['Received this month', 'calendar', '', cents(incomeFor(thisMonth)), monthLabel(thisMonth)],
      ['Received last month', 'clock', '', cents(incomeFor(lastMonth)), monthLabel(lastMonth)],
      ['Monthly recurring', 'calendar', '', cents(active.reduce((sum, row) => sum + (row.billing_type === 'monthly' ? row.monthly_rate : 0), 0)), 'Active monthly rates'],
      ['Total received', 'earnings', '', cents(earnings)],
      ['Pending payments', 'balance', '', cents(total('earnings', (status) => status === 'pending'))],
    ];
  }
  if (current === 'fund') {
    const summary = data.fundSummary;
    return [
      ['Available Fund', 'balance', '', cents(summary.income + deposits - summary.paid), 'Received income + deposits − paid costs'],
      ['Total Projects', 'folder', 'projects', digits.format(summary.projects)],
      ['Total Costs', 'costs', 'costs', cents(summary.costs), 'Paid and pending costs'],
      ['Income Received', 'earnings', 'earnings', cents(summary.income)],
    ];
  }
  const monthly = period.mode === 'monthly';
  const prefix = monthly ? period.year + '-' + String(period.month + 1).padStart(2, '0') : String(period.year);
  const label = monthly ? 'this month' : 'this year';
  const selected = (value) => Boolean(value?.startsWith(prefix));
  const income = total('earnings', (status, row) => status === 'settled' && selected(row.booked_on));
  const paidCosts = total('costs', (status, row) => status === 'settled' && selected(row.booked_on));
  return [
    ['New leads', 'inbox', 'leads', digits.format(data.orders.filter((row) => selected(datePart(row.created))).length), label],
    ['Bookings', 'calendar', 'bookings', digits.format(data.meetings.filter((row) => selected(datePart(row.starts))).length), label],
    ['New projects', 'folder', 'projects', digits.format(data.projects.filter((row) => selected(datePart(row.created) || row.starts_on)).length), label],
    ['Income', 'earnings', 'earnings', cents(income), label],
    ['Costs paid', 'costs', 'costs', cents(paidCosts), label],
    ['Net income', 'balance', '', cents(income - paidCosts), label],
  ];
}

const statMonth = { format: (date) => monthShort.format(date).slice(0, 3) };
const monthShort = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' });
const statMonthLong = new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' });

// How many meetings were booked, by the month they take place in (Dhaka time). Cancelled ones are not counted.
function BookingStats({ meetings }) {
  const now = dhakaNow();
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1));
    return { key: date.toISOString().slice(0, 7), date };
  });
  const booked = meetings.filter((row) => row.status !== 'cancelled');
  const inMonth = (key) => booked.filter((row) => datePart(row.starts).startsWith(key)).length;
  const counts = months.map((month) => ({ ...month, count: inMonth(month.key) }));
  const thisMonth = counts[5].count;
  const lastMonth = counts[4].count;
  const change = thisMonth - lastMonth;
  const peak = Math.max(1, ...counts.map((month) => month.count));
  const upcoming = meetings.filter((row) => row.status === 'scheduled' && new Date(row.starts).valueOf() > Date.now()).length;
  const nextWeek = meetings.filter((row) => row.status === 'scheduled' && new Date(row.starts).valueOf() > Date.now() && new Date(row.starts).valueOf() < Date.now() + 7 * 86_400_000).length;
  const done = meetings.filter((row) => row.status === 'done').length;
  const cancelled = meetings.filter((row) => row.status === 'cancelled').length;

  return (
    <section className="booking-stats" aria-label="Booking summary">
      <div className="booking-stats-hero">
        <div className="booking-stats-main">
          <small>{statMonthLong.format(counts[5].date)}</small>
          <strong>{digits.format(thisMonth)}<span>{thisMonth === 1 ? ' meeting booked' : ' meetings booked'}</span></strong>
          <span className="booking-stats-change" data-trend={change > 0 ? 'up' : change < 0 ? 'down' : 'flat'}>
            {change > 0 ? '▲ ' + change + ' more' : change < 0 ? '▼ ' + -change + ' fewer' : 'Same'} than {statMonthLong.format(counts[4].date)}
          </span>
        </div>
        <div className="booking-stats-chart" role="img" aria-label={counts.map((month) => statMonth.format(month.date) + ' ' + month.count).join(', ')}>
          {counts.map((month, index) => (
            <span key={month.key} className={index === 5 ? 'is-now' : undefined}>
              <b>{month.count || ''}</b>
              <i style={{ height: Math.max(6, Math.round(month.count / peak * 100)) + '%' }} />
              <small>{statMonth.format(month.date)}</small>
            </span>
          ))}
        </div>
      </div>
      <div className="booking-stats-tiles">
        <article data-tone="blue"><Icon name="calendar" /><span><strong>{digits.format(upcoming)}</strong><small>Upcoming{nextWeek ? ' · ' + nextWeek + ' this week' : ''}</small></span></article>
        <article data-tone="green"><Icon name="check" /><span><strong>{digits.format(done)}</strong><small>Completed</small></span></article>
        <article data-tone="slate"><Icon name="earnings" /><span><strong>{digits.format(booked.length)}</strong><small>All time</small></span></article>
        <article data-tone="red"><Icon name="close" /><span><strong>{digits.format(cancelled)}</strong><small>Cancelled</small></span></article>
      </div>
    </section>
  );
}

function Metrics({ items, access }) {
  return (
    <section className="workspace-metrics" aria-label="Business summary">
      {items.map(([label, icon, route, value, note]) => {
        const link = route && access(route);
        const Tag = link ? 'a' : 'article';
        return (
          <Tag key={label} className={'metric-card' + (label === 'Available Fund' ? ' metric-balance' : '')} data-tone={tones[icon] || 'slate'} href={link ? '#' + route : undefined} title={note ? label + ' — ' + note : label}>
            <span className="metric-top">
              <span className="metric-icon"><Icon name={icon} /></span>
              {link && <Icon name="arrow" />}
            </span>
            <small>{label}</small>
            <strong>{value}</strong>
            {note && <small className="metric-note">{note}</small>}
          </Tag>
        );
      })}
    </section>
  );
}

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const compact = new Intl.NumberFormat('en-GB', { notation: 'compact', maximumFractionDigits: 1 });

function IncomeChart({ data, period }) {
  const { year } = period;
  const monthly = period.mode === 'monthly';
  const amounts = monthNames.map((_, index) => {
    const prefix = year + '-' + String(index + 1).padStart(2, '0');
    return ledgerTotal(data, 'earnings', (status, row) => status === 'settled' && row.booked_on.startsWith(prefix)) / 100;
  });
  const selectedAmount = monthly ? amounts[period.month] : amounts.reduce((sum, value) => sum + value, 0);
  const selection = monthly ? monthLabel(year + '-' + String(period.month + 1).padStart(2, '0')) : String(year);
  const peak = Math.max(...amounts, 1);
  const top = 22;
  const baseline = 162;
  return (
    <section className="workspace-records income-chart" aria-labelledby="income-chart-title">
      <div className="income-chart-heading">
        <div><p id="income-chart-year">INCOME · {year}</p><h2 id="income-chart-title">January to December</h2><p>Income received by month</p></div>
        <div className="income-chart-total"><small>{selection}</small><strong>{formatMoney(selectedAmount)}</strong></div>
      </div>
      <div className="income-chart-plot">
        <svg viewBox="0 0 864 186" role="img"
          aria-label={year + ' monthly income in Bangladeshi taka. ' + monthNames.map((name, index) => name + ' ' + formatMoney(amounts[index])).join(', ')}>
          <defs>
            <linearGradient id="income-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" className="income-stop-top" />
              <stop offset="100%" className="income-stop-bottom" />
            </linearGradient>
          </defs>
          {monthNames.map((name, index) => {
            const amount = amounts[index];
            const x = 13 + index * 72;
            const selected = monthly && index === period.month;
            const height = Math.max(3, amount / peak * (baseline - top));
            const full = formatMoney(amount);
            return (
              <g key={name}>
                <title>{name + ': ' + full}</title>
                <rect x={x} y={top} width={46} height={baseline - top} rx={8} className={'income-track' + (selected ? ' is-selected' : '')} />
                {amount > 0 && <rect x={x} y={baseline - height} width={46} height={height} rx={8} className="income-bar" />}
                {amount > 0 && <text x={x + 23} y={14} textAnchor="middle" className="income-value">{full.length > 9 ? '৳' + compact.format(amount) : full}</text>}
                <text x={x + 23} y={178} textAnchor="middle" className={'income-axis' + (selected ? ' is-selected' : '')}>{name}</text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}

function Panel({ title, view, rows, render }) {
  return (
    <article className="overview-panel">
      <div className="overview-panel-head">
        <h2>{title}</h2>
        <a className="records-link" href={'#' + view}>View all<Icon name="chevron" /></a>
      </div>
      <ul className="overview-list">
        {rows.length ? rows.map(render) : <li className="overview-list-empty">{emptyCopy[view]?.[0] || 'Nothing here yet'}</li>}
      </ul>
    </article>
  );
}

function PanelLine({ id, view, primary, secondary, status }) {
  return (
    <li key={id}>
      <a href={'#' + view}>
        <span className="overview-avatar" data-tone={tones[viewIcons[view]]}>{initials(primary)}</span>
        <span className="overview-text"><strong>{primary}</strong><small>{secondary}</small></span>
        <Badge view={view} status={status} />
      </a>
    </li>
  );
}

function OverviewPanels({ data, access }) {
  const panels = [];
  if (access('leads')) {
    const rows = [...data.orders].sort((a, b) => String(b.created).localeCompare(String(a.created))).slice(0, 5);
    panels.push(<Panel key="leads" title="Recent leads" view="leads" rows={rows} render={(row) =>
      <PanelLine key={row.reference} view="leads" primary={row.name} status={row.status}
        secondary={[row.business, dhakaTime.format(new Date(row.created))].filter(Boolean).join(' · ')} />} />);
  }
  if (access('bookings')) {
    const now = Date.now();
    const rows = data.meetings.filter((row) => row.status === 'scheduled' && new Date(row.starts).valueOf() >= now - 3_600_000)
      .sort((a, b) => String(a.starts).localeCompare(String(b.starts))).slice(0, 5);
    panels.push(<Panel key="bookings" title="Upcoming bookings" view="bookings" rows={rows} render={(row) =>
      <PanelLine key={row.id} view="bookings" primary={row.title} status={row.status} secondary={[row.lead_name, dhakaTime.format(new Date(row.starts))].filter(Boolean).join(' · ')} />} />);
  }
  if (access('projects')) {
    const rows = data.projects.filter((row) => ['active', 'review', 'planned'].includes(row.status)).slice(0, 5);
    panels.push(<Panel key="projects" title="Active projects" view="projects" rows={rows} render={(row) =>
      <PanelLine key={row.id} view="projects" primary={row.title} status={row.status} secondary={row.client || billingLabels[row.billing_type] || ''} />} />);
  }
  if (!panels.length) return null;
  return <section className="overview-panels" aria-label="Recent activity">{panels}</section>;
}

/* ---------- Records table ---------- */

function waNumber(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.startsWith('880') ? digits : digits.startsWith('0') ? '88' + digits : digits;
}

function ContactLinks({ phone, name }) {
  if (!phone) return '';
  return (
    <span className="contact-links">
      <a className="contact-link is-call" href={'tel:' + phone} aria-label={'Call ' + name}><Icon name="phone" /><span>Call</span></a>
      <a className="contact-link is-wa" href={'https://wa.me/' + waNumber(phone)} target="_blank" rel="noreferrer" aria-label={'WhatsApp ' + name}><Icon name="chat" /><span>WhatsApp</span></a>
    </span>
  );
}

export const defaultFilter = (view) => (view === 'leads' ? 'new' : 'all');

function Records({ data, view, access, filter, setFilter, search, setSearch, period, setPeriod, openEditor, refresh, setStatus, onOpen }) {
  const projectFor = (id) => data.projects.find((project) => project.id === id);
  const projectName = (id) => projectFor(id)?.title || '—';
  const earnings = view === 'earnings';
  const costs = view === 'costs';
  const category = costs ? period : '';
  const inCategory = (row) => !category || (category === 'marketing' ? marketingCategories.includes(row.category) : row.category === category);
  const needle = search.trim().toLowerCase();
  const rows = rowsFor(data, view).filter((row) => (filter === 'all' || row.status === filter) &&
    (!earnings || !period || row.booked_on.startsWith(period)) && inCategory(row) &&
    [...Object.values(row), projectName(row.project_id), projectFor(row.project_id)?.client, costCategories[row.category]]
      .some((value) => String(value ?? '').toLowerCase().includes(needle)));
  // Bookings: what is coming up first (soonest on top), then the rest, latest first.
  if (view === 'bookings') {
    const now = Date.now();
    const ahead = (row) => row.status === 'scheduled' && new Date(row.starts).valueOf() >= now - 3_600_000;
    rows.sort((a, b) => (ahead(b) - ahead(a)) || (ahead(a) ? a.starts.localeCompare(b.starts) : b.starts.localeCompare(a.starts)));
  }
  const count = digits.format(rows.length) + (rows.length === 1 ? ' record' : ' records');
  const received = rows.reduce((sum, row) => sum + (row.status === 'settled' ? row.amount : 0), 0);
  const dates = earnings ? [...new Set(rowsFor(data, 'earnings').map((row) => row.booked_on.slice(0, 7)))].sort().reverse() : [];

  const editButton = (row) => access(view, true)
    ? <ActionButton label="Edit" icon="edit" onAction={() => openEditor(view, row)} onError={setStatus} /> : '';

  const cells = (row) => {
    if (view === 'leads') {
      const project = data.projects.find((item) => item.lead_reference === row.reference);
      return [
        <div key="c" className="cell-person"><span className="cell-avatar" data-color={statusColor(row.status)}>{initials(row.name)}</span><span><strong>{row.name}</strong><small>{localPhone(row.phone)}</small></span></div>,
        row.business || row.area || row.category ? <Detail key="b" label={row.business || '—'} caption={[row.area, row.category].filter(Boolean).join(' · ')} /> : '',
        access(view, true) ? <StageSelect key="s" view={view} row={row} onSaved={refresh} onError={setStatus} /> : <Badge key="s" view={view} status={row.status} />,
        <span key="w" className="lead-when"><span className="is-desk">{dhakaTime.format(new Date(row.created))}</span>
          <span className="is-phone" title={dhakaTime.format(new Date(row.created))}><Icon name="clock" />{timeAgo(row.created)}</span></span>,
        project ? <span key="p" className="cell-link"><Icon name="folder" />{project.title}</span> : '',
        <ContactLinks key="k" phone={row.phone} name={row.name} />,
      ];
    }
    if (view === 'bookings') {
      const caption = row.lead_reference && row.lead_name ? [row.lead_name, localPhone(row.lead_phone)].filter(Boolean).join(' · ') : '';
      const lead = caption && access('leads') && data.orders.find((item) => item.reference === row.lead_reference);
      const upcoming = row.status === 'scheduled' && new Date(row.starts).valueOf() > Date.now();
      const remind = upcoming && row.lead_phone ? whatsappLink(row.lead_phone, meetingMessage({ name: row.lead_name, starts: row.starts, duration: row.duration, url: row.meeting_url })) : '';
      return [
        <span key="t" className="booking-subject">
          <span className="booking-datebadge" data-status={row.status} aria-hidden="true"><small>{badgeMonth.format(new Date(row.starts)).slice(0, 3)}</small><strong>{badgeDay.format(new Date(row.starts))}</strong></span>
          <strong>{row.title}</strong>
          {caption && (lead
            ? <button type="button" className="booking-lead" onClick={() => onOpen('leads', lead)}><Icon name="user" />{caption}</button>
            : <small className="booking-lead"><Icon name="user" />{caption}</small>)}
          {((row.status === 'scheduled' && row.meeting_url) || remind) && (
            <span className="booking-links">
              {row.status === 'scheduled' && row.meeting_url && <a className="booking-meta" href={row.meeting_url} target="_blank" rel="noreferrer"><Icon name="external" />Join meeting</a>}
              {remind && <a className="booking-remind" href={remind} target="_blank" rel="noreferrer" aria-label={'Send WhatsApp reminder to ' + row.lead_name}><Icon name="chat" />Remind</a>}
            </span>)}</span>,
        access(view, true) ? <StageSelect key="s" view={view} row={row} onSaved={refresh} onError={setStatus} /> : <Badge key="s" view={view} status={row.status} />,
        <span key="d" className="booking-when"><span className="is-desk">{dhakaTime.format(new Date(row.starts))}</span>
          <span className="is-phone"><Icon name="clock" />{[shortWhen.format(new Date(row.starts)), row.duration ? row.duration + ' min' : ''].filter(Boolean).join(' · ')}</span></span>,
        editButton(row)];
    }
    if (view === 'projects') {
      const paid = ledgerTotal(data, 'earnings', (status, entry) => status === 'settled' && entry.project_id === row.id);
      const value = row.billing_type === 'monthly' && !row.estimated_value ? row.monthly_rate : row.estimated_value;
      const progress = value > 0 ? Math.min(100, Math.round(paid / value * 100)) : 0;
      const overdue = row.due && !['completed', 'archived'].includes(row.status) && row.due < dhakaNow().toISOString().slice(0, 10);
      return [
        <div key="t" className="cell-person"><span className="cell-avatar is-square" data-color={statusColor(row.status)}><Icon name="folder" /></span><span><strong>{row.title}</strong><small>{row.client || 'No client yet'}</small></span></div>,
        <Badge key="s" view={view} status={row.status} />,
        <span key="b" className="project-billing">{billingLabels[row.billing_type] + (row.billing_type === 'monthly' && row.monthly_rate ? ' · ' + cents(row.monthly_rate) : '')}</span>,
        row.due ? <span key="d" className={'project-due' + (overdue ? ' is-overdue' : '')}><Icon name="calendar" />{dateLabel(row.due)}</span> : '',
        value ? cents(value) : '',
        access('earnings') ? <span key="r" className="project-received">{cents(paid)}</span> : '',
        value && access('earnings') ? (
          <span key="g" className="progress-cell">
            <span className="progress-caption"><strong>{cents(paid)}</strong> of {cents(value)}<span className="progress-word"> received</span></span>
            <span className="progress-bar"><span style={{ width: progress + '%' }} /></span>{progress}%
          </span>) : '',
      ];
    }
    if (view === 'earnings') {
      const project = projectFor(row.project_id);
      return [dateLabel(row.booked_on), <Detail key="t" label={project?.title || row.title} caption={project && row.title !== project.title ? row.title : ''} />,
        project?.client || '', project ? billingLabels[project.billing_type] : '', <Badge key="s" view={view} status={row.status} />, row.notes,
        cents(row.amount), editButton(row)];
    }
    return [row.title, <span key="k" className="workspace-chip" data-color={categoryColor[row.category] || 'default'}>{costCategories[row.category] || 'Other'}</span>,
      cents(row.amount), <Badge key="s" view={view} status={row.status} />, dateLabel(row.booked_on), projectName(row.project_id), row.notes, editButton(row)];
  };

  const drawerView = view === 'leads' || view === 'projects';
  const actionsAllowed = !drawerView && access(view, true);
  const labels = drawerView || actionsAllowed ? headers[view] : headers[view].slice(0, -1);
  const isMoney = (label) => moneyHeaders.includes(label) && view !== 'leads';
  const hasFilters = needle || filter !== defaultFilter(view) || ((earnings || costs) && period);
  const canCreate = titles[view] && view !== 'earnings' && access(view, true);

  let body;
  if (!rows.length) {
    const onlyNew = !hasFilters && filter === 'new' && rowsFor(data, view).length > 0;
    const [title, description] = hasFilters ? ['No matches', 'Try a different search or clear the filters.']
      : onlyNew ? ['No new leads', 'Every lead has been picked up. Open All to see them.'] : emptyCopy[view];
    body = (
      <div className="workspace-empty">
        <span className="empty-icon" aria-hidden="true"><Icon name={hasFilters ? 'search' : viewIcons[view]} /></span>
        <strong>{title}</strong>
        <p>{description}</p>
        {hasFilters || onlyNew
          ? <ActionButton label={onlyNew ? 'Show all leads' : 'Clear filters'} onAction={() => { setSearch(''); setFilter('all'); setPeriod(''); }} />
          : canCreate && <ActionButton label={view === 'leads' ? 'Add lead' : 'New ' + titles[view]} icon="plus" onAction={() => openEditor(view)} />}
      </div>
    );
  } else {
    body = (
      <table>
        <thead><tr>{labels.map((label, index) => (
          <th key={label} scope="col" className={isMoney(label) ? 'money-column' : undefined}>
            {label !== 'Actions' && <span className="prop-icon" data-kind={headerKind(label, index)} aria-hidden="true" />}{label}
          </th>
        ))}</tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id ?? row.reference} className={drawerView ? 'is-clickable' : undefined} tabIndex={drawerView ? 0 : undefined}
              onClick={drawerView ? (event) => { if (!event.target.closest('select, button, a, input')) onOpen(view, row); } : undefined}
              onKeyDown={drawerView ? (event) => { if (event.key === 'Enter' && event.target === event.currentTarget) onOpen(view, row); } : undefined}>
              {cells(row).slice(0, labels.length).map((value, index) => {
                const empty = value === '' || value === null || value === undefined || value === '—';
                const classes = [labels[index] === 'Actions' && 'is-action', isMoney(labels[index]) && 'money-column', empty && 'is-empty'].filter(Boolean).join(' ');
                return (
                  <td key={labels[index]} className={classes || undefined}>
                    <span className="workspace-cell-label" aria-hidden="true">{labels[index]}</span>
                    <div className="workspace-cell-value">{empty ? '—' : value}</div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return (
    <section className="workspace-records" aria-label="Records" data-view={view}>
      {earnings && <div className="fund-costs-heading"><h2>Payment history</h2></div>}
      <div className="workspace-toolbar">
        <div className="workspace-tabs" role="group" aria-label="Filter by status">
          {(view === 'leads' ? [...Object.entries(stages[view]), ['all', 'All']] : [['all', 'All'], ...Object.entries(stages[view])]).map(([key, label]) => (
            <button key={key} type="button" aria-pressed={filter === key} onClick={(event) => { setFilter(key); event.currentTarget.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }}>
              {label}<span className="tab-count">{digits.format(key === 'all' ? rowsFor(data, view).length : rowsFor(data, view).filter((row) => row.status === key).length)}</span>
            </button>
          ))}
        </div>
        <div className="workspace-search">
          {earnings && (
            <label className="period-field">Period
              <select value={period} onChange={(event) => setPeriod(event.target.value)}>
                <option value="">All dates</option>
                {dates.map((date) => <option key={date} value={date}>{monthLabel(date)}</option>)}
              </select>
            </label>
          )}
          {costs && (
            <label className="period-field">Category
              <select value={period} onChange={(event) => setPeriod(event.target.value)}>
                <option value="">All categories</option>
                <option value="marketing">All marketing</option>
                {costCategoryGroups.map(([group, items]) => (
                  <optgroup key={group} label={group}>
                    {Object.entries(items).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
          )}
          <div className="workspace-search-field">
            <Icon name="search" />
            <input type="search" aria-label="Search records" value={search} onChange={(event) => setSearch(event.target.value)}
              placeholder={earnings ? 'Search earnings…' : view === 'projects' ? 'Search projects…' : costs ? 'Search costs…' : 'Search…'} />
          </div>
          <span aria-live="polite">{earnings || costs ? count + ' · ' + cents(costs ? rows.reduce((sum, row) => sum + (row.status !== 'void' ? row.amount : 0), 0) : received) : count}</span>
        </div>
      </div>
      <div className="workspace-list">{body}</div>
    </section>
  );
}

/* ---------- Editors ---------- */

function OfferEditor({ data, canEdit, refresh, setStatus }) {
  const [busy, setBusy] = useState(false);
  const initial = { headline: data.offer?.headline || '', description: data.offer?.description || '', button: data.offer?.button || '' };
  const [draft, setDraft] = useState(initial);
  const changed = Object.keys(initial).some((key) => initial[key] !== draft[key]);
  const update = (key) => (event) => setDraft((current) => ({ ...current, [key]: event.target.value }));
  const counter = (key, max) => <span className={'char-count' + (draft[key].length > max * 0.9 ? ' is-near' : '')}>{draft[key].length}/{max}</span>;
  return (
    <div className="offer-editor">
      <form className="offer-form" onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setStatus('');
        try {
          await api('offer', 'PATCH', draft);
          await refresh();
          setStatus('Offer page changes published.');
        } catch (error) { setStatus(error.message); }
        finally { setBusy(false); }
      }}>
        <div className="offer-card">
          <div className="offer-card-head">
            <span><strong>Hero content</strong><small>The first thing visitors see on your offer page.</small></span>
            {changed && <span className="workspace-chip" data-color="yellow">Unpublished changes</span>}
          </div>
          <div className="offer-fields">
            <label className="field"><span className="field-row"><span className="field-label">Headline</span>{counter('headline', 110)}</span>
              <input name="headline" required maxLength={110} readOnly={!canEdit} value={draft.headline} onChange={update('headline')} /></label>
            <label className="field"><span className="field-row"><span className="field-label">Description</span>{counter('description', 340)}</span>
              <textarea name="description" rows={4} required maxLength={340} readOnly={!canEdit} value={draft.description} onChange={update('description')} /></label>
            <label className="field"><span className="field-row"><span className="field-label">Order button label</span>{counter('button', 36)}</span>
              <input name="button" required maxLength={36} readOnly={!canEdit} value={draft.button} onChange={update('button')} /></label>
          </div>
          <div className="offer-card-foot">
            <a className="btn outline" href="/offer" target="_blank" rel="noopener"><Icon name="external" />View offer page</a>
            <span className="record-foot-spacer" />
            {canEdit && changed && <button type="button" className="btn ghost" onClick={() => setDraft(initial)}>Discard</button>}
            {canEdit && <button className="btn dark" disabled={busy || !changed}>{busy ? <span className="spinner" aria-hidden="true" /> : <Icon name="publish" />}Publish changes</button>}
          </div>
        </div>
      </form>
      <aside className="offer-preview" aria-label="Live preview">
        <p className="offer-preview-label"><span className="live-dot" aria-hidden="true" />Live preview</p>
        <div className="offer-preview-frame">
          <div className="offer-preview-bar"><i /><i /><i /><span>growbard · offer</span></div>
          <div className="offer-preview-hero">
            <img src="/assets/growbard-logo.svg" alt="" height="22" />
            <h3>{draft.headline || 'Your headline'}</h3>
            <p>{draft.description || 'Your description'}</p>
            <span className="offer-preview-button">{draft.button || 'Button'} →</span>
          </div>
        </div>
      </aside>
    </div>
  );
}

function FundHistory({ deposits }) {
  return (
    <section className="workspace-records fund-history" aria-labelledby="fund-history-title">
      <div className="fund-costs-heading"><h2 id="fund-history-title">Manual deposits</h2></div>
      <ul className="fund-deposits">
        {deposits.length ? deposits.map((deposit) => (
          <li key={deposit.id}>
            <Detail label={deposit.title} caption={[dateLabel(deposit.booked_on), deposit.notes].filter(Boolean).join(' · ')} />
            <strong>{cents(deposit.amount)}</strong>
          </li>
        )) : <li className="fund-deposit-empty">No manual deposits yet.</li>}
      </ul>
    </section>
  );
}

const dialogCopy = {
  costs: 'Track an expense, from ad spend to software.',
  earnings: 'Record a payment received for a project.',
  projects: 'Set up the project, its billing and value.',
  bookings: 'Schedule a call or meeting in Dhaka time.',
  fund: 'Add money put into the company.',
};
const fullWidthFields = ['title', 'notes', 'status', 'starts'];

function RecordDialog({ editor, data, access, onClose, refresh, setStatus }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const { view, row, defaults = {}, requestKey } = editor;
  const project = view === 'projects';

  const fields = [...(fieldsByView[view] || ledgerFields)].filter(([name]) => name !== 'project_id' || (view !== 'fund' && access('projects')));
  if (view === 'costs') fields.splice(1, 0, ['category', 'Category', 'category']);
  if (view !== 'fund') fields.push(['status', 'Status', 'status']);
  if (view !== 'bookings') fields.push(['notes', 'Notes', 'textarea', 1000]);
  const [statusValue, setStatusValue] = useState(() => row?.status || defaults.status || (project ? 'planned' : Object.keys(stages[view] || { x: 1 })[0]));

  const title = deleting ? 'Delete ' + titles[view] : view === 'fund' ? 'Add fund' : (row ? 'Edit ' : 'New ') + titles[view];
  const subtitle = deleting ? 'This cannot be undone.' : row ? (row.title || '') : dialogCopy[view];

  const field = ([name, label, type, max, required]) => {
    let value = row?.[name] ?? defaults[name] ?? '';
    const wide = fullWidthFields.includes(name) || type === 'textarea' || (name === 'project_id' && view !== 'costs');
    const caption = <span className="field-label">{label}{required ? <i aria-hidden="true">*</i> : null}</span>;
    if (type === 'status') {
      return (
        <fieldset key={name} className="field is-wide status-field">
          <legend className="field-label">{label}</legend>
          <div className="status-options" role="radiogroup">
            {Object.entries(stages[view]).map(([key, text]) => (
              <label key={key} className={statusValue === key ? 'is-on' : undefined} data-color={statusColor(key)}>
                <input type="radio" name="status" value={key} checked={statusValue === key} onChange={() => setStatusValue(key)} />
                <span className="status-dot" aria-hidden="true" />{text}
              </label>
            ))}
          </div>
        </fieldset>
      );
    }
    if (type === 'category') {
      return (
        <label key={name} className="field">{caption}
          <select name={name} defaultValue={value || 'general'}>
            {costCategoryGroups.map(([group, items]) => (
              <optgroup key={group} label={group}>
                {Object.entries(items).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
      );
    }
    if (type === 'project' || type === 'billing') {
      const options = type === 'billing' ? Object.entries(billingLabels)
        : [['', 'No project'], ...data.projects.map((item) => [item.id, item.title])];
      value ||= options[0][0];
      return (
        <label key={name} className={'field' + (wide ? ' is-wide' : '')}>{caption}
          <select name={name} required={Boolean(required)} defaultValue={String(value)}>
            {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
          </select>
        </label>
      );
    }
    if (type === 'number') value = row && row[name] != null ? String(row[name] / 100) : '';
    if (name === 'starts') value = datePart(row?.starts);
    if (name === 'booked_on' && !row) value = datePart(new Date().toISOString()).slice(0, 10);
    const common = { name, required: Boolean(required), defaultValue: value, maxLength: max || undefined };
    if (type === 'textarea') {
      return <label key={name} className="field is-wide">{caption}<textarea rows={3} placeholder="Optional details" {...common} /></label>;
    }
    if (type === 'number') {
      return (
        <label key={name} className="field">{caption}
          <span className="money-input"><span aria-hidden="true">৳</span>
            <input type="number" inputMode="decimal" {...common} min={name === 'amount' ? '0.01' : '0'} step="0.01" placeholder="0.00" /></span>
        </label>
      );
    }
    return (
      <label key={name} className={'field' + (wide ? ' is-wide' : '')}>{caption}
        <input type={type} {...common} placeholder={name === 'title' ? (view === 'costs' ? 'e.g. Meta Ads — December campaign' : view === 'bookings' ? 'e.g. Discovery call with client' : view === 'projects' ? 'e.g. Website redesign' : view === 'fund' ? 'e.g. Owner investment' : 'e.g. Advance payment') : name === 'client' ? 'Client or business name' : undefined} />
      </label>
    );
  };

  return (
    <div className={'record-dialog' + (deleting ? ' is-deleting' : '')}>
      <div className="record-head">
        <span className="record-head-icon" data-tone={deleting ? 'danger' : tones[viewIcons[view]] || 'slate'}><Icon name={deleting ? 'trash' : viewIcons[view] || 'page'} /></span>
        <div className="record-head-text">
          <h2 id="record-title">{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <button type="button" className="btn ghost icon-only" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button>
      </div>
      {!deleting ? (
        <form className="record-form" onSubmit={async (event) => {
          event.preventDefault();
          const body = Object.fromEntries(new FormData(event.currentTarget));
          const route = routes[view];
          if (route === 'ledger') body.kind = view;
          if (requestKey) body.request_key = requestKey;
          setBusy(true);
          setError('');
          try {
            await api(route + (row?.id ? '/' + row.id : ''), row?.id ? 'PATCH' : 'POST', body);
            onClose();
            await refresh();
            setStatus('Changes saved.');
          } catch (failure) { setError(failure.message); }
          finally { setBusy(false); }
        }}>
          <div className="record-body">
            <div className="record-fields">{fields.map(field)}</div>
            <p id="record-error" role="alert">{error}</p>
          </div>
          <div className="record-foot">
            {row?.id && !project && <button type="button" className="btn ghost danger-text" onClick={() => { setDeleting(true); setConfirmation(''); setDeleteError(''); }}><Icon name="trash" />Delete</button>}
            <span className="record-foot-spacer" />
            <button type="button" className="btn outline" onClick={onClose}>Cancel</button>
            <button className="btn dark" disabled={busy}>{busy ? <span className="spinner" aria-hidden="true" /> : <Icon name="check" />}{row ? 'Save changes' : view === 'fund' ? 'Add fund' : 'Create'}</button>
          </div>
        </form>
      ) : (
        <form id="delete-confirmation" className="record-form" onSubmit={async (event) => {
          event.preventDefault();
          if (confirmation !== 'Confirm') return;
          setBusy(true);
          setDeleteError('');
          try {
            await api(routes[view] + '/' + row.id, 'DELETE', { confirmation, kind: view });
            onClose();
            await refresh();
            setStatus('Record deleted.');
          } catch (failure) { setDeleteError(failure.message); }
          finally { setBusy(false); }
        }}>
          <div className="record-body">
            <div className="delete-summary">
              <strong>{row.title}</strong>
              {row.amount != null && <span>{cents(row.amount)}</span>}
            </div>
            <p id="delete-description">This permanently deletes the record. Type <strong>Confirm</strong> to continue.</p>
            <label className="field is-wide"><span className="field-label">Confirmation</span>
              <input autoFocus required autoComplete="off" spellCheck={false} aria-describedby="delete-description" placeholder="Confirm"
                value={confirmation} disabled={busy} onChange={(event) => setConfirmation(event.target.value)} /></label>
            <p id="delete-error" role="alert">{deleteError}</p>
          </div>
          <div className="record-foot">
            <button type="button" className="btn outline" onClick={() => setDeleting(false)}>Back</button>
            <span className="record-foot-spacer" />
            <button type="submit" className="btn danger" disabled={busy || confirmation !== 'Confirm'}><Icon name="trash" />Delete record</button>
          </div>
        </form>
      )}
    </div>
  );
}

/* ---------- Settings ---------- */

const accessLevels = [['none', 'No access'], ['view', 'View'], ['edit', 'Edit']];

function UserEditor({ user, onCancel, onSaved }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState('');
  const [reveal, setReveal] = useState(false);
  const [levels, setLevels] = useState(() => Object.fromEntries(Object.keys(userSections).map((key) => [key, user?.permissions[key] || 'none'])));
  const setAll = (level) => setLevels(Object.fromEntries(Object.keys(userSections).map((key) => [key, level])));
  return (
    <form className="user-editor" onSubmit={async (event) => {
      event.preventDefault();
      const fields = event.currentTarget.elements;
      const body = { username: fields.username.value, password, active: fields.active.checked, permissions: levels };
      setBusy(true);
      setError('');
      try {
        await api(user ? 'users/' + user.id : 'users', user ? 'PATCH' : 'POST', body);
        await onSaved();
      } catch (failure) { setError(failure.message); }
      finally { setBusy(false); }
    }}>
      <div className="user-editor-head">
        <button type="button" className="btn ghost small" onClick={onCancel}><Icon name="arrow" />Back</button>
        <h3>{user ? 'Edit ' + user.username : 'Add a team member'}</h3>
      </div>
      <div className="settings-card">
        <div className="settings-card-head"><strong>Sign-in details</strong><small>They use these to open the dashboard.</small></div>
        <div className="user-credentials">
          <label>Username<input name="username" required minLength={3} maxLength={32} autoComplete="off" autoCapitalize="none" defaultValue={user?.username || ''} autoFocus /></label>
          <label>Password
            <span className="password-field">
              <input name="password" type={reveal ? 'text' : 'password'} minLength={12} maxLength={128} autoComplete="new-password"
                required={!user} value={password} onChange={(event) => setPassword(event.target.value)}
                placeholder={user ? 'Leave blank to keep current' : 'At least 12 characters'} />
              <button type="button" className="password-toggle" onClick={() => setReveal((value) => !value)}>{reveal ? 'Hide' : 'Show'}</button>
            </span>
          </label>
        </div>
        <div className="user-credentials-foot">
          <button type="button" className="btn outline small" id="generate-password" onClick={() => { setPassword(crypto.randomUUID()); setReveal(true); }}>Generate strong password</button>
          <label className="switch"><input name="active" type="checkbox" defaultChecked={user?.active ?? true} /><span aria-hidden="true" />Can sign in</label>
        </div>
      </div>
      <div className="settings-card">
        <div className="settings-card-head">
          <span><strong>Section access</strong><small>Edit lets them add, change and delete records.</small></span>
          <span className="bulk-access">Set all:
            {accessLevels.map(([level, label]) => <button key={level} type="button" onClick={() => setAll(level)}>{label}</button>)}
          </span>
        </div>
        <ul className="access-list">
          {Object.entries(userSections).map(([key, name]) => (
            <li key={key}>
              <span className="access-name"><Icon name={viewIcons[key] || 'page'} />{name}</span>
              <span className="segmented" role="radiogroup" aria-label={name + ' access'}>
                {accessLevels.map(([level, label]) => (
                  <label key={level} className={levels[key] === level ? 'is-on' : undefined} data-level={level}>
                    <input type="radio" name={'permission_' + key} value={level} checked={levels[key] === level}
                      onChange={() => setLevels((current) => ({ ...current, [key]: level }))} />{label}
                  </label>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p id="user-editor-error" role="alert">{error}</p>
      <div className="workspace-editor-actions">
        <button type="button" className="btn outline" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn dark" disabled={busy}><Icon name="check" />{user ? 'Save changes' : 'Add user'}</button>
      </div>
    </form>
  );
}

function SettingsDialog({ data, onClose, onLogout }) {
  const [panel, setPanel] = useState('general');
  const [users, setUsers] = useState(null);
  const [usersStatus, setUsersStatus] = useState('');
  const [editing, setEditing] = useState(undefined);
  const owner = data.actor.owner;
  const role = owner ? 'Owner' : 'Team member';

  const loadUsers = useCallback(async () => {
    setUsersStatus('Loading users…');
    try {
      const result = await api('users');
      setUsers(result.users);
      setUsersStatus('');
    } catch (error) { setUsersStatus(error.message); }
  }, []);

  useEffect(() => { if (panel === 'users' && owner) loadUsers(); }, [panel, owner, loadUsers]);

  const navItem = (key, icon, label) => (
    <button type="button" aria-pressed={panel === key} onClick={() => { setPanel(key); setEditing(undefined); }}>
      <Icon name={icon} /><span>{label}</span>
    </button>
  );
  const sectionsFor = (user) => Object.entries(user.permissions).filter(([, level]) => level !== 'none');

  return (
    <div className="settings-layout">
      <nav className="settings-nav" aria-label="Settings sections">
        <div className="settings-nav-profile">
          <span className="user-avatar">{initials(data.actor.username)}</span>
          <span><strong>{data.actor.username}</strong><small>{role}</small></span>
        </div>
        <p className="settings-nav-label">Account</p>
        {navItem('general', 'user', 'My account')}
        <p className="settings-nav-label">Workspace</p>
        {navItem('workspace', 'settings', 'General')}
        {owner && navItem('users', 'users', 'Members')}
      </nav>
      <div className="settings-main">
        <div className="settings-main-head">
          <h2 id="settings-title">{panel === 'users' ? 'Members' : panel === 'workspace' ? 'Workspace' : 'My account'}</h2>
          <button type="button" className="btn ghost icon-only" aria-label="Close settings" onClick={onClose}><Icon name="close" /></button>
        </div>
        {panel === 'general' && (
          <section className="settings-panel" aria-label="My account">
            <div className="settings-hero">
              <span className="user-avatar is-large">{initials(data.actor.username)}</span>
              <div><strong>{data.actor.username}</strong><small>Signed in to Growbard</small></div>
              <span className="workspace-chip" data-color={owner ? 'purple' : 'blue'}>{role}</span>
            </div>
            <div className="settings-card">
              <div className="settings-row"><span><strong>Username</strong><small>Used to sign in to the dashboard.</small></span><code>{data.actor.username}</code></div>
              <div className="settings-row"><span><strong>Role</strong><small>{owner ? 'Full access to every section and team members.' : 'Access is set by the workspace owner.'}</small></span><span>{role}</span></div>
            </div>
            <div className="settings-card is-danger">
              <div className="settings-row"><span><strong>Sign out</strong><small>End your session on this device.</small></span>
                <button type="button" className="btn outline small danger-text" onClick={onLogout}><Icon name="logout" />Sign out</button></div>
            </div>
          </section>
        )}
        {panel === 'workspace' && (
          <section className="settings-panel" aria-label="Workspace">
            <div className="settings-hero">
              <img src="/assets/growbard-mark.svg" alt="" width="46" height="46" />
              <div><strong>Growbard</strong><small>Leads, projects and finance in one place</small></div>
            </div>
            <div className="settings-card">
              <div className="settings-row"><span><strong>Time zone</strong><small>All dates and times show in this zone.</small></span><span>Asia/Dhaka (GMT+6)</span></div>
              <div className="settings-row"><span><strong>Currency</strong><small>Used for projects, payments and costs.</small></span><span>Bangladeshi taka (৳)</span></div>
              <div className="settings-row"><span><strong>Database</strong><small>Cloudflare D1</small></span><code>growbard</code></div>
            </div>
            <div className="settings-card">
              <div className="settings-row"><span><strong>Website</strong><small>The public offer page where leads come from.</small></span>
                <a href="/offer" className="btn outline small"><Icon name="external" />View website</a></div>
            </div>
          </section>
        )}
        {panel === 'users' && owner && (
          <section className="settings-panel" aria-label="Members">
            {editing === undefined ? (
              <>
                <div className="settings-users-heading">
                  <p>Give your team their own sign-in and choose what each person can see.</p>
                  <button type="button" className="btn dark small" onClick={() => setEditing(null)}><Icon name="plus" />Add user</button>
                </div>
                <p id="users-status" role="status">{usersStatus}</p>
                <ul className="member-list">
                  <li className="is-owner">
                    <span className="user-avatar">{initials(data.actor.username)}</span>
                    <span className="member-main"><strong>{data.actor.username}</strong><small>Full access</small></span>
                    <span className="workspace-chip" data-color="purple">Owner</span>
                  </li>
                  {(users || []).map((user) => {
                    const sections = sectionsFor(user);
                    return (
                      <li key={user.id}>
                        <span className="user-avatar">{initials(user.username)}</span>
                        <span className="member-main"><strong>{user.username}</strong>
                          <small>{!sections.length ? 'No sections yet' : sections.length > 3
                            ? sections.length + ' sections · ' + sections.filter(([, level]) => level === 'edit').length + ' can edit'
                            : sections.map(([key, level]) => userSections[key] + (level === 'edit' ? ' · edit' : '')).join(', ')}</small></span>
                        <span className="workspace-chip" data-color={user.active ? 'green' : 'gray'}>{user.active ? 'Active' : 'Disabled'}</span>
                        <button type="button" className="btn outline small" onClick={() => setEditing(user)}><Icon name="edit" />Edit</button>
                      </li>
                    );
                  })}
                </ul>
                {users && !users.length && <p className="settings-empty">No team members yet. Add one to share the dashboard.</p>}
              </>
            ) : (
              <UserEditor key={editing?.id ?? 'new'} user={editing} onCancel={() => setEditing(undefined)}
                onSaved={async () => { setEditing(undefined); await loadUsers(); }} />
            )}
          </section>
        )}
      </div>
    </div>
  );
}

/* ---------- Workspace ---------- */

export default function Dashboard() {
  const [data, setData] = useState();
  const [phase, setPhase] = useState('loading');
  const [bootError, setBootError] = useState('');
  const [view, setView] = useState('overview');
  const [status, setStatus] = useState('');
  const [filter, setFilter] = useState('all');
  const [period, setPeriod] = useState('');
  const [search, setSearch] = useState('');
  const [overviewPeriod, setOverviewPeriod] = useState(() => {
    const now = dhakaNow();
    return { mode: 'monthly', year: now.getUTCFullYear(), month: now.getUTCMonth() };
  });
  const [editor, setEditor] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [drawer, setDrawer] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [clock, setClock] = useState('');
  const pendingSearch = useRef('');
  const titleRef = useRef(null);
  const readyRef = useRef(false);

  const refresh = useCallback(async () => {
    try {
      const next = await api('dashboard');
      setData(next);
      setPhase('ready');
      readyRef.current = true;
      return next;
    } catch (error) {
      if (error.status === 401) {
        setData(undefined);
        setEditor(null);
        setSettingsOpen(false);
        setMenuOpen(false);
        setPhase('login');
        readyRef.current = false;
      } else if (readyRef.current) {
        setStatus(error.message);
      } else {
        setBootError(error.message);
        setPhase('error');
      }
      return undefined;
    }
  }, []);

  useEffect(() => {
    const sync = (initial) => {
      setView(hashView());
      setFilter(pendingSearch.current ? 'all' : defaultFilter(hashView()));
      setPeriod('');
      setSearch(pendingSearch.current);
      pendingSearch.current = '';
      setStatus('');
      setMenuOpen(false);
      setAccountOpen(false);
      if (!initial) {
        window.scrollTo(0, 0);
        requestAnimationFrame(() => titleRef.current?.focus({ preventScroll: true }));
      }
    };
    sync(true);
    const onHash = () => sync(false);
    window.addEventListener('hashchange', onHash);
    refresh();
    const tick = () => setClock(clockTime.format(new Date()));
    tick();
    const timer = setInterval(tick, 30_000);
    return () => { window.removeEventListener('hashchange', onHash); clearInterval(timer); };
  }, [refresh]);

  useEffect(() => {
    const shortcut = (event) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
      if ((event.key === '/' && !typing) || (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey))) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  useEffect(() => {
    if (!accountOpen) return undefined;
    const close = (event) => { if (!event.target.closest('.workspace-switcher-wrap')) setAccountOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [accountOpen]);

  const access = useCallback((section, edit = false) => canAccess(data, section, edit), [data]);

  useEffect(() => {
    if (!status) return undefined;
    const timer = setTimeout(() => setStatus(''), 4200);
    return () => clearTimeout(timer);
  }, [status]);

  if (phase === 'loading') {
    return (
      <div className="dashboard" aria-busy="true">
        <div className="boot-skeleton" aria-label="Loading dashboard">
          <aside className="sk-sidebar"><i className="sk sk-brand" />{[1, 2, 3, 4, 5, 6, 7].map((n) => <i key={n} className="sk sk-nav" />)}</aside>
          <main className="sk-main"><i className="sk sk-top" /><i className="sk sk-title" />
            <div className="sk-cards">{[1, 2, 3, 4, 5].map((n) => <i key={n} className="sk sk-card" />)}</div>
            <i className="sk sk-panel" /></main>
        </div>
      </div>
    );
  }
  if (phase === 'error') return <div className="dashboard"><p className="boot-status">{bootError}</p></div>;
  if (phase === 'login') return <div className="dashboard"><LoginView onSignedIn={refresh} /></div>;

  const current = access(view) ? view : 'overview';
  const overview = current === 'overview';
  const fund = current === 'fund';
  const offer = current === 'offer';
  const tableView = !overview && !fund && !offer;
  const showMetrics = overview || fund || ['leads', 'projects', 'earnings', 'costs'].includes(current);

  const metricItems = showMetrics ? buildMetrics(data, current, overviewPeriod).filter(([label, icon, route]) => {
    if (overview) return route ? access(route) : access('earnings') && access('costs');
    if (current === 'projects' && icon === 'earnings') return access('earnings');
    if (current === 'earnings' && label === 'Monthly recurring') return access('projects');
    return true;
  }) : [];
  const noAccess = overview && !metricItems.length && !access('offer') && !access('fund') && !['leads', 'bookings', 'projects'].some((s) => access(s));

  const openEditor = (section, row, defaults) => {
    if (!canAccess(data, section, true)) return;
    setStatus('');
    setEditor({ view: section, row, defaults, requestKey: section === 'fund' ? crypto.randomUUID() : undefined, key: Date.now() });
  };

  const logout = async () => {
    setMenuOpen(false);
    setSettingsOpen(false);
    try { await api('logout', 'POST'); await refresh(); }
    catch (error) { setStatus(error.message); }
  };

  const jump = (target, text) => {
    if (target === current) setSearch(text);
    else { pendingSearch.current = text; go(target); }
  };

  const name = data.actor.username || 'owner';
  const hour = dhakaNow().getUTCHours();
  const greeting = (hour < 5 ? 'Good evening' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening') + ', ' + name.charAt(0).toUpperCase() + name.slice(1);
  const counts = {
    leads: access('leads') ? data.orders.filter((row) => row.status === 'new').length : 0,
    bookings: access('bookings') ? data.meetings.filter((row) => row.status === 'scheduled').length : 0,
    projects: access('projects') ? data.projects.filter((row) => ['active', 'review'].includes(row.status)).length : 0,
  };

  const navButton = (section, label = views[section]) => access(section) && (
    <button key={section} type="button" aria-current={current === section ? 'page' : undefined} onClick={() => { setMenuOpen(false); go(section); }}>
      <Icon name={viewIcons[section]} /><span className="nav-label">{label}</span>
      {counts[section] ? <span className="nav-count">{digits.format(counts[section])}</span> : null}
    </button>
  );

  const step = (unit, delta) => setOverviewPeriod((state) => {
    if (unit === 'year') return { ...state, mode: 'yearly', year: state.year + delta };
    const date = new Date(Date.UTC(state.year, state.month + delta, 1));
    return { mode: 'monthly', year: date.getUTCFullYear(), month: date.getUTCMonth() };
  });

  const showAdd = titles[current] && current !== 'earnings' && access(current, true);
  const openRecord = (view, row) => setDrawer({ type: view, id: view === 'leads' ? row.reference : row.id });
  const drawerLead = drawer?.type === 'leads' && access('leads') ? data.orders.find((row) => row.reference === drawer.id) : undefined;
  const drawerProject = drawer?.type === 'projects' && access('projects') ? data.projects.find((row) => row.id === drawer.id) : undefined;

  return (
    <div className="dashboard">
      <div className="workspace-shell">
        <aside className="workspace-sidebar">
          <div className="workspace-switcher-wrap">
            <button type="button" className="workspace-switcher" aria-haspopup="menu" aria-expanded={accountOpen} onClick={() => setAccountOpen((value) => !value)}>
              <img src="/assets/growbard-mark.svg" width="28" height="28" alt="" />
              <span><strong>Growbard</strong><small>{name} · {data.actor.owner ? 'Owner' : 'Member'}</small></span>
              <Icon name="chevronDown" />
            </button>
            {accountOpen && (
              <div className="account-menu" role="menu" onKeyDown={(event) => { if (event.key === 'Escape') setAccountOpen(false); }}>
                <div className="account-menu-head"><span className="user-avatar">{initials(name)}</span><span><strong>{name}</strong><small>{data.actor.owner ? 'Workspace owner' : 'Team member'}</small></span></div>
                <a role="menuitem" href="/offer" target="_blank" rel="noreferrer"><Icon name="external" />View website</a>
                <button role="menuitem" type="button" onClick={() => { setAccountOpen(false); setSettingsOpen(true); }}><Icon name="settings" />Settings</button>
                <button role="menuitem" type="button" className="is-danger" onClick={() => { setAccountOpen(false); logout(); }}><Icon name="logout" />Sign out</button>
              </div>
            )}
          </div>
          <nav aria-label="Dashboard">
            {navGroups.map((group) => {
              const items = group.items.map((section) => navButton(section)).filter(Boolean);
              if (!items.length) return null;
              return (
                <div key={group.label || 'main'} className="workspace-group">
                  {group.label && <p>{group.label}</p>}
                  {items}
                </div>
              );
            })}
          </nav>
          <div className="workspace-sidebar-footer">
            <button type="button" onClick={() => setSearchOpen(true)}><Icon name="search" /><span className="nav-label">Search</span><kbd>Ctrl K</kbd></button>
            <button type="button" onClick={() => setSettingsOpen(true)}><Icon name="settings" /><span className="nav-label">Settings</span></button>
          </div>
        </aside>

        <main className={'workspace-main' + (overview ? ' overview-mode' : '')}>
          <header className="workspace-topbar">
            <button type="button" className="topbar-icon topbar-menu" aria-label="Workspace menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Icon name="menu" /></button>
            <nav className="workspace-crumbs" aria-label="Breadcrumb">
              <a href="#overview"><Icon name="home" />Growbard</a>
              {!overview && <><Icon name="chevron" /><span aria-current="page">{views[current]}</span></>}
            </nav>
            <div className="topbar-actions">
              <span className="topbar-time">{clock} · Dhaka</span>
              <button type="button" className="topbar-icon" aria-label="Search" onClick={() => setSearchOpen(true)}><Icon name="search" /></button>
              <button type="button" className="topbar-user" aria-label="Account settings" onClick={() => setSettingsOpen(true)}>
                <span className="user-avatar" aria-hidden="true">{initials(name)}</span>
              </button>
            </div>
          </header>
          <div className="workspace-page" key={current}>
          <div className="workspace-heading">
            <div className="workspace-title">
              <span className="page-icon" aria-hidden="true"><Icon name={viewIcons[current]} /></span>
              <div>
                <h1 ref={titleRef} className="workspace-page-label" tabIndex={-1}>{overview ? greeting : views[current]}</h1>
                <p>{viewCopy[current]}</p>
              </div>
            </div>
            {overview && (
              <div className="overview-period" role="group" aria-label="Overview period">
                <div className="period-stepper" role="group" aria-label="Month">
                  <button type="button" className="period-arrow" aria-label="Previous month" onClick={() => step('month', -1)}>←</button>
                  <button type="button" aria-pressed={overviewPeriod.mode === 'monthly'} onClick={() => setOverviewPeriod((s) => ({ ...s, mode: 'monthly' }))}>
                    {monthLabel(overviewPeriod.year + '-' + String(overviewPeriod.month + 1).padStart(2, '0'))}
                  </button>
                  <button type="button" className="period-arrow" aria-label="Next month" onClick={() => step('month', 1)}>→</button>
                </div>
                <div className="period-stepper" role="group" aria-label="Year">
                  <button type="button" className="period-arrow" aria-label="Previous year" onClick={() => step('year', -1)}>←</button>
                  <button type="button" aria-pressed={overviewPeriod.mode === 'yearly'} onClick={() => setOverviewPeriod((s) => ({ ...s, mode: 'yearly' }))}>Year · {overviewPeriod.year}</button>
                  <button type="button" className="period-arrow" aria-label="Next year" onClick={() => step('year', 1)}>→</button>
                </div>
              </div>
            )}
            {showAdd && (
              <button type="button" id="new-record" className="btn dark" onClick={() => openEditor(current)}>
                <Icon name="plus" />{fund ? 'Add fund' : current === 'leads' ? 'Add lead' : 'New ' + titles[current]}
              </button>
            )}
          </div>


          {noAccess && <p className="workspace-empty">No sections are available. Ask the owner for access.</p>}
          {metricItems.length > 0 && <Metrics items={metricItems} access={access} />}
          {current === 'bookings' && access('bookings') && <BookingStats meetings={data.meetings} />}
          {overview && access('earnings') && <IncomeChart data={data} period={overviewPeriod} />}
          {overview && <OverviewPanels data={data} access={access} />}
          {tableView && (
            <Records key={current} data={data} view={current} access={access} filter={filter} setFilter={setFilter} search={search} setSearch={setSearch} onOpen={openRecord}
              period={period} setPeriod={setPeriod} openEditor={openEditor} refresh={refresh} setStatus={setStatus} />
          )}
          {fund && <FundHistory deposits={data.deposits} />}
          {offer && <OfferEditor data={data} canEdit={access('offer', true)} refresh={refresh} setStatus={setStatus} />}
          </div>
        </main>

        <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} data={data} access={access} current={current} onSearch={jump}
          onOpenRecord={(view, row) => { go(view); openRecord(view, row); }} />

        <LeadDrawer lead={drawerLead} data={data} access={access} onClose={() => setDrawer(null)} refresh={refresh} setStatus={setStatus}
          openProject={(id) => setDrawer({ type: 'projects', id })} openEditor={openEditor} />
        <ProjectDrawer project={drawerProject} data={data} access={access} onClose={() => setDrawer(null)} refresh={refresh} setStatus={setStatus}
          openEditor={openEditor} openLead={(reference) => setDrawer({ type: 'leads', id: reference })} />

        <div className="toast-region" aria-live="polite">
          {status && <p id="dashboard-status" role="status" key={status} data-tone={/saved|deleted|published|created|added|updated|signed/i.test(status) ? 'success' : 'error'}>
            <Icon name={/saved|deleted|published|created|added|updated|signed/i.test(status) ? 'check' : 'close'} /><span>{status}</span>
            <button type="button" aria-label="Dismiss" onClick={() => setStatus('')}><Icon name="close" /></button></p>}
        </div>

        <nav className="workspace-app-nav" aria-label="Mobile dashboard">
          {['leads', 'bookings'].map((section) => navButton(section))}
        </nav>

        <Modal open={menuOpen} onClose={() => setMenuOpen(false)} className="workspace-menu" labelledBy="workspace-menu-title">
          <div className="menu-sheet-head">
            <span className="user-avatar">{initials(data.actor.username)}</span>
            <span className="menu-sheet-who"><strong id="workspace-menu-title">{data.actor.username}</strong><small>{data.actor.owner ? 'Owner' : 'Team member'} · Growbard</small></span>
            <button type="button" className="btn ghost icon-only" aria-label="Close menu" onClick={() => setMenuOpen(false)}><Icon name="close" /></button>
          </div>
          <div className="workspace-menu-links">
            <p className="workspace-menu-group">Pages</p>
            {navButton('overview', 'Home')}
            {navButton('leads')}
            {navButton('bookings')}
            {navButton('projects')}
            {navButton('offer')}
            {(access('earnings') || access('fund') || access('costs')) && <p className="workspace-menu-group">Finance</p>}
            {navButton('earnings')}
            {navButton('fund')}
            {navButton('costs')}
            <p className="workspace-menu-group">Account</p>
            <button type="button" onClick={() => { setMenuOpen(false); setSettingsOpen(true); }}><Icon name="settings" />Settings</button>
            <a href="/offer"><Icon name="external" />View website</a>
            <button type="button" className="is-danger" onClick={logout}><Icon name="logout" />Sign out</button>
          </div>
        </Modal>

        <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)} className="settings-dialog" labelledBy="settings-title">
          <SettingsDialog data={data} onClose={() => setSettingsOpen(false)} onLogout={logout} />
        </Modal>

        <Modal open={Boolean(editor)} onClose={() => setEditor(null)} className={'record-modal' + (editor?.view === 'bookings' ? ' is-booking' : editor?.view === 'leads' ? ' is-lead' : '')} labelledBy="record-title">
          {editor?.view === 'bookings' && <BookingDialog key={editor.key} editor={editor} data={data} access={access} onClose={() => setEditor(null)} refresh={refresh} setStatus={setStatus} />}
          {editor?.view === 'leads' && <LeadDialog key={editor.key} onClose={() => setEditor(null)} refresh={refresh} setStatus={setStatus}
            openLead={(reference) => { go('leads'); setDrawer({ type: 'leads', id: reference }); }} />}
          {editor && !['bookings', 'leads'].includes(editor.view) && <RecordDialog key={editor.key} editor={editor} data={data} access={access} onClose={() => setEditor(null)} refresh={refresh} setStatus={setStatus} />}
        </Modal>
      </div>
    </div>
  );
}
