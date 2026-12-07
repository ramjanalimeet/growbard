const $ = (selector) => document.querySelector(selector);
const views = {
  overview: ['সারসংক্ষেপ', 'সাম্প্রতিক অর্ডার'],
  orders: ['অর্ডার', 'সব অর্ডার'],
  meetings: ['মিটিং', 'মিটিংয়ের সময়সূচি'],
  contacts: ['যোগাযোগ', 'অর্ডার থেকে পাওয়া যোগাযোগ'],
  projects: ['প্রজেক্ট', 'চলমান ও সম্পন্ন প্রজেক্ট'],
};
const orderStatuses = {
  new: 'নতুন', contacted: 'যোগাযোগ হয়েছে', in_progress: 'কাজ চলছে',
  completed: 'সম্পন্ন', closed: 'বন্ধ',
};
const meetingStatuses = { scheduled: 'নির্ধারিত', done: 'সম্পন্ন', cancelled: 'বাতিল' };
const time = new Intl.DateTimeFormat('bn-BD', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dhaka' });
const month = new Intl.DateTimeFormat('bn-BD', { month: 'long', year: 'numeric', timeZone: 'Asia/Dhaka' });
const numbers = new Intl.NumberFormat('bn-BD');
let model = { orders: [], meetings: [] };
let meetingFilter = 'upcoming';
let search = '';

function element(tag, value, className) {
  const result = document.createElement(tag);
  if (value != null) result.textContent = value;
  if (className) result.className = className;
  return result;
}

async function api(route, method = 'GET', body) {
  const response = await fetch('/api/' + route, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error), { status: response.status });
  return data;
}

async function refresh() {
  try {
    model = await api('dashboard');
    $('#login-view').hidden = true;
    $('#dashboard-view').hidden = false;
    $('#dashboard-status').textContent = '';
    render();
  } catch (error) {
    if (error.status === 401) {
      $('#dashboard-view').hidden = true;
      $('#login-view').hidden = false;
    } else {
      const target = $('#dashboard-view').hidden ? '#boot-status' : '#dashboard-status';
      $(target).textContent = error.message;
      return;
    }
  }
  $('#boot-status').hidden = true;
}

function statusSelect(route, current, options) {
  const select = element('select');
  select.setAttribute('aria-label', 'স্ট্যাটাস');
  for (const [value, label] of Object.entries(options)) {
    const option = element('option', label);
    option.value = value;
    select.append(option);
  }
  select.value = current;
  select.onchange = async () => {
    select.disabled = true;
    try {
      await api(route, 'PATCH', { status: select.value });
      await refresh();
    } catch (error) {
      select.value = current;
      $('#dashboard-status').textContent = error.message;
    } finally {
      select.disabled = false;
    }
  };
  return select;
}

function drawMetrics(items) {
  $('#metrics').replaceChildren(...items.map(([label, count, icon]) => {
    const card = element('article', null, 'metric');
    card.append(element('span', icon), element('small', label), element('strong', numbers.format(count)));
    return card;
  }));
}

function drawTable(headers, rows, empty) {
  const container = $('#list');
  container.replaceChildren();
  if (!rows.length) {
    const placeholder = element('div', null, 'empty');
    placeholder.append(element('span', '▤'), element('p', empty));
    container.append(placeholder);
    return;
  }
  const scroll = element('div', null, 'table-scroll');
  const table = element('table');
  const header = table.createTHead().insertRow();
  for (const label of headers) {
    const cell = element('th', label);
    cell.scope = 'col';
    header.append(cell);
  }
  const body = table.createTBody();
  for (const values of rows) {
    const row = body.insertRow();
    for (const value of values) row.insertCell().append(value || '—');
  }
  scroll.append(table);
  container.append(scroll);
}

function orderList(view) {
  let orders = model.orders;
  if (view === 'projects') orders = orders.filter(({ status }) => ['in_progress', 'completed'].includes(status));
  if (view === 'overview') orders = orders.slice(0, 5);
  const needle = search.trim().toLowerCase();
  if (needle && view !== 'overview') {
    orders = orders.filter((order) => [order.reference, order.name, order.business, order.phone, order.area]
      .some((value) => value.toLowerCase().includes(needle)));
  }
  if (view === 'contacts') {
    const contacts = new Map();
    for (const order of orders) {
      const key = order.phone.slice(-10);
      if (!contacts.has(key)) contacts.set(key, order);
    }
    drawTable(['নাম', 'মোবাইল', 'ব্যবসা', 'এলাকা'], [...contacts.values()].map((order) =>
      [order.name, phoneLink(order.phone), order.business, order.area]), 'কোনো যোগাযোগ পাওয়া যায়নি।');
    return;
  }
  drawTable(['রেফারেন্স ও সময়', 'গ্রাহক', 'ব্যবসা ও ধরন', 'এলাকা', 'বার্তা', 'স্ট্যাটাস'], orders.map((order) => [
    order.reference + ' · ' + time.format(new Date(order.created)),
    contactCell(order), [order.business, order.category].filter(Boolean).join(' · '), order.area,
    order.message, statusSelect('orders/' + order.reference, order.status, orderStatuses),
  ]), view === 'projects' ? 'কোনো প্রজেক্ট পাওয়া যায়নি।' : 'কোনো অর্ডার পাওয়া যায়নি।');
}

