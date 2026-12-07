export const defaultOffer = {
  headline: 'গ্রাহক গুগলে খুঁজলেই যেন পায় আপনার ব্যবসা',
  description: 'প্রফেশনাল ওয়েবসাইট, গুগল বিজনেস প্রোফাইল আর লোকাল SEO — এক প্যাকেজে। কাজ করবে আমাদের টিম, আর ব্যবসা সামলাবেন আপনি।',
  button: 'অর্ডার করুন',
};

export async function getOffer(db) {
  return await db.prepare('SELECT headline, description, button FROM offer_content WHERE id = 1').first() || null;
}

const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const statuses = {
  projects: ['planned', 'active', 'review', 'completed', 'archived'],
  employees: ['active', 'inactive'],
  ledger: ['pending', 'settled', 'void'],
};

function dateOnly(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function invalid(message) {
  throw Object.assign(new Error(message), { status: 400 });
}

export async function getWorkspace(db) {
  const [projects, employees, ledger, offer] = await Promise.all([
    db.prepare('SELECT * FROM projects ORDER BY id DESC').all(),
    db.prepare('SELECT * FROM employees ORDER BY name, id').all(),
    db.prepare('SELECT * FROM ledger ORDER BY booked_on DESC, id DESC').all(),
    getOffer(db),
  ]);
  return { projects: projects.results, employees: employees.results, ledger: ledger.results, offer: offer || defaultOffer };
}

export async function updateOffer(db, body) {
  const headline = text(body.headline, 110);
  const description = text(body.description, 340);
  const button = text(body.button, 36);
  if (!headline || !description || !button) invalid('Enter a headline, description, and button label.');
  await db.prepare(`INSERT INTO offer_content (id, headline, description, button) VALUES (1, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET headline = excluded.headline, description = excluded.description, button = excluded.button`)
    .bind(headline, description, button).run();
}

export async function convertLead(db, reference) {
  const result = await db.prepare(`INSERT INTO projects (title, client, lead_reference, status, notes)
    SELECT coalesce(nullif(business, ''), name), name, reference, 'planned', message
    FROM orders WHERE reference = ? ON CONFLICT(lead_reference) DO NOTHING`).bind(reference).run();
  if (!result.meta.changes) {
    return Boolean(await db.prepare('SELECT id FROM projects WHERE lead_reference = ?').bind(reference).first());
  }
  return true;
}

export async function saveRecord(db, table, id, body) {
  const status = text(body.status, 24);
  const notes = text(body.notes, 1000);
  if (!statuses[table].includes(status)) invalid('Select a valid status.');

  let statement;
  let values;
  if (table === 'projects') {
    const title = text(body.title, 120);
    const client = text(body.client, 100);
    const due = text(body.due, 10);
    if (!title || (due && !dateOnly(due))) invalid('Enter a project name and a valid due date.');
    statement = id ? 'UPDATE projects SET title=?, client=?, due=?, status=?, notes=? WHERE id=?'
      : 'INSERT INTO projects (title, client, due, status, notes) VALUES (?, ?, ?, ?, ?)';
    values = [title, client, due, status, notes];
  } else if (table === 'employees') {
    const name = text(body.name, 100);
    if (!name) invalid('Enter an employee name.');
    statement = id ? 'UPDATE employees SET name=?, role=?, phone=?, status=?, notes=? WHERE id=?'
      : 'INSERT INTO employees (name, role, phone, status, notes) VALUES (?, ?, ?, ?, ?)';
    values = [name, text(body.role, 80), text(body.phone, 32), status, notes];
  } else {
    const kind = body.kind;
    const title = text(body.title, 120);
    const amountInput = text(body.amount, 16);
    const bookedOn = text(body.booked_on, 10);
    const projectId = body.project_id ? Number(body.project_id) : null;
    if (!['earnings', 'costs'].includes(kind) || !title || !dateOnly(bookedOn) ||
        !/^\d{1,9}(\.\d{1,2})?$/.test(amountInput) || Number(amountInput) <= 0) {
      invalid('Enter a description, positive amount, and valid date.');
    }
    if (projectId !== null && (!Number.isSafeInteger(projectId) || projectId <= 0 ||
        !await db.prepare('SELECT 1 FROM projects WHERE id = ?').bind(projectId).first())) {
      invalid('Select an existing project.');
    }
    statement = id ? 'UPDATE ledger SET title=?, amount=?, booked_on=?, status=?, project_id=?, notes=? WHERE id=? AND kind=?'
      : 'INSERT INTO ledger (title, amount, booked_on, status, project_id, notes, kind) VALUES (?, ?, ?, ?, ?, ?, ?)';
    values = [title, Math.round(Number(amountInput) * 100), bookedOn, status, projectId, notes];
    if (id) values.push(id, kind);
    else values.push(kind);
    return (await db.prepare(statement).bind(...values).run()).meta.changes > 0;
  }
  if (id) values.push(id);
  return (await db.prepare(statement).bind(...values).run()).meta.changes > 0;
}
