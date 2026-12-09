export const views = {
  overview: 'Home', leads: 'Leads', bookings: 'Bookings', offer: 'Landing Page',
  projects: 'Projects', earnings: 'Earnings', fund: 'Company Fund', costs: 'Costs',
};

export const viewCopy = {
  overview: "Here's what's happening across Growbard.",
  leads: 'Requests from your offer page and where each one stands.',
  bookings: 'Client calls and meetings, shown in Dhaka time.',
  offer: 'Edit the hero content of your public offer page.',
  projects: 'Every client project with its billing and payments.',
  earnings: 'Income received and payments still pending.',
  fund: 'Your available company balance and manual deposits.',
  costs: 'Expenses paid and still pending.',
};

export const viewIcons = {
  overview: 'home', leads: 'inbox', bookings: 'calendar', offer: 'page',
  projects: 'folder', earnings: 'earnings', fund: 'balance', costs: 'costs',
};

export const navGroups = [
  { label: null, items: ['overview', 'leads', 'bookings', 'offer'] },
  { label: 'Projects', items: ['projects', 'earnings'] },
  { label: 'Finance', items: ['fund', 'costs'] },
];

export const tones = { inbox: 'blue', calendar: 'violet', folder: 'amber', earnings: 'green', costs: 'rose', balance: 'teal', clock: 'slate', page: 'slate', home: 'green' };

export const emptyCopy = {
  leads: ['No leads yet', 'Requests from your offer form will appear here.'],
  bookings: ['No bookings yet', 'Add a booking to keep track of your next client call.'],
  projects: ['No projects yet', 'Create a project here or start one from a lead.'],
  earnings: ['No payments yet', 'Open a project and use Add payment. Every project payment shows up here automatically.'],
  costs: ['No costs yet', 'Add an expense to track what you spend.'],
};

export const stages = {
  leads: { new: 'New', contacted: 'Contacted', in_progress: 'In progress', completed: 'Completed', closed: 'Closed' },
  bookings: { scheduled: 'Scheduled', done: 'Completed', cancelled: 'Cancelled' },
  projects: { active: 'Active', planned: 'Pending', paused: 'Paused', review: 'In review', completed: 'Completed', archived: 'Archived' },
  earnings: { pending: 'Pending', settled: 'Received', void: 'Cancelled' },
  costs: { pending: 'Pending', settled: 'Paid', void: 'Cancelled' },
};

export const titles = { leads: 'lead', fund: 'fund deposit', bookings: 'booking', projects: 'project', earnings: 'payment', costs: 'cost entry' };
export const lists = { leads: 'orders', bookings: 'meetings', projects: 'projects', earnings: 'ledger', costs: 'ledger' };
export const routes = { fund: 'fund-deposits', bookings: 'meetings', projects: 'projects', earnings: 'ledger', costs: 'ledger' };
export const billingLabels = { one_time: 'One-time', monthly: 'Monthly' };

// Cost categories. Marketing ones are grouped and summed on the Costs page.
export const costCategoryGroups = [
  ['Marketing', { meta_ads: 'Meta Ads', google_ads: 'Google Ads', other_marketing: 'Other marketing' }],
  ['Operations', { software: 'Software & tools', salary: 'Salary', office: 'Office & utilities', general: 'Other' }],
];
export const costCategories = Object.assign({}, ...costCategoryGroups.map(([, items]) => items));
export const marketingCategories = Object.keys(costCategoryGroups[0][1]);
export const categoryColor = { meta_ads: 'blue', google_ads: 'green', other_marketing: 'purple', software: 'gray', salary: 'orange', office: 'brown', general: 'default' };

export const headers = {
  leads: ['Client', 'Business', 'Status', 'Received', 'Project', 'Contact'],
  bookings: ['Subject', 'Status', 'Date and time', 'Actions'],
  projects: ['Project', 'Status', 'Billing', 'Due date', 'Value', 'Received', 'Progress'],
  earnings: ['Date', 'Project / Payment', 'Client', 'Type', 'Status', 'Note', 'Amount', 'Actions'],
  costs: ['Description', 'Category', 'Amount', 'Status', 'Date', 'Project', 'Notes', 'Actions'],
};
export const moneyHeaders = ['Amount', 'Monthly recurring', 'Received', 'Value'];

export const userSections = {
  leads: 'Leads', bookings: 'Bookings', projects: 'Projects', earnings: 'Earnings',
  costs: 'Costs', fund: 'Company Fund', offer: 'Landing Page',
};

export const fieldsByView = {
  bookings: [['title', 'Booking subject', 'text', 120, true], ['starts', 'Date and time (Dhaka)', 'datetime-local', 0, true]],
  projects: [['title', 'Project name', 'text', 120, true], ['client', 'Client', 'text', 100],
    ['billing_type', 'Billing type', 'billing'], ['starts_on', 'Start date', 'date'], ['due', 'End / due date', 'date'],
    ['estimated_value', 'Project value (BDT)', 'number'], ['monthly_rate', 'Monthly rate (BDT)', 'number']],
};
export const ledgerFields = [['title', 'Description', 'text', 120, true], ['amount', 'Amount (BDT)', 'number', 0, true], ['booked_on', 'Date', 'date', 0, true], ['project_id', 'Project', 'project']];