function phoneLink(phone) {
  const link = element('a', phone);
  link.href = 'tel:' + phone;
  return link;
}

function contactCell(order) {
  const contact = element('div');
  contact.append(element('div', order.name), phoneLink(order.phone));
  return contact;
}

function meetingList() {
  const now = new Date().toISOString();
  const upcoming = (meeting) => meeting.status === 'scheduled' && meeting.starts >= now;
  const cancelled = (meeting) => meeting.status === 'cancelled';
  const past = (meeting) => !cancelled(meeting) && !upcoming(meeting);
  const meetings = model.meetings;
  drawMetrics([
    ['আসন্ন', meetings.filter(upcoming).length, '▦'],
    [month.format(new Date()), meetings.filter((meeting) => month.format(new Date(meeting.starts)) === month.format(new Date())).length, '▦'],
    ['অতীত মিটিং', meetings.filter(past).length, '◷'],
    ['বাতিল', meetings.filter(cancelled).length, '×'],
  ]);
  const rows = meetingFilter === 'upcoming' ? meetings.filter(upcoming) : meetings.filter((meeting) => !upcoming(meeting)).reverse();
  drawTable(['বিষয়', 'তারিখ ও সময়', 'স্ট্যাটাস'], rows.map((meeting) => [
    meeting.title, time.format(new Date(meeting.starts)),
    statusSelect('meetings/' + meeting.id, meeting.status, meetingStatuses),
  ]), meetingFilter === 'upcoming' ? 'আসন্ন কোনো মিটিং নেই।' : 'সাম্প্রতিক কোনো মিটিং নেই।');
}

function render() {
  const candidate = location.hash.slice(1);
  const view = Object.hasOwn(views, candidate) ? candidate : 'overview';
  $('#view-title').textContent = views[view][0];
  $('#breadcrumb').textContent = 'Growbard / ' + views[view][0];
  $('#list-title').textContent = views[view][1];
  for (const button of document.querySelectorAll('[data-view]')) {
    if (button.dataset.view === view) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  const controls = $('#list-controls');
  controls.replaceChildren();
  $('#meeting-form').hidden = view !== 'meetings';
  if (view === 'meetings') {
    for (const [value, label] of [['upcoming', 'আসন্ন'], ['recent', 'সাম্প্রতিক']]) {
      const button = element('button', label, 'btn ' + (value === meetingFilter ? 'dark' : 'outline'));
      button.setAttribute('aria-pressed', String(value === meetingFilter));
      button.onclick = () => {
        meetingFilter = value;
        render();
      };
      controls.append(button);
    }
    meetingList();
    return;
  }
  drawMetrics([
    ['মোট অর্ডার', model.orders.length, '▤'],
    ['নতুন অর্ডার', model.orders.filter((order) => order.status === 'new').length, '✦'],
    ['চলমান কাজ', model.orders.filter((order) => order.status === 'in_progress').length, '◷'],
    ['সম্পন্ন কাজ', model.orders.filter((order) => order.status === 'completed').length, '✓'],
  ]);
  if (view !== 'overview') {
    const input = element('input');
    input.type = 'search';
    input.placeholder = 'খুঁজুন…';
    input.setAttribute('aria-label', 'তালিকায় খুঁজুন');
    input.value = search;
    input.oninput = () => {
      search = input.value;
      orderList(view);
    };
    controls.append(input);
  }
  orderList(view);
}

function bindForm(selector, route, errorSelector) {
  const form = $(selector);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    $(errorSelector).textContent = '';
    try {
      await api(route, 'POST', Object.fromEntries(new FormData(form)));
      form.reset();
      await refresh();
    } catch (error) {
      $(errorSelector).textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
}
bindForm('#login-form', 'login', '#login-error');
bindForm('#meeting-form', 'meetings', '#dashboard-status');
for (const button of document.querySelectorAll('[data-view]')) {
  button.onclick = () => { location.hash = button.dataset.view; };
}
window.addEventListener('hashchange', () => {
  search = '';
  render();
});
$('#refresh').onclick = refresh;
$('#logout').onclick = async () => {
  try {
    await api('logout', 'POST');
    model = { orders: [], meetings: [] };
    render();
    await refresh();
  } catch (error) {
    $('#dashboard-status').textContent = error.message;
  }
};
refresh();
