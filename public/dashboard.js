const $ = (selector) => document.querySelector(selector);
const views = {
  overview: 'Overview', leads: 'Leads', bookings: 'Bookings', offer: 'Landing Page',
  projects: 'Projects', earnings: 'Earnings', costs: 'Costs', employees: 'Employees',
};
const icons = {
  home: 'M3 10 12 3l9 7v10H5V10m5 10v-6h4v6',
  inbox: 'M3 14l3-8h12l3 8v5H3zm0 0h5l2 2h4l2-2h5',
  calendar: 'M5 5h14v15H5zm0 5h14M8 3v4m8-4v4',
  page: 'M6 3h8l4 4v14H6zm8 0v5h4M9 12h6m-6 4h6',
  folder: 'M3 6h7l2 2h9v11H3z',
  earnings: 'M4 19h16M7 15l5-5 3 2 5-6m-4 0h4v4',
  costs: 'M5 4h14v16H5zm3 5h8m-8 4h8m-8 4h4',
  people: 'M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m17 0v-2a4 4 0 0 0-3-4M13 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0zm5-3a3.5 3.5 0 0 1 0 7',
  external: 'M13 4h7v7m0-7-9 9m7 0v7H4V6h7',
  logout: 'M12 4H5v16h7m-3-8h11m-4-4 4 4-4 4',
};
const stages = {
  leads: { new: 'নতুন', contacted: 'যোগাযোগ হয়েছে', in_progress: 'কাজ চলছে', completed: 'সম্পন্ন', closed: 'বন্ধ' },
  bookings: { scheduled: 'নির্ধারিত', done: 'সম্পন্ন', cancelled: 'বাতিল' },
  projects: { planned: 'পরিকল্পনায়', active: 'চলছে', review: 'রিভিউ', completed: 'সম্পন্ন', archived: 'আর্কাইভ' },
  earnings: { pending: 'বাকি', settled: 'পেয়েছি', void: 'বাতিল' },
  costs: { pending: 'বাকি', settled: 'পরিশোধিত', void: 'বাতিল' },
  employees: { active: 'সক্রিয়', inactive: 'নিষ্ক্রিয়' },
};
const titles = { bookings:'বুকিং', projects:'প্রজেক্ট', earnings:'আয়', costs:'খরচ', employees:'কর্মী' };
const lists = { leads:'orders', bookings:'meetings', projects:'projects', earnings:'ledger', costs:'ledger', employees:'employees' };
const routes = { bookings:'meetings', projects:'projects', earnings:'ledger', costs:'ledger', employees:'employees' };
const money = new Intl.NumberFormat('bn-BD', { style:'currency', currency:'BDT', maximumFractionDigits:2 });
const digits = new Intl.NumberFormat('bn-BD');
const time = new Intl.DateTimeFormat('bn-BD', { dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Dhaka' });
let data;
let current = 'overview';
let filter = 'all';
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

function action(label, fn) {
  const button = el('button', label, 'btn outline');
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
  select.setAttribute('aria-label', 'স্ট্যাটাস');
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

function projectName(id) {
  return data.projects.find((project) => project.id === id)?.title || '—';
}

function cells(view, row) {
  const edit = () => action('Edit', () => openEditor(view, row));
  if (view === 'leads') {
    const phone = el('a', row.phone);
    phone.href = 'tel:' + row.phone;
    const contact = el('div', row.name);
    contact.append(el('small'));
    contact.lastElementChild.append(phone);
    const project = data.projects.find((item) => item.lead_reference === row.reference);
    const button = action(project ? 'প্রজেক্ট দেখুন' : 'প্রজেক্ট বানান', async () => {
      if (!project) await api('orders/' + row.reference + '/project', 'POST');
      location.hash = 'projects';
      await refresh();
    });
    return [contact, detail(row.business || '—', [row.area, row.category].filter(Boolean).join(' · ')),
      stageSelect(view, row), time.format(new Date(row.created)), detail(row.message || '—', row.reference), button];
  }
  if (view === 'bookings') return [row.title, stageSelect(view, row), time.format(new Date(row.starts)), edit()];
  if (view === 'projects') return [detail(row.title, row.lead_reference), row.client, badge(view, row.status), row.due, row.notes, edit()];
  if (view === 'employees') return [row.name, row.role, row.phone, badge(view, row.status), row.notes, edit()];
  return [row.title, money.format(row.amount / 100), badge(view, row.status), row.booked_on, projectName(row.project_id), row.notes, edit()];
}

const headers = {
  leads:['গ্রাহক','ব্যবসা','স্ট্যাটাস','জমা হয়েছে','বার্তা / রেফারেন্স','Actions'],
  bookings:['বিষয়','স্ট্যাটাস','তারিখ ও সময়','Actions'],
  projects:['প্রজেক্ট','গ্রাহক','স্ট্যাটাস','সময়সীমা','নোট','Actions'],
  employees:['নাম','দায়িত্ব','ফোন','স্ট্যাটাস','নোট','Actions'],
  earnings:['বিবরণ','পরিমাণ','স্ট্যাটাস','তারিখ','প্রজেক্ট','নোট','Actions'],
  costs:['বিবরণ','পরিমাণ','স্ট্যাটাস','তারিখ','প্রজেক্ট','নোট','Actions'],
};

function renderTable() {
  const view = current === 'overview' ? 'leads' : current;
  const needle = $('#record-search').value.trim().toLowerCase();
  const rows = rowsFor(view).filter((row) => (filter === 'all' || row.status === filter) &&
    [...Object.values(row), view === 'earnings' || view === 'costs' ? projectName(row.project_id) : '']
      .some((value) => String(value ?? '').toLowerCase().includes(needle)));
  const visible = current === 'overview' ? rows.slice(0, 5) : rows;
  $('#record-count').textContent = digits.format(visible.length) + 'টি রেকর্ড';
  const list = $('#list');
  if (!visible.length) {
    list.replaceChildren(el('p', 'কোনো রেকর্ড পাওয়া যায়নি।', 'workspace-empty'));
    return;
  }
  const table = el('table');
  const header = table.createTHead().insertRow();
  headers[view].forEach((label) => {
    const th = el('th', label);
    th.scope = 'col';
    header.append(th);
  });
  const body = table.createTBody();
  for (const row of visible) {
    const line = body.insertRow();
    cells(view, row).forEach((cell) => line.insertCell().append(cell || '—'));
  }
  list.replaceChildren(table);
}

function metrics() {
  const total = (kind) => rowsFor(kind).reduce((sum, row) => sum + (row.status === 'settled' ? row.amount : 0), 0);
  const earnings = total('earnings');
  const costs = total('costs');
  return [
    ['নতুন লিড', digits.format(data.orders.filter((row) => row.status === 'new').length)],
    ['আসন্ন বুকিং', digits.format(data.meetings.filter((row) => row.status === 'scheduled' && row.starts >= new Date().toISOString()).length)],
    ['চলমান প্রজেক্ট', digits.format(data.projects.filter((row) => ['active','review'].includes(row.status)).length)],
    ['প্রাপ্ত আয়', money.format(earnings / 100)],
    ['পরিশোধিত খরচ', money.format(costs / 100)],
    ['নিট হিসাব', money.format((earnings - costs) / 100)],
  ];
}

function render() {
  const offer = current === 'offer';
  const overview = current === 'overview';
  $('#breadcrumb').textContent = 'Growbard / ' + views[current];
  $('#view-title').textContent = views[current];
  const add = $('#new-record');
  add.hidden = !titles[current];
  add.textContent = titles[current] ? '+ নতুন ' + titles[current] : '';
  add.onclick = () => openEditor(current);
  for (const item of document.querySelectorAll('[data-view]')) {
    if (item.dataset.view === current) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
  $('#records').hidden = offer;
  $('#offer-editor').hidden = !offer;
  $('#metrics').hidden = !overview;
  if (offer) {
    for (const [key, value] of Object.entries(data.offer)) $('#offer-editor').elements.namedItem(key).value = value;
    return;
  }
  if (overview) {
    $('#metrics').replaceChildren(...metrics().map(([label, value]) => {
      const card = el('article');
      card.append(el('small', label), el('strong', value));
      return card;
    }));
  }
  const tabs = $('#list-tabs');
  if (overview) tabs.replaceChildren(el('strong', 'সাম্প্রতিক লিড'));
  else {
    const items = [['all','সব'], ...Object.entries(stages[current])];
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
  bookings: [['title','বুকিংয়ের বিষয়','text',120,true],['starts','তারিখ ও সময় (ঢাকা)','datetime-local',0,true]],
  projects: [['title','প্রজেক্টের নাম','text',120,true],['client','গ্রাহক','text',100],['due','সময়সীমা','date']],
  employees: [['name','কর্মীর নাম','text',100,true],['role','দায়িত্ব','text',80],['phone','ফোন','tel',32]],
};
const ledgerFields = [['title','বিবরণ','text',120,true],['amount','পরিমাণ (৳)','number',0,true],['booked_on','তারিখ','date',0,true],['project_id','প্রজেক্ট','project']];

function openEditor(view, row) {
  editing = { view, id:row?.id };
  $('#record-title').textContent = (row ? 'সম্পাদনা · ' : 'নতুন ') + titles[view];
  $('#record-error').textContent = '';
  const fields = [...(fieldsByView[view] || ledgerFields), ['status','স্ট্যাটাস','status']];
  if (view !== 'bookings') fields.push(['notes','নোট','textarea',1000]);
  $('#record-fields').replaceChildren(...fields.map(([name,label,type,max,required]) => {
    const wrapper = el('label',label);
    let input;
    let value = row?.[name] ?? '';
    if (type === 'status' || type === 'project') {
      input = el('select');
      const options = type === 'status' ? Object.entries(stages[view]) :
        [['','প্রজেক্ট বেছে নিন'], ...data.projects.map((project) => [project.id, project.title])];
      for (const [key,caption] of options) input.add(new Option(caption,key));
      value ||= options[0][0];
    } else {
      input = el(type === 'textarea' ? 'textarea' : 'input');
      if (type === 'textarea') input.rows = 3;
      else input.type = type;
      if (max) input.maxLength = max;
      if (type === 'number') {
        input.min = '0.01';
        input.step = '0.01';
        value = row ? String(row.amount / 100) : '';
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
  const { view, id } = editing;
  const body = Object.fromEntries(new FormData(event.currentTarget));
  const route = routes[view];
  if (route === 'ledger') body.kind = view;
  const button = event.currentTarget.querySelector('button:not([type=button])');
  button.disabled = true;
  try {
    await api(route + (id ? '/' + id : ''), id ? 'PATCH' : 'POST', body);
    $('#record-dialog').close();
    await refresh();
    $('#dashboard-status').textContent = 'সেভ হয়েছে।';
  } catch (error) { $('#record-error').textContent = error.message; }
  finally { button.disabled = false; }
};
$('#close-record').onclick = () => $('#record-dialog').close();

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
  $('#dashboard-status').textContent = 'অফার পেজের লেখা প্রকাশ হয়েছে।';
});

$('#record-search').oninput = renderTable;
$('#logout').onclick = async () => {
  try { await api('logout', 'POST'); await refresh(); }
  catch (error) { $('#dashboard-status').textContent = error.message; }
};
for (const nav of document.querySelectorAll('[data-icon]')) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('class','workspace-icon');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('viewBox','0 0 24 24');
  const path = document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',icons[nav.dataset.icon]);
  svg.append(path);
  nav.prepend(svg);
}
for (const item of document.querySelectorAll('[data-view]')) item.onclick = () => { location.hash = item.dataset.view; };
function syncView() {
  const candidate = location.hash.slice(1);
  const aliases = { orders:'leads', contacts:'leads', meetings:'bookings' };
  const view = Object.hasOwn(aliases,candidate) ? aliases[candidate] : candidate;
  current = Object.hasOwn(views,view) ? view : 'overview';
  filter = 'all';
  $('#record-search').value = '';
  if (data) render();
}
window.addEventListener('hashchange', syncView);
syncView();
refresh();