const taka = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const formatMoney = (value) => (value < 0 ? '−' : '') + '৳' + taka.format(Math.abs(value));
export const cents = (value) => formatMoney(value / 100);
const day = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
const month = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const dateLabel = (value) => value ? day.format(new Date(value + 'T00:00:00Z')) : '';
export const monthLabel = (value) => month.format(new Date(value + '-01T00:00:00Z'));
export const digits = new Intl.NumberFormat('en-GB');
export const dhakaTime = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dhaka' });
export const clockTime = new Intl.DateTimeFormat('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dhaka' });
export const datePart = (iso) => iso ? new Date(new Date(iso).valueOf() + 21_600_000).toISOString().slice(0, 16) : '';
export const dhakaNow = () => new Date(Date.now() + 21_600_000);

export function tone(status) {
  if (['active', 'completed', 'settled', 'done'].includes(status)) return 'good';
  if (['pending', 'review', 'scheduled', 'new'].includes(status)) return 'warn';
  if (['contacted', 'in_progress'].includes(status)) return 'info';
  return 'neutral';
}

export function initials(value) {
  return String(value || '?').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

export async function api(route, method = 'GET', values) {
  const response = await fetch('/api/' + route, {
    method,
    headers: values ? { 'Content-Type': 'application/json' } : undefined,
    body: values ? JSON.stringify(values) : undefined,
  });
  const payload = await response.json().catch(() => ({ error: 'Something went wrong. Please try again.' }));
  if (!response.ok) throw Object.assign(new Error(payload.error), { status: response.status });
  return payload;
}

export function canAccess(data, view, edit = false) {
  if (view === 'overview') return true;
  const level = data?.actor.permissions[view];
  return Boolean(data?.actor.owner || level === 'edit' || (!edit && level === 'view'));
}

export function rowsFor(data, view) {
  const rows = data[lists[view]] || [];
  return view === 'earnings' || view === 'costs' ? rows.filter((row) => row.kind === view) : rows;
}

export function ledgerTotal(data, kind, include) {
  return rowsFor(data, kind).reduce((sum, row) => sum + (include(row.status, row) ? row.amount : 0), 0);
}

export const pageEmoji = {
  overview: '🏠', leads: '📥', bookings: '📅', offer: '📄',
  projects: '📁', earnings: '💰', fund: '🏦', costs: '🧾',
};

const statusColors = {
  new: 'blue', contacted: 'purple', in_progress: 'yellow', completed: 'green', closed: 'gray',
  scheduled: 'blue', done: 'green', cancelled: 'red',
  active: 'green', planned: 'orange', paused: 'gray', review: 'purple', archived: 'brown',
  pending: 'yellow', settled: 'green', void: 'red',
};
export const statusColor = (status) => statusColors[status] || 'gray';

const headerKinds = {
  Status: 'select', Type: 'select', Category: 'select', Billing: 'select', 'Due date': 'date', Value: 'number', Progress: 'number', Received: 'date', 'Date and time': 'date', 'Start date': 'date', 'End / due date': 'date', Date: 'date',
  Amount: 'number', 'Monthly recurring': 'number', Client: 'person', Project: 'relation', 'Project / Payment': 'relation',
};
export const headerKind = (label, index) => index === 0 ? 'title' : headerKinds[label] || 'text';

// WhatsApp chat link for a Bangladeshi number (01…, 8801… or +8801…), optionally with a ready message.
export function whatsappLink(phone, text) {
  let number = String(phone || '').replace(/\D/g, '');
  if (number.startsWith('0')) number = '88' + number;
  if (!number) return '';
  return 'https://wa.me/' + number + (text ? '?text=' + encodeURIComponent(text) : '');
}

const bnDay = new Intl.DateTimeFormat('bn-BD', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Dhaka' });
const bnClock = new Intl.DateTimeFormat('bn-BD', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Dhaka' });
const bnNumber = new Intl.NumberFormat('bn-BD');

function bnTime(date) {
  const hour = new Date(date.valueOf() + 21_600_000).getUTCHours();
  const part = hour < 6 ? 'ভোর' : hour < 12 ? 'সকাল' : hour < 15 ? 'দুপুর' : hour < 18 ? 'বিকেল' : hour < 20 ? 'সন্ধ্যা' : 'রাত';
  const time = bnClock.formatToParts(date).filter((item) => item.type !== 'dayPeriod').map((item) => item.value).join('').trim();
  return part + ' ' + time;
}

// The confirmation a client gets on WhatsApp right after a meeting is booked or moved.
export function meetingMessage({ name, starts, duration, url, rescheduled }) {
  const date = new Date(starts);
  const lines = [
    'হ্যালো' + (name ? ' ' + name : '') + ',',
    '',
    rescheduled ? 'Growbard-এর সাথে আপনার মিটিংয়ের সময় পরিবর্তন হয়েছে। নতুন সময়:' : 'Growbard-এর সাথে আপনার মিটিং কনফার্ম হয়েছে ✅',
    '',
    '📅 তারিখ: ' + bnDay.format(date),
    '⏰ সময়: ' + bnTime(date) + ' (বাংলাদেশ সময়)' + (duration ? ' · ' + bnNumber.format(duration) + ' মিনিট' : ''),
  ];
  if (url) lines.push('🔗 মিটিং লিংক: ' + url);
  lines.push('', url ? 'সময়মতো লিংকে ক্লিক করে জয়েন করবেন।' : 'নির্ধারিত সময়ে আমরা আপনার সাথে যোগাযোগ করব।', 'কোনো প্রশ্ন থাকলে এখানেই মেসেজ দিন।', '', '— Growbard');
  return lines.join('\n');
}
