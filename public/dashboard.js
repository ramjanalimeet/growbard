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

function cells(view, row) {
  const edit = () => action('Edit', () => openEditor(view, row), 'edit');
  if (view === 'leads') {
    const phone = el('a', row.phone);
    phone.href = 'tel:' + row.phone;
    const contact = el('div', row.name);
    contact.append(el('small'));
    contact.lastElementChild.append(phone);
    const project = data.projects.find((item) => item.lead_reference === row.reference);
    const button = action(project ? 'View project' : 'Create project', async () => {
      if (!project) await api('orders/' + row.reference + '/project', 'POST');
      location.hash = 'projects';
      await refresh();
      const target = data.projects.find((item) => item.lead_reference === row.reference);
      if (target) openEditor('projects', target);
    }, project ? 'folder' : 'plus');
    return [contact, detail(row.business || '—', [row.area, row.category].filter(Boolean).join(' · ')),
      stageSelect(view, row), time.format(new Date(row.created)), detail(row.message || '—', row.reference), button];
  }
  if (view === 'bookings') return [row.title, stageSelect(view, row), time.format(new Date(row.starts)), edit()];
  if (view === 'projects') {
    const actions = el('div', null, 'record-actions');
    actions.append(edit(), action('Record payment', () => openEditor('earnings', null, {
      title: 'Payment for ' + row.title,
      project_id: row.id,
      status: 'settled',
    }), 'earnings'));
    const received = ledgerTotal('earnings', (status, entry) => status === 'settled' && entry.project_id === row.id);
    return [detail(row.title, row.lead_reference), row.client, badge(view, row.status), billingLabels[row.billing_type],
      dateLabel(row.starts_on), dateLabel(row.due), row.billing_type === 'monthly' ? money.format(row.monthly_rate / 100) : '',
      money.format(received / 100), actions];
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

function tableView() {
  if (current === 'overview') return 'leads';
  return current === 'fund' ? 'costs' : current;
}

function renderTable() {
  const view = tableView();
  const needle = $('#record-search').value.trim().toLowerCase();
  const rows = rowsFor(view).filter((row) => (filter === 'all' || row.status === filter) &&
    (view !== 'earnings' || !period || row.booked_on.startsWith(period)) &&
    [...Object.values(row), projectName(row.project_id), projectFor(row.project_id)?.client]
      .some((value) => String(value ?? '').toLowerCase().includes(needle)));
  const visible = current === 'overview' ? rows.slice(0, 5) : rows;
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
    } else if (current !== 'fund' && titles[view]) {
      empty.append(action('New ' + titles[view], () => openEditor(view), 'plus'));
    }
    list.replaceChildren(empty);
    return;
  }
  const table = el('table');
  table.setAttribute('role', 'table');
  const header = table.createTHead().insertRow();
  const labels = current === 'fund' ? headers[view].slice(0, -1) : headers[view];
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
    return [
      ['Available Fund', 'balance', '', money.format((earnings + deposits - costs) / 100), 'Received income + deposits − paid costs'],
      ['Total Projects', 'folder', 'projects', digits.format(data.projects.length)],
      ['Total Costs', 'costs', 'costs', money.format(ledgerTotal('costs', (status) => status !== 'void') / 100), 'Paid and pending costs'],
      ['Income Received', 'earnings', 'earnings', money.format(earnings / 100)],
    ];
  }
  return [
    ['New leads', 'inbox', 'leads', digits.format(data.orders.filter((row) => row.status === 'new').length)],
    ['Upcoming bookings', 'calendar', 'bookings', digits.format(data.meetings.filter((row) => row.status === 'scheduled' && row.starts >= new Date().toISOString()).length)],
    ['Active projects', 'folder', 'projects', digits.format(data.projects.filter((row) => ['active','review'].includes(row.status)).length)],
    ['Income received', 'earnings', 'earnings', money.format(earnings / 100)],
    ['Costs paid', 'costs', 'costs', money.format(costs / 100)],
    ['Available fund', 'balance', 'fund', asMoney(earnings + deposits - costs)],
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

function renderOverviewActivity() {
  const panels = [
    ['Upcoming bookings', 'bookings', data.meetings
      .filter((row) => row.status === 'scheduled' && row.starts >= new Date().toISOString())
      .slice(0,3).map((row) => [row.title, time.format(new Date(row.starts))]), 'No upcoming bookings.'],
    ['Active projects', 'projects', data.projects.filter((row) => ['active','review'].includes(row.status))
      .slice(0,3).map((row) => [row.title, row.due ? 'Due ' + dateLabel(row.due) : row.client]), 'No active projects.'],
  ];
  $('#overview-activity').replaceChildren(...panels.map(([title, route, rows, empty]) => {
    const panel = el('article', null, 'workspace-records overview-panel');
    const heading = el('div', null, 'fund-costs-heading');
    const link = el('a', route === 'bookings' ? 'View bookings' : 'View projects', 'records-link');
    link.href = '#' + route;
    link.append(makeIcon('arrow'));
    heading.append(el('h2', title), link);
    const list = el('ul', null, 'fund-deposits');
    if (!rows.length) list.append(el('li', empty, 'fund-deposit-empty'));
    for (const [name, subtitle] of rows) {
      const item = el('li');
      item.append(detail(name, subtitle));
      list.append(item);
    }
    panel.append(heading, list);
    return panel;
  }));
}

function render() {
  const offer = current === 'offer';
  const overview = current === 'overview';
  const fund = current === 'fund';
  const earnings = current === 'earnings';
  const showMetrics = overview || fund || earnings || current === 'projects';
  $('.workspace-main').classList.toggle('overview-mode', overview);
  $('.workspace-top').hidden = overview;
  $('#overview-activity').hidden = !overview;
  if (overview) renderOverviewActivity();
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
  $('#view-icon').replaceChildren(makeIcon(viewIcons[current]));
  const add = $('#new-record');
  const addView = current;
  add.hidden = !titles[addView];
  add.querySelector('span').textContent = fund ? 'Add fund' : titles[addView] ? 'New ' + titles[addView] : '';
  add.onclick = () => openEditor(addView);
  for (const item of document.querySelectorAll('[data-view]')) {
    if (item.dataset.view === current) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
  $('#mobile-more').classList.toggle('is-current', ['offer','earnings','fund','costs'].includes(current));
  $('#records').hidden = offer;
  $('#offer-editor').hidden = !offer;
  $('#metrics').hidden = !showMetrics;
  $('#metrics').classList.toggle('fund-metrics', fund);
  $('#fund-costs-heading').hidden = !fund;
  $('#fund-history').hidden = !fund;
  if (fund) renderDeposits();
  if (offer) {
    for (const [key, value] of Object.entries(data.offer)) $('#offer-editor').elements.namedItem(key).value = value;
    return;
  }
  if (showMetrics) {
    $('#metrics').replaceChildren(...metrics().map(([label, icon, route, value, note]) => {
      const card = el(route ? 'a' : 'article', null, 'metric-card');
      if (route) card.href = '#' + route;
      if (icon === 'balance' || label === 'Available fund') card.classList.add('metric-balance');
      const top = el('span', null, 'metric-top');
      const mark = el('span', null, 'metric-icon');
      mark.append(makeIcon(icon));
      top.append(mark);
      if (route) top.append(makeIcon('arrow'));
      card.append(top, el('small', label), el('strong', value));
      if (note) card.append(el('small', note, 'metric-note'));
      return card;
    }));
  }
  const tabs = $('#list-tabs');
  if (overview) {
    const all = el('a', 'View all leads', 'records-link');
    all.href = '#leads';
    all.append(makeIcon('arrow'));
    tabs.replaceChildren(el('h2', 'Recent leads'), all);
  }
  else {
    const items = [['all','All'], ...Object.entries(stages[tableView()])];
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
  }
  renderTable();
}

async function refresh() {
  try {
    data = await api('dashboard');
    $('#login-view').hidden = true;
    $('#dashboard-view').hidden = false;
    $('#boot-status').hidden = true;
    $('#dashboard-status').textContent = '';
    render();
  } catch (error) {
    if (error.status === 401) {
      data = undefined;
      $('#record-dialog').close();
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
  $('#dashboard-status').textContent = '';
  editing = { view, id:row?.id, requestKey:view === 'fund' ? crypto.randomUUID() : undefined };
  $('#record-title').textContent = view === 'fund' ? 'Add fund' : (row ? 'Edit ' : 'New ') + titles[view];
  $('#record-error').textContent = '';
  const fields = [...(fieldsByView[view] || (view === 'fund' ? ledgerFields.slice(0,3) : ledgerFields))];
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
    try { await api('logout', 'POST'); await refresh(); }
    catch (error) { $('#dashboard-status').textContent = error.message; }
  };
}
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
  current = Object.hasOwn(views,view) ? view : 'overview';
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
