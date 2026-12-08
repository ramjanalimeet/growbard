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
  projects: ['planned', 'active', 'review', 'paused', 'completed', 'archived'],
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

export async function getWorkspace(db, allowed) {
  const empty = { results:[] };
  const [projects, ledger, deposits, offer, fundSummary] = await Promise.all([
    allowed('projects') ? db.prepare('SELECT * FROM projects ORDER BY id DESC').all() : empty,
    allowed('earnings') || allowed('costs') ? db.prepare(`SELECT * FROM ledger
      WHERE (kind = 'earnings' AND ? = 1) OR (kind = 'costs' AND ? = 1)
      ORDER BY booked_on DESC, id DESC`).bind(Number(allowed('earnings')), Number(allowed('costs'))).all() : empty,
    allowed('fund') ? db.prepare('SELECT id, title, amount, booked_on, notes FROM fund_deposits ORDER BY booked_on DESC, id DESC').all() : empty,
    allowed('offer') ? getOffer(db) : null,
    allowed('fund') ? db.prepare(`SELECT
      coalesce(sum(CASE WHEN kind='earnings' AND status='settled' THEN amount END),0) AS income,
      coalesce(sum(CASE WHEN kind='costs' AND status='settled' THEN amount END),0) AS paid,
      coalesce(sum(CASE WHEN kind='costs' AND status!='void' THEN amount END),0) AS costs,
      (SELECT count(*) FROM projects) AS projects FROM ledger`).first() : null,
  ]);
  const canSeeProjects = allowed('projects');
  const rows = canSeeProjects ? ledger.results : ledger.results.map((row) => ({ ...row, project_id:null }));
  return {
    projects: projects.results, ledger: rows, deposits: deposits.results, fundSummary,
    offer: allowed('offer') ? offer || defaultOffer : null,
  };
}

function positiveAmount(value) {
  return /^\d{1,9}(\.\d{1,2})?$/.test(value) && Number(value) > 0;
}

export async function addFundDeposit(db, body) {
  const key = text(body.request_key, 36);
  const title = text(body.title, 120);
  const amount = text(body.amount, 16);
  const date = text(body.booked_on, 10);
  if (!/^[a-f0-9-]{36}$/.test(key) || !title || !positiveAmount(amount) || !dateOnly(date)) {
    invalid('Enter a deposit description, positive amount, and valid date.');
  }
  await db.prepare(`INSERT INTO fund_deposits (request_key, title, amount, booked_on, notes)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT(request_key) DO NOTHING`)
    .bind(key, title, Math.round(Number(amount) * 100), date, text(body.notes, 1000)).run();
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
  const result = await db.prepare(`INSERT INTO projects (title, client, lead_reference, status, notes, created)
    SELECT coalesce(nullif(business, ''), name), name, reference, 'planned', message, ?
    FROM orders WHERE reference = ? ON CONFLICT(lead_reference) DO NOTHING`).bind(new Date().toISOString(), reference).run();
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
    const billing = Object.hasOwn(body, 'billing_type') ? text(body.billing_type, 12) : null;
    const start = Object.hasOwn(body, 'starts_on') ? text(body.starts_on, 10) : null;
    const amount = (key) => {
      if (!Object.hasOwn(body, key)) return null;
      const input = text(body[key], 16);
      if (input && !/^\d{1,9}(\.\d{1,2})?$/.test(input)) invalid('Enter a valid amount in Bangladeshi taka.');
      return Math.round(Number(input) * 100);
    };
    const monthly = amount('monthly_rate');
    const estimate = amount('estimated_value');
    if (!title || (due && !dateOnly(due)) || (start && !dateOnly(start)) || (start && due && start > due) ||
        (billing !== null && !['monthly','one_time'].includes(billing))) {
      invalid('Enter a project name, billing type, and valid dates in order.');
    }
    if (id) {
      statement = `UPDATE projects SET title=?, client=?, due=?, status=?, notes=?,
        billing_type=coalesce(?,billing_type), starts_on=coalesce(?,starts_on),
        monthly_rate=coalesce(?,monthly_rate), estimated_value=coalesce(?,estimated_value) WHERE id=?`;
      values = [title, client, due, status, notes, billing, start, monthly, estimate];
    } else {
      statement = `INSERT INTO projects (title, client, due, status, notes, billing_type, starts_on, monthly_rate, estimated_value, created)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
      values = [title, client, due, status, notes, billing || 'one_time', start || '', monthly || 0, estimate || 0, new Date().toISOString()];
    }
  } else {
    const kind = body.kind;
    const title = text(body.title, 120);
    const amountInput = text(body.amount, 16);
    const bookedOn = text(body.booked_on, 10);
    const projectId = body.project_id ? Number(body.project_id) : null;
    if (!['earnings', 'costs'].includes(kind) || !title || !dateOnly(bookedOn) ||
        !positiveAmount(amountInput)) {
      invalid('Enter a description, positive amount, and valid date.');
    }
    if (projectId !== null && (!Number.isSafeInteger(projectId) || projectId <= 0 ||
        !await db.prepare('SELECT 1 FROM projects WHERE id = ?').bind(projectId).first())) {
      invalid('Select an existing project.');
    }
    statement = id ? 'UPDATE ledger SET title=?, amount=?, booked_on=?, status=?, project_id=CASE WHEN ? = 1 THEN ? ELSE project_id END, notes=? WHERE id=? AND kind=?'
      : 'INSERT INTO ledger (title, amount, booked_on, status, project_id, notes, kind) VALUES (?, ?, ?, ?, ?, ?, ?)';
    values = [title, Math.round(Number(amountInput) * 100), bookedOn, status];
    if (id) values.push(Number(Object.hasOwn(body,'project_id')), projectId, notes, id, kind);
    else values.push(projectId, notes, kind);
    return (await db.prepare(statement).bind(...values).run()).meta.changes > 0;
  }
  if (id) values.push(id);
  return (await db.prepare(statement).bind(...values).run()).meta.changes > 0;
}
