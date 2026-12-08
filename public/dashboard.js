const $ = (selector) => document.querySelector(selector);
const views = {
  overview: 'Overview', leads: 'Leads', bookings: 'Bookings', offer: 'Landing Page',
  projects: 'Projects', earnings: 'Earnings', fund: 'Company Fund', costs: 'Costs',
};
const icons = {
  home: 'M3 10 12 3l9 7v10H5V10m5 10v-6h4v6',
  inbox: 'M3 14l3-8h12l3 8v5H3zm0 0h5l2 2h4l2-2h5',
  calendar: 'M5 5h14v15H5zm0 5h14M8 3v4m8-4v4',
  page: 'M6 3h8l4 4v14H6zm8 0v5h4M9 12h6m-6 4h6',
  folder: 'M3 6h7l2 2h9v11H3z',
  earnings: 'M4 19h16M7 15l5-5 3 2 5-6m-4 0h4v4',
  costs: 'M5 4h14v16H5zm3 5h8m-8 4h8m-8 4h4',
  plus: 'M12 5v14M5 12h14',
  close: 'm6 6 12 12M18 6 6 18',
  search: 'M20 20l-4.5-4.5M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z',
  edit: 'm4 20 4-.8L20 7l-3-3L5 16l-1 4Zm11-14 3 3',
  more: 'M5 12h.01m6.99 0h.01m6.99 0h.01',
  settings: 'M4 7h16M4 17h16M8 4v6m8 4v6',
  trash: 'M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5',
  balance: 'M4 7h16v13H4zM4 7V5l12-2v4m4 5h-5v3h5',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  check: 'm5 12 4 4L19 6',
  publish: 'M12 16V4m-4 4 4-4 4 4M5 15v5h14v-5',
  external: 'M13 4h7v7m0-7-9 9m7 0v7H4V6h7',
  logout: 'M12 4H5v16h7m-3-8h11m-4-4 4 4-4 4',
};
const viewIcons = {
  overview:'home', leads:'inbox', bookings:'calendar', offer:'page',
  projects:'folder', earnings:'earnings', fund:'balance', costs:'costs',
};
const emptyCopy = {
  leads:['No leads yet', 'Requests from your offer form will appear here.'],
  bookings:['No bookings yet', 'Add a booking to keep track of your next client call.'],
  projects:['No projects yet', 'Create a project here or start one from a lead.'],
  earnings:['No income entries yet', 'Record a payment to include it in your earnings.'],
  costs:['No costs yet', 'Add an expense to track what you spend.'],
};
const stages = {
  leads: { new: 'New', contacted: 'Contacted', in_progress: 'In progress', completed: 'Completed', closed: 'Closed' },
  bookings: { scheduled: 'Scheduled', done: 'Completed', cancelled: 'Cancelled' },
  projects: { active: 'Active', planned: 'Pending', paused: 'Paused', review: 'In review', completed: 'Completed', archived: 'Archived' },
  earnings: { pending: 'Pending', settled: 'Received', void: 'Cancelled' },
  costs: { pending: 'Pending', settled: 'Paid', void: 'Cancelled' },
};
const titles = { fund:'fund deposit', bookings:'booking', projects:'project', earnings:'income entry', costs:'cost entry' };
const lists = { leads:'orders', bookings:'meetings', projects:'projects', earnings:'ledger', costs:'ledger' };
const routes = { fund:'fund-deposits', bookings:'meetings', projects:'projects', earnings:'ledger', costs:'ledger' };
const taka = new Intl.NumberFormat('en-GB', { minimumFractionDigits:2, maximumFractionDigits:2 });
const money = { format: (value) => (value < 0 ? '−' : '') + '৳' + taka.format(Math.abs(value)) };
const day = new Intl.DateTimeFormat('en-GB', { dateStyle:'medium', timeZone:'UTC' });
const month = new Intl.DateTimeFormat('en-GB', { month:'long', year:'numeric', timeZone:'UTC' });
const dateLabel = (value) => value ? day.format(new Date(value + 'T00:00:00Z')) : '';
const monthLabel = (value) => month.format(new Date(value + '-01T00:00:00Z'));
const billingLabels = { one_time:'One-time', monthly:'Monthly' };
const digits = new Intl.NumberFormat('en-GB');
const time = new Intl.DateTimeFormat('en-GB', { dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Dhaka' });
let data;
let current = 'overview';
let filter = 'all';
let period = '';
let overviewPeriod = 'monthly';
const initialOverviewDate = new Date(Date.now() + 21_600_000);
let overviewYear = initialOverviewDate.getUTCFullYear();
let overviewMonth = initialOverviewDate.getUTCMonth();

function overviewMonthKey() {
  return overviewYear + '-' + String(overviewMonth + 1).padStart(2, '0');
}
let editing;

function el(tag, value, classes) {
  const node = document.createElement(tag);
  if (value != null) node.textContent = value;
  if (classes) node.className = classes;
  return node;
}

async function api(route, method = 'GET', values) {
  const response = await fetch('/api/' + route, {
    method,
    headers: values ? { 'Content-Type':'application/json' } : undefined,
    body: values ? JSON.stringify(values) : undefined,
  });
  const payload = await response.json();
  if (!response.ok) throw Object.assign(new Error(payload.error), { status:response.status });
  return payload;
}

function action(label, fn, icon) {
  const button = el('button', label, 'btn outline');
  if (icon) button.prepend(makeIcon(icon));
  button.type = 'button';
  button.onclick = async () => {
    button.disabled = true;
    try { await fn(); }
    catch (error) { $('#dashboard-status').textContent = error.message; }
    finally { button.disabled = false; }
  };
  return button;
}

function rowsFor(view) {
  const rows = data[lists[view]] || [];
  return view === 'earnings' || view === 'costs' ? rows.filter((row) => row.kind === view) : rows;
}

function tone(status) {
  if (['active','completed','settled','done'].includes(status)) return 'good';
  if (['pending','review','scheduled','new'].includes(status)) return 'warn';
  return 'neutral';
}

function badge(view, status) {
  const chip = el('span', stages[view][status] || status, 'workspace-chip');
  chip.dataset.tone = tone(status);
  return chip;
}

function stageSelect(view, row) {
  const select = el('select', null, 'workspace-stage');
  select.setAttribute('aria-label', 'Status');
  select.dataset.tone = tone(row.status);
  for (const [status, label] of Object.entries(stages[view])) {
    select.add(new Option(label, status, false, status === row.status));
  }
  select.onchange = async () => {
    select.disabled = true;
    try {
      const endpoint = view === 'leads' ? 'orders/' + row.reference : 'meetings/' + row.id;
      await api(endpoint, 'PATCH', { status:select.value });
      await refresh();
    } catch (error) {
      select.value = row.status;
      $('#dashboard-status').textContent = error.message;
    } finally {
      select.disabled = false;
    }
  };
  return select;
}

function detail(label, caption) {
  const block = el('div', label);
  if (caption) block.append(el('small', caption));
  return block;
}

function projectFor(id) {
  return data.projects.find((project) => project.id === id);
}

function projectName(id) {
  return projectFor(id)?.title || '—';
}

function access(view, edit = false) {
  if (view === 'overview') return true;
  const level = data?.actor.permissions[view];
  return Boolean(data?.actor.owner || level === 'edit' || (!edit && level === 'view'));
}

function cells(view, row) {
  const edit = () => access(view, true) ? action('Edit', () => openEditor(view, row), 'edit') : '';
  if (view === 'leads') {
    const phone = el('a', row.phone);
    phone.href = 'tel:' + row.phone;
    const contact = el('div', row.name);
    contact.append(el('small'));
    contact.lastElementChild.append(phone);
    const project = data.projects.find((item) => item.lead_reference === row.reference);
    const canOpen = project ? access('projects') : access('leads', true) && access('projects', true);
    const button = canOpen ? action(project ? 'View project' : 'Create project', async () => {
      if (!project) await api('orders/' + row.reference + '/project', 'POST');
      location.hash = 'projects';
      await refresh();
      const target = data.projects.find((item) => item.lead_reference === row.reference);
      if (target && access('projects', true)) openEditor('projects', target);
    }, project ? 'folder' : 'plus') : '';
    return [contact, detail(row.business || '—', [row.area, row.category].filter(Boolean).join(' · ')),
      (access(view, true) ? stageSelect(view, row) : badge(view, row.status)), time.format(new Date(row.created)), detail(row.message || '—', row.reference), button];
  }
  if (view === 'bookings') return [row.title, (access(view, true) ? stageSelect(view, row) : badge(view, row.status)), time.format(new Date(row.starts)), edit()];
  if (view === 'projects') {
    const actions = el('div', null, 'record-actions');
    if (access(view, true)) actions.append(edit());
    if (access('earnings', true)) actions.append(action('Record payment', () => openEditor('earnings', null, {
      title: 'Payment for ' + row.title,
      project_id: row.id,
      status: 'settled',
    }), 'earnings'));
    const received = ledgerTotal('earnings', (status, entry) => status === 'settled' && entry.project_id === row.id);
    return [detail(row.title, row.lead_reference), row.client, badge(view, row.status), billingLabels[row.billing_type],
      dateLabel(row.starts_on), dateLabel(row.due), row.billing_type === 'monthly' ? money.format(row.monthly_rate / 100) : '',
      access('earnings') ? money.format(received / 100) : '', actions.childElementCount ? actions : ''];
  }
  if (view === 'earnings') {
    const project = projectFor(row.project_id);
    return [dateLabel(row.booked_on), detail(project?.title || row.title, project && row.title !== project.title ? row.title : ''),
      project?.client || '', project ? billingLabels[project.billing_type] : '', badge(view, row.status), row.notes,
      money.format(row.amount / 100), edit()];
  }
  return [row.title, money.format(row.amount / 100), badge(view, row.status), row.booked_on, projectName(row.project_id), row.notes, edit()];
}

const headers = {
  leads:['Client','Business','Status','Received','Message / Reference','Actions'],
  bookings:['Subject','Status','Date and time','Actions'],
  projects:['Project','Client','Status','Type','Start date','End / due date','Monthly recurring','Received','Actions'],
  earnings:['Date','Project / Payment','Client','Type','Status','Note','Amount','Actions'],
  costs:['Description','Amount','Status','Date','Project','Notes','Actions'],
};

function renderTable() {
  const view = current;
  const needle = $('#record-search').value.trim().toLowerCase();
  const rows = rowsFor(view).filter((row) => (filter === 'all' || row.status === filter) &&
    (view !== 'earnings' || !period || row.booked_on.startsWith(period)) &&
    [...Object.values(row), projectName(row.project_id), projectFor(row.project_id)?.client]
      .some((value) => String(value ?? '').toLowerCase().includes(needle)));
  const visible = rows;
  const count = digits.format(visible.length) + (visible.length === 1 ? ' record' : ' records');
  const received = visible.reduce((sum, row) => sum + (row.status === 'settled' ? row.amount : 0), 0);
  $('#record-count').textContent = view === 'earnings' ? count + ' · ' + money.format(received / 100) : count;
  const list = $('#list');
  if (!visible.length) {
    const empty = el('div', null, 'workspace-empty');
    const hasFilters = needle || filter !== 'all' || (view === 'earnings' && period);
    const [title, description] = hasFilters
      ? ['No matches', 'Try a different search or clear the filters.']
      : emptyCopy[view];
    const mark = el('span', null, 'empty-icon');
    mark.append(makeIcon(hasFilters ? 'search' : viewIcons[view]));
    empty.append(mark, el('strong', title), el('p', description));
    if (hasFilters) {
      empty.append(action('Clear filters', () => {
        $('#record-search').value = '';
        filter = 'all';
        period = '';
        render();
        $('#record-search').focus();
      }));
    } else if (titles[view] && access(view, true)) {
      empty.append(action('New ' + titles[view], () => openEditor(view), 'plus'));
    }
    list.replaceChildren(empty);
    return;
  }
  const table = el('table');
  table.setAttribute('role', 'table');
  const header = table.createTHead().insertRow();
  const actionsAllowed = access(view, true) ||
    (view === 'projects' && access('earnings', true)) || (view === 'leads' && access('projects'));
  const labels = actionsAllowed ? headers[view] : headers[view].slice(0,-1);
  const moneyColumn = (label) => ['Amount','Monthly recurring','Received'].includes(label) && view !== 'leads';
  labels.forEach((label) => {
    const th = el('th', label);
    th.scope = 'col';
    if (moneyColumn(label)) th.classList.add('money-column');
    header.append(th);
  });
  const body = table.createTBody();
  for (const row of visible) {
    const line = body.insertRow();
    line.setAttribute('role', 'row');
    cells(view, row).slice(0, labels.length).forEach((value, index) => {
      const cell = line.insertCell();
      cell.setAttribute('role', 'cell');
      cell.classList.toggle('is-action', labels[index] === 'Actions');
      cell.classList.toggle('money-column', moneyColumn(labels[index]));
      cell.classList.toggle('is-empty', value === '' || value === null || value === '—');
      const label = el('span', labels[index], 'workspace-cell-label');
      label.setAttribute('aria-hidden', 'true');
      const content = el('div', null, 'workspace-cell-value');
      content.append(value || '—');
      cell.append(label, content);
    });
  }
  list.replaceChildren(table);
}

function ledgerTotal(kind, include) {
  return rowsFor(kind).reduce((sum, row) => sum + (include(row.status, row) ? row.amount : 0), 0);
}

function metrics() {
  const isSettled = (status) => status === 'settled';
  const earnings = ledgerTotal('earnings', isSettled);
  const costs = ledgerTotal('costs', isSettled);
  const deposits = data.deposits.reduce((sum, row) => sum + row.amount, 0);
  const active = data.projects.filter((row) => ['active','review'].includes(row.status));
  const planned = data.projects.filter((row) => row.status === 'planned');
  const projectIncome = ledgerTotal('earnings', (status, row) => status === 'settled' && row.project_id != null);
  const asMoney = (cents) => money.format(cents / 100);
  if (current === 'projects') {
    return [
      ['Active projects', 'folder', '', digits.format(active.length)],
      ['Pending projects', 'clock', '', digits.format(planned.length)],
      ['Total projects', 'folder', '', digits.format(data.projects.length)],
      ['Pending opportunity', 'clock', '', asMoney(planned.reduce((sum, row) => sum + row.estimated_value, 0))],
      ['Project earnings received', 'earnings', '', asMoney(projectIncome)],
    ];
  }
  if (current === 'earnings') {
    const thisMonth = datePart(new Date().toISOString()).slice(0,7);
    const previousDate = new Date(thisMonth + '-01T00:00:00Z');
    previousDate.setUTCMonth(previousDate.getUTCMonth() - 1);
    const lastMonth = previousDate.toISOString().slice(0,7);
    const incomeFor = (period) => ledgerTotal('earnings', (status, row) => status === 'settled' && row.booked_on.startsWith(period));
    return [
      [monthLabel(thisMonth) + ' received', 'calendar', '', asMoney(incomeFor(thisMonth))],
      [monthLabel(lastMonth) + ' received', 'clock', '', asMoney(incomeFor(lastMonth))],
      ['Monthly recurring', 'calendar', '', asMoney(active.reduce((sum, row) => sum + (row.billing_type === 'monthly' ? row.monthly_rate : 0), 0)), 'Active monthly rates'],
      ['Total received', 'earnings', '', asMoney(earnings)],
      ['Pending payments', 'balance', '', asMoney(ledgerTotal('earnings', (status) => status === 'pending'))],
    ];
  }
  if (current === 'fund') {
    const summary = data.fundSummary;
    return [
      ['Available Fund', 'balance', '', money.format((summary.income + deposits - summary.paid) / 100), 'Received income + deposits − paid costs'],
      ['Total Projects', 'folder', 'projects', digits.format(summary.projects)],
      ['Total Costs', 'costs', 'costs', money.format(summary.costs / 100), 'Paid and pending costs'],
      ['Income Received', 'earnings', 'earnings', money.format(summary.income / 100)],
    ];
  }
  const monthly = overviewPeriod === 'monthly';
  const prefix = monthly ? overviewMonthKey() : String(overviewYear);
  const label = monthly ? 'this month' : 'this year';
  const selected = (value) => Boolean(value?.startsWith(prefix));
  const income = ledgerTotal('earnings', (status, row) => status === 'settled' && selected(row.booked_on));
  const paidCosts = ledgerTotal('costs', (status, row) => status === 'settled' && selected(row.booked_on));
  return [
    ['New leads ' + label, 'inbox', 'leads', digits.format(data.orders.filter((row) => selected(datePart(row.created))).length)],
    ['Total bookings ' + label, 'calendar', 'bookings', digits.format(data.meetings.filter((row) => selected(datePart(row.starts))).length)],
    ['New projects ' + label, 'folder', 'projects', digits.format(data.projects.filter((row) => selected(datePart(row.created) || row.starts_on)).length)],
    ['Total income ' + label, 'earnings', 'earnings', asMoney(income)],
    ['Total costs ' + label, 'costs', 'costs', asMoney(paidCosts)],
    ['Net income ' + label, 'balance', '', asMoney(income - paidCosts)],
  ];
}

function renderDeposits() {
  const list = $('#fund-deposits');
  if (!data.deposits.length) {
    list.replaceChildren(el('li', 'No manual deposits yet.', 'fund-deposit-empty'));
    return;
  }
  list.replaceChildren(...data.deposits.map((deposit) => {
    const item = el('li');
    item.append(detail(deposit.title, [deposit.booked_on, deposit.notes].filter(Boolean).join(' · ')),
      el('strong', money.format(deposit.amount / 100)));
    return item;
  }));
}

function chartNode(tag, attributes, label) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  if (label !== undefined) node.textContent = label;
  return node;
}

function renderOverviewControls() {
  const values = { monthly:monthLabel(overviewMonthKey()), yearly:'Year · ' + overviewYear };
  for (const tab of document.querySelectorAll('[data-period]')) {
    const mode = tab.dataset.period;
    tab.textContent = values[mode];
    tab.setAttribute('aria-pressed', String(overviewPeriod === mode));
  }
}

function renderIncomeChart() {
  const year = overviewYear;
  $('#income-chart-year').textContent = 'INCOME · ' + year;
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const amounts = months.map((_, index) => {
    const prefix = year + '-' + String(index + 1).padStart(2, '0');
    return ledgerTotal('earnings', (status, row) => status === 'settled' && row.booked_on.startsWith(prefix)) / 100;
  });
  const monthly = overviewPeriod === 'monthly';
  const selectedAmount = monthly ? amounts[overviewMonth] : amounts.reduce((sum, value) => sum + value, 0);
  const selection = monthly ? monthLabel(overviewMonthKey()) : String(year);
  $('#income-chart-selection').textContent = selection + ': ' + money.format(selectedAmount);
  const peak = Math.max(...amounts, 1);
  const compact = new Intl.NumberFormat('en-GB', { notation:'compact', maximumFractionDigits:1 });
  const chart = chartNode('svg', {
    viewBox:'0 0 864 186', role:'img',
    'aria-label':year + ' monthly income in Bangladeshi taka. ' +
      months.map((name,index) => name + ' ' + money.format(amounts[index])).join(', '),
  });
  const top = 22;
  const baseline = 162;
  months.forEach((name,index) => {
    const amount = amounts[index];
    const x = 13 + index * 72;
    const selected = monthly && index === overviewMonth;
    const track = chartNode('rect', {
      x,y:top,width:46,height:baseline-top,rx:6,class:'income-track' + (selected ? ' is-selected' : ''),
    });
    const group = chartNode('g', {});
    group.append(chartNode('title', {}, name + ': ' + money.format(amount)), track);
    if (amount > 0) {
      const height = Math.max(3, amount / peak * (baseline - top));
      group.append(chartNode('rect', {x,y:baseline-height,width:46,height,rx:5,class:'income-bar'}));
      const full = money.format(amount);
      group.append(chartNode('text', {x:x+23,y:14,'text-anchor':'middle',class:'income-value'},
        full.length > 9 ? '৳' + compact.format(amount) : full));
    }
    group.append(chartNode('text', {
      x:x+23,y:178,'text-anchor':'middle',class:'income-axis' + (selected ? ' is-selected' : ''),
    }, name));
    chart.append(group);
  });
  $('#income-chart-plot').replaceChildren(chart);
}

function render() {
  const offer = current === 'offer';
  const overview = current === 'overview';
  const fund = current === 'fund';
  const earnings = current === 'earnings';
  $('#workspace-no-access').hidden = true;
  const showMetrics = overview || fund || earnings || current === 'projects';
  $('.workspace-main').classList.toggle('overview-mode', overview);
  $('.workspace-top').hidden = overview;
  $('#income-chart').hidden = !overview || !access('earnings');
  $('#overview-period').hidden = !overview;
  if (overview) {
    renderOverviewControls();
    if (access('earnings')) renderIncomeChart();
  }
  $('#payment-history-heading').hidden = !earnings;
  $('#period-field').hidden = !earnings;
  $('#record-search').placeholder = earnings ? 'Search earnings…' : current === 'projects' ? 'Search projects…' : 'Search…';
  if (earnings) {
    const dates = [...new Set(rowsFor('earnings').map((row) => row.booked_on.slice(0,7)))].sort().reverse();
    $('#record-period').replaceChildren(new Option('All dates', ''), ...dates.map((date) => new Option(monthLabel(date), date)));
    $('#record-period').value = period;
  }
  $('#breadcrumb').textContent = 'Growbard / ' + views[current];
  $('#view-title').textContent = views[current];
  const add = $('#new-record');
  const addView = current;
  add.hidden = !titles[addView] || !access(addView, true);
  add.querySelector('span').textContent = fund ? 'Add fund' : titles[addView] ? 'New ' + titles[addView] : '';
  add.onclick = () => openEditor(addView);
  for (const item of document.querySelectorAll('[data-view]')) {
    item.hidden = !access(item.dataset.view);
    if (item.dataset.view === current) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
  for (const group of document.querySelectorAll('.workspace-group')) {
    group.hidden = !group.querySelector('[data-view]:not([hidden])');
  }
  $('.workspace-menu-group').hidden = !['fund','costs'].some((section) => access(section));
  $('#mobile-more').classList.toggle('is-current', ['offer','earnings','fund','costs'].includes(current));
  $('#records').hidden = offer || fund || overview;
  $('#offer-editor').hidden = !offer;
  $('#metrics').hidden = !showMetrics;
  $('#metrics').classList.toggle('fund-metrics', fund);
  $('#fund-history').hidden = !fund;
  if (fund) renderDeposits();
  if (offer) {
    for (const field of $('#offer-editor').querySelectorAll('input, textarea')) field.readOnly = !access('offer', true);
    $('#offer-editor button[type=submit], #offer-editor button:not([type])').hidden = !access('offer', true);
    for (const [key, value] of Object.entries(data.offer)) $('#offer-editor').elements.namedItem(key).value = value;
    return;
  }
  if (showMetrics) {
    const visibleMetrics = metrics().filter(([label, icon, route]) => {
      if (overview) return route ? access(route) : access('earnings') && access('costs');
      if (current === 'projects' && icon === 'earnings') return access('earnings');
      if (current === 'earnings' && label === 'Monthly recurring') return access('projects');
      return true;
    });
    $('#metrics').hidden = visibleMetrics.length === 0;
    $('#workspace-no-access').hidden = !overview || visibleMetrics.length > 0 || access('offer') || access('fund');
    $('#metrics').replaceChildren(...visibleMetrics.map(([label, icon, route, value, note]) => {
      const link = route && access(route);
      const card = el(link ? 'a' : 'article', null, 'metric-card');
      if (link) card.href = '#' + route;
      if (icon === 'balance' || label === 'Available fund') card.classList.add('metric-balance');
      const top = el('span', null, 'metric-top');
      const mark = el('span', null, 'metric-icon');
      mark.append(makeIcon(icon));
      top.append(mark);
      if (link) top.append(makeIcon('arrow'));
      card.append(top, el('small', label), el('strong', value));
      if (note) card.append(el('small', note, 'metric-note'));
      return card;
    }));
  }
  if (fund || overview) return;
  const tabs = $('#list-tabs');
  const items = [['all','All'], ...Object.entries(stages[current])];
  tabs.replaceChildren(...items.map(([status,label]) => {
    const button = el('button', label);
    button.type = 'button';
    button.dataset.filter = status;
    button.setAttribute('aria-pressed', String(status === filter));
    button.onclick = () => {
      filter = status;
      for (const tab of tabs.querySelectorAll('button')) tab.setAttribute('aria-pressed', String(tab === button));
      renderTable();
    };
    return button;
  }));
  renderTable();
}

async function refresh() {
  try {
    data = await api('dashboard');
    if (!access(current)) current = 'overview';
    document.querySelector('[data-settings-panel=users]').hidden = !data.actor.owner;
    $('#login-view').hidden = true;
    $('#dashboard-view').hidden = false;
    $('#boot-status').hidden = true;
    $('#dashboard-status').textContent = '';
    render();
  } catch (error) {
    if (error.status === 401) {
      data = undefined;
      $('#record-dialog').close();
      $('#settings-dialog').close();
      $('#login-view').hidden = false;
      $('#dashboard-view').hidden = true;
      $('#boot-status').hidden = true;
    } else {
      const output = $('#dashboard-view').hidden ? '#boot-status' : '#dashboard-status';
      $(output).textContent = error.message;
      $(output).hidden = false;
    }
  }
}

const datePart = (iso) => iso ? new Date(new Date(iso).valueOf() + 21_600_000).toISOString().slice(0,16) : '';
const fieldsByView = {
  bookings: [['title','Booking subject','text',120,true],['starts','Date and time (Dhaka)','datetime-local',0,true]],
  projects: [['title','Project name','text',120,true],['client','Client','text',100],
    ['billing_type','Billing type','billing'],['starts_on','Start date','date'],['due','End / due date','date'],
    ['monthly_rate','Monthly rate (BDT)','number'],['estimated_value','Estimated project value (BDT)','number']],
};
const ledgerFields = [['title','Description','text',120,true],['amount','Amount (BDT)','number',0,true],['booked_on','Date','date',0,true],['project_id','Project','project']];

function openEditor(view, row, defaults = {}) {
  if (!access(view, true)) return;
  $('#dashboard-status').textContent = '';
  editing = { view, id:row?.id, requestKey:view === 'fund' ? crypto.randomUUID() : undefined };
  $('#record-title').textContent = view === 'fund' ? 'Add fund' : (row ? 'Edit ' : 'New ') + titles[view];
  $('#record-error').textContent = '';
  $('#record-form').hidden = false;
  $('#delete-confirmation').hidden = true;
  $('#delete-record').hidden = !row?.id;
  const fields = [...(fieldsByView[view] || ledgerFields)].filter(([name]) => name !== 'project_id' || (view !== 'fund' && access('projects')));
  if (view !== 'fund') fields.push(['status','Status','status']);
  if (view !== 'bookings') fields.push(['notes','Notes','textarea',1000]);
  $('#record-fields').replaceChildren(...fields.map(([name,label,type,max,required]) => {
    const wrapper = el('label',label);
    let input;
    let value = row?.[name] ?? defaults[name] ?? '';
    if (['status','project','billing'].includes(type)) {
      input = el('select');
      const options = type === 'status' ? Object.entries(stages[view]) : type === 'billing' ? Object.entries(billingLabels) :
        [['','Select a project'], ...data.projects.map((project) => [project.id, project.title])];
      for (const [key,caption] of options) input.add(new Option(caption,key));
      value ||= view === 'projects' && type === 'status' ? 'planned' : options[0][0];
    } else {
      input = el(type === 'textarea' ? 'textarea' : 'input');
      if (type === 'textarea') input.rows = 3;
      else input.type = type;
      if (max) input.maxLength = max;
      if (type === 'number') {
        input.min = name === 'amount' ? '0.01' : '0';
        input.step = '0.01';
        value = row && row[name] != null ? String(row[name] / 100) : '';
      }
      if (name === 'starts') value = datePart(row?.starts);
      if (name === 'booked_on' && !row) value = datePart(new Date().toISOString()).slice(0,10);
    }
    input.name = name;
    input.required = Boolean(required);
    input.value = value;
    wrapper.append(input);
    return wrapper;
  }));
  $('#record-dialog').showModal();
}

$('#record-form').onsubmit = async (event) => {
  event.preventDefault();
  const { view, id, requestKey } = editing;
  const body = Object.fromEntries(new FormData(event.currentTarget));
  const route = routes[view];
  if (route === 'ledger') body.kind = view;
  if (requestKey) body.request_key = requestKey;
  const button = event.currentTarget.querySelector('button:not([type=button])');
  button.disabled = true;
  try {
    await api(route + (id ? '/' + id : ''), id ? 'PATCH' : 'POST', body);
    $('#record-dialog').close();
    await refresh();
    $('#dashboard-status').textContent = 'Changes saved.';
  } catch (error) { $('#record-error').textContent = error.message; }
  finally { button.disabled = false; }
};
for (const button of [$('#close-record'), $('#cancel-record')]) {
  button.onclick = () => $('#record-dialog').close();
}

const deleteForm = $('#delete-confirmation');
const confirmation = deleteForm.elements.confirmation;
const confirmButton = $('#confirm-delete');
$('#delete-record').onclick = () => {
  $('#record-form').hidden = true;
  deleteForm.hidden = false;
  $('#record-title').textContent = 'Delete ' + titles[editing.view];
  $('#delete-project-note').hidden = editing.view !== 'projects';
  $('#delete-error').textContent = '';
  deleteForm.reset();
  confirmButton.disabled = true;
  confirmation.focus();
};
$('#cancel-delete').onclick = () => {
  deleteForm.hidden = true;
  $('#record-form').hidden = false;
  $('#record-title').textContent = 'Edit ' + titles[editing.view];
  $('#delete-record').focus();
};
confirmation.oninput = () => { confirmButton.disabled = confirmation.value !== 'Confirm'; };
deleteForm.onsubmit = async (event) => {
  event.preventDefault();
  if (confirmation.value !== 'Confirm' || confirmButton.disabled) return;
  const { view, id } = editing;
  confirmButton.disabled = true;
  confirmation.disabled = true;
  $('#delete-error').textContent = '';
  try {
    await api(routes[view] + '/' + id, 'DELETE', { confirmation:confirmation.value, kind:view });
    $('#record-dialog').close();
    await refresh();
    $('#dashboard-status').textContent = 'Record deleted.';
  } catch (error) {
    $('#delete-error').textContent = error.message;
  } finally {
    confirmation.disabled = false;
    confirmButton.disabled = confirmation.value !== 'Confirm';
  }
};

for (const tab of document.querySelectorAll('[data-period]')) {
  tab.onclick = () => {
    overviewPeriod = tab.dataset.period;
    render();
  };
}
for (const arrow of document.querySelectorAll('[data-step]')) {
  arrow.onclick = () => {
    const step = Number(arrow.dataset.step);
    if (arrow.dataset.unit === 'year') {
      overviewYear += step;
      overviewPeriod = 'yearly';
    } else {
      const date = new Date(Date.UTC(overviewYear, overviewMonth + step, 1));
      overviewYear = date.getUTCFullYear();
      overviewMonth = date.getUTCMonth();
      overviewPeriod = 'monthly';
    }
    render();
  };
}

function bindForm(id, endpoint, method, status, callback) {
  $(id).onsubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button');
    button.disabled = true;
    $(status).textContent = '';
    try {
      await api(endpoint, method, Object.fromEntries(new FormData(form)));
      await callback(form);
    } catch (error) { $(status).textContent = error.message; }
    finally { button.disabled = false; }
  };
}
bindForm('#login-form','login','POST','#login-error',async (form) => {
  form.reset();
  await refresh();
});
bindForm('#offer-editor','offer','PATCH','#dashboard-status',async () => {
  await refresh();
  $('#dashboard-status').textContent = 'Offer page changes published.';
});

$('#record-search').oninput = renderTable;
$('#record-period').onchange = (event) => {
  period = event.target.value;
  renderTable();
};
const workspaceMenu = $('#workspace-menu');
const menuControls = [$('#mobile-more'), $('#mobile-tools')];
for (const control of menuControls) {
  control.onclick = () => {
    workspaceMenu.showModal();
    control.setAttribute('aria-expanded', 'true');
  };
}
workspaceMenu.addEventListener('close', () => {
  for (const control of menuControls) control.setAttribute('aria-expanded', 'false');
});
matchMedia('(max-width: 740px)').addEventListener('change', (event) => {
  if (!event.matches && workspaceMenu.open) workspaceMenu.close();
});
for (const logout of document.querySelectorAll('[data-logout]')) {
  logout.onclick = async () => {
    if (workspaceMenu.open) workspaceMenu.close();
    if ($('#settings-dialog').open) $('#settings-dialog').close();
    try { await api('logout', 'POST'); await refresh(); }
    catch (error) { $('#dashboard-status').textContent = error.message; }
  };
}
const userSections = {
  leads:'Leads', bookings:'Bookings', projects:'Projects', earnings:'Earnings',
  costs:'Costs', fund:'Company Fund', offer:'Landing Page',
};
const userEditor = $('#user-editor');
let editingUser;
let usersRequest = 0;
const permissionFields = $('#user-permissions');
for (const [key, name] of Object.entries(userSections)) {
  const label = el('label', name);
  const select = el('select');
  select.name = 'permission_' + key;
  for (const [value, caption] of [['none','No access'],['view','View only'],['edit','Can edit']]) {
    select.add(new Option(caption, value));
  }
  label.append(select);
  permissionFields.append(label);
}

function editUser(user) {
  editingUser = user?.id;
  userEditor.reset();
  userEditor.elements.username.value = user?.username || '';
  userEditor.elements.active.checked = user?.active ?? true;
  userEditor.elements.password.type = 'password';
  userEditor.elements.password.required = !user;
  userEditor.elements.password.placeholder = user ? 'Leave blank to keep the current password' : 'At least 12 characters';
  for (const key of Object.keys(userSections)) {
    userEditor.elements['permission_' + key].value = user?.permissions[key] || 'none';
  }
  $('#user-editor-title').textContent = user ? 'Edit user' : 'Add user';
  $('#user-editor-error').textContent = '';
  userEditor.hidden = false;
  userEditor.elements.username.focus();
}

async function loadUsers() {
  const request = ++usersRequest;
  const output = $('#users-status');
  output.textContent = 'Loading users…';
  try {
    const { users } = await api('users');
    if (request !== usersRequest) return;
    $('#user-list').replaceChildren(...users.map((user) => {
      const row = el('li');
      const description = el('div');
      const sections = Object.keys(user.permissions).length;
      description.append(el('strong', user.username), el('small',
        (user.active ? 'Active' : 'Disabled') + ' · ' + sections + (sections === 1 ? ' section' : ' sections')));
      row.append(description, action('Edit user', () => editUser(user), 'edit'));
      return row;
    }));
    output.textContent = users.length ? '' : 'No team users yet.';
  } catch (error) {
    if (request === usersRequest) output.textContent = error.message;
  }
}

function settingsPanel(panel) {
  const users = panel === 'users' && data.actor.owner;
  $('#settings-general').hidden = users;
  $('#settings-users').hidden = !users;
  for (const tab of document.querySelectorAll('[data-settings-panel]')) {
    tab.setAttribute('aria-pressed', String(tab.dataset.settingsPanel === (users ? 'users' : 'general')));
  }
  if (users) loadUsers();
}
for (const button of document.querySelectorAll('[data-settings]')) {
  button.onclick = () => {
    if (workspaceMenu.open) workspaceMenu.close();
    $('#settings-username').textContent = data.actor.username;
    $('#settings-role').textContent = data.actor.owner ? 'Owner' : 'Team member';
    settingsPanel('general');
    $('#settings-dialog').showModal();
  };
}
$('#settings-dialog').addEventListener('close', () => {
  usersRequest += 1;
  userEditor.reset();
  userEditor.hidden = true;
  $('#user-list').replaceChildren();
});
for (const tab of document.querySelectorAll('[data-settings-panel]')) tab.onclick = () => settingsPanel(tab.dataset.settingsPanel);
$('#add-user').onclick = () => editUser(null);
$('#cancel-user').onclick = () => {
  userEditor.reset();
  userEditor.hidden = true;
  $('#add-user').focus();
};
$('#generate-password').onclick = () => {
  const input = userEditor.elements.password;
  input.value = crypto.randomUUID();
  input.type = 'text';
  input.focus();
  input.select();
};
userEditor.onsubmit = async (event) => {
  event.preventDefault();
  const id = editingUser;
  const fields = userEditor.elements;
  const permissions = Object.fromEntries(Object.keys(userSections).map((key) => [key, fields['permission_' + key].value]));
  const body = { username:fields.username.value, password:fields.password.value, active:fields.active.checked, permissions };
  const button = userEditor.querySelector('button[type=submit]');
  button.disabled = true;
  $('#user-editor-error').textContent = '';
  try {
    await api(id ? 'users/' + id : 'users', id ? 'PATCH' : 'POST', body);
    userEditor.reset();
    userEditor.hidden = true;
    await loadUsers();
    $('#add-user').focus();
  } catch (error) { $('#user-editor-error').textContent = error.message; }
  finally { button.disabled = false; }
};

function makeIcon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('class','workspace-icon');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('viewBox','0 0 24 24');
  const path = document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',icons[name]);
  svg.append(path);
  return svg;
}
for (const item of document.querySelectorAll('[data-icon]')) item.prepend(makeIcon(item.dataset.icon));
for (const item of document.querySelectorAll('[data-view]')) {
  item.onclick = () => {
    if (workspaceMenu.open) workspaceMenu.close();
    if (current === item.dataset.view) return;
    location.hash = item.dataset.view;
  };
}
function syncView() {
  const candidate = location.hash.slice(1);
  const aliases = { orders:'leads', contacts:'leads', meetings:'bookings' };
  const view = Object.hasOwn(aliases,candidate) ? aliases[candidate] : candidate;
  current = Object.hasOwn(views,view) && (!data || access(view)) ? view : 'overview';
  filter = 'all';
  period = '';
  $('#dashboard-status').textContent = '';
  $('#record-search').value = '';
  if (data) render();
}
window.addEventListener('hashchange', () => {
  syncView();
  window.scrollTo(0, 0);
  $('#view-title').focus({ preventScroll:true });
});
syncView();
refresh();
