import { canAccess, listUsers, memberLogin, normalizeUsername, requireAccess, saveUser } from './workspace-users.mjs';
import { listEventTypes, listSlots } from './cal.mjs';
import { deleteMeeting, listMeetings, saveMeeting, setMeetingStatus } from './meetings.mjs';
import { addFundDeposit, convertLead, deleteLead, deleteProject, ensureSchema, getOffer, getWorkspace, saveProjectClient, saveRecord, updateOffer } from './workspace-api.mjs';

const orderStatuses = ['new', 'contacted', 'in_progress', 'completed', 'closed'];
const encoder = new TextEncoder();
const sessionDuration = 28_800_000;

function hex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function randomHex(size) {
  return hex(crypto.getRandomValues(new Uint8Array(size)));
}

async function digest(value) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
}

async function passwordsMatch(supplied, expected) {
  const [left, right] = await Promise.all([digest(supplied), digest(expected)]);
  let difference = 0;
  for (let i = 0; i < left.length; i++) difference |= left[i] ^ right[i];
  return difference === 0;
}

function send(status, payload, cookie) {
  const response = Response.json(payload, { status, headers: { 'Cache-Control': 'no-store' } });
  if (cookie) response.headers.set('Set-Cookie', cookie);
  return response;
}

function problem(message, status = 400) {
  return Object.assign(new Error(message), { status });
}
async function readBody(request, bangla = false) {
  const unreadable = bangla ? 'অনুরোধটি পড়া যায়নি।' : 'Could not read the request.';
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('content-type') || '')) {
    throw problem(bangla ? 'JSON অনুরোধ প্রয়োজন।' : 'A JSON request is required.', 415);
  }
  if (!request.body) throw problem(unreadable);
  const chunks = [];
  const reader = request.body.getReader();
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 12_000) {
        await reader.cancel();
        throw problem(bangla ? 'অনুরোধটি অনেক বড়।' : 'The request is too large.', 413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  try {
    const value = JSON.parse(await new Blob(chunks).text());
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
    return value;
  } catch {
    throw problem(unreadable);
  }
}
function field(body, key, max) {
  return typeof body[key] === 'string' ? body[key].trim().slice(0, max) : '';
}
function sessionToken(request) {
  return /(?:^|;\s*)growbard_session=([a-f0-9]{64})(?:;|$)/.exec(request.headers.get('cookie') || '')?.[1];
}

export async function handleApi(request, { db, password, ownerUsername, address, secure, calKey }) {
  const { pathname } = new URL(request.url);
  const { method } = request;
  const configuredOwner = normalizeUsername(ownerUsername);
  const publicOrder = method === 'POST' && pathname === '/api/orders';
  try {
    if (method === 'GET' && pathname === '/api/offer') return send(200, await getOffer(db));
    if (publicOrder) {
      const body = await readBody(request, true);
      const name = field(body, 'name', 100);
      const phone = field(body, 'phone', 24).replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 2534)).replace(/[\s()-]/g, '');
      if (!name || !/^(?:\+?880|0)1[3-9]\d{8}$/.test(phone)) {
        throw problem('আপনার নাম এবং একটি সঠিক বাংলাদেশি মোবাইল নম্বর লিখুন।');
      }
      const reference = randomHex(6).toUpperCase();
      await db.prepare('INSERT INTO orders (reference, name, phone, business, area, category, message, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(reference, name, phone, field(body, 'business', 120), field(body, 'area', 100),
          field(body, 'category', 80), field(body, 'message', 1000), new Date().toISOString()).run();
      return send(201, { reference });
    }
    if (!password) throw problem('The dashboard password has not been configured.', 503);
    const cookieAttributes = '; Path=/; HttpOnly; SameSite=Strict' + (secure ? '; Secure' : '');
    const now = Date.now();
    if (method === 'POST' && pathname === '/api/login') {
      const body = await readBody(request);
      const supplied = body.password;
      const username = normalizeUsername(body.username);
      if (typeof supplied !== 'string' || supplied.length > 512) {
        throw problem('Incorrect username or password.', 401);
      }
      const key = hex(await digest(address));
      await db.prepare('DELETE FROM login_attempts WHERE expires <= ?').bind(now).run();
      const attempt = await db.prepare(`
        INSERT INTO login_attempts (address, count, expires) VALUES (?, 1, ?)
        ON CONFLICT(address) DO UPDATE SET count = count + 1
        RETURNING count
      `).bind(key, now + 600_000).first();
      if (attempt.count > 8) throw problem('Too many attempts. Please try again later.', 429);
      const owner = configuredOwner ? username === configuredOwner : !username || username === 'owner';
      const member = owner ? null : await memberLogin(db, username, supplied);
      if (owner ? !await passwordsMatch(supplied, password) : !member) throw problem('Incorrect username or password.', 401);
      const token = randomHex(32);
      const tokenKey = hex(await digest(token + password));
      await db.prepare('DELETE FROM dashboard_sessions WHERE expires <= ?').bind(now).run();
      await db.prepare('DELETE FROM login_attempts WHERE address = ?').bind(key).run();
      await db.prepare('INSERT INTO dashboard_sessions (token, expires, user_id, user_version) VALUES (?, ?, ?, ?)')
        .bind(tokenKey, now + sessionDuration, member?.id ?? null, member?.session_version ?? null).run();
      return send(200, { ok: true }, 'growbard_session=' + token + cookieAttributes + '; Max-Age=28800');
    }
    const token = sessionToken(request);
    if (!token) throw problem('Please sign in to the dashboard.', 401);
    const tokenKey = hex(await digest(token + password));
    const session = await db.prepare(`SELECT s.user_id, u.username, u.permissions
      FROM dashboard_sessions s LEFT JOIN workspace_users u ON u.id = s.user_id
      WHERE s.token = ? AND s.expires > ?
      AND (s.user_id IS NULL OR (u.active = 1 AND s.user_version = u.session_version))`)
      .bind(tokenKey, now).first();
    if (!session) throw problem('Please sign in to the dashboard.', 401);
    const actor = {
      owner: session.user_id == null,
      username: session.username || configuredOwner || 'owner',
      permissions: session.permissions ? JSON.parse(session.permissions) : {},
    };
    if (method === 'POST' && pathname === '/api/logout') {
      await db.prepare('DELETE FROM dashboard_sessions WHERE token = ?').bind(tokenKey).run();
      return send(200, { ok: true }, 'growbard_session=' + cookieAttributes + '; Max-Age=0');
    }
    const userRoute = /^\/api\/users(?:\/(\d{1,12}))?$/.exec(pathname);
    if (userRoute) {
      if (!actor.owner) throw problem('Only the workspace owner can manage users.', 403);
      if (method === 'GET' && !userRoute[1]) return send(200, { users:await listUsers(db) });
      if ((method === 'POST' && !userRoute[1]) || (method === 'PATCH' && userRoute[1])) {
        await saveUser(db, userRoute[1] ? Number(userRoute[1]) : null, await readBody(request));
        return send(userRoute[1] ? 200 : 201, { ok:true });
      }
    }
    await ensureSchema(db);
    if (method === 'POST' && pathname === '/api/leads') {
      requireAccess(actor, 'leads', true);
      const body = await readBody(request);
      const name = field(body, 'name', 100);
      const phone = field(body, 'phone', 24).replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 2534)).replace(/[\s()-]/g, '');
      const status = field(body, 'status', 24) || 'new';
      if (!name) throw problem('Enter the lead\'s name.');
      if (!/^(?:(?:\+?880|0)1[3-9]\d{8}|\+\d{8,15})$/.test(phone)) throw problem('Enter a valid mobile number, e.g. 01XXXXXXXXX.');
      if (!orderStatuses.includes(status)) throw problem('Select a valid status.');
      const reference = randomHex(6).toUpperCase();
      await db.prepare('INSERT INTO orders (reference, name, phone, business, area, category, message, status, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(reference, name, phone, field(body, 'business', 120), field(body, 'area', 100), field(body, 'category', 80),
          field(body, 'message', 1000), status, new Date().toISOString()).run();
      return send(201, { reference });
    }
    const leadDelete = /^\/api\/orders\/([A-F0-9]{12})$/.exec(pathname);
    if (method === 'DELETE' && leadDelete) {
      requireAccess(actor, 'leads', true);
      const { confirmation } = await readBody(request);
      if (!await deleteLead(db, leadDelete[1], confirmation)) throw problem('Lead not found.', 404);
      return send(200, { ok: true });
    }
    const projectDelete = /^\/api\/projects\/(\d{1,12})$/.exec(pathname);
    if (method === 'DELETE' && projectDelete) {
      requireAccess(actor, 'projects', true);
      const { confirmation } = await readBody(request);
      if (!await deleteProject(db, Number(projectDelete[1]), confirmation)) throw problem('Project not found.', 404);
      return send(200, { ok: true });
    }
    const projectClient = /^\/api\/projects\/(\d{1,12})\/client$/.exec(pathname);
    if (method === 'PUT' && projectClient) {
      requireAccess(actor, 'projects', true);
      if (!await saveProjectClient(db, Number(projectClient[1]), await readBody(request))) throw problem('Project not found.', 404);
      return send(200, { ok: true });
    }
    if (method === 'GET' && pathname === '/api/dashboard') {
      const allowed = (section) => canAccess(actor, section);
      const [workspace, orders, meetings] = await Promise.all([
        getWorkspace(db, allowed),
        allowed('leads') ? db.prepare('SELECT * FROM orders ORDER BY created DESC').all() : { results:[] },
        allowed('bookings') ? listMeetings(db) : { results:[] },
      ]);
      return send(200, { ...workspace, orders:orders.results, meetings:meetings.results, actor, cal:{ enabled:Boolean(calKey) } });
    }
    if (method === 'POST' && pathname === '/api/fund-deposits') {
      requireAccess(actor, 'fund', true);
      await addFundDeposit(db, await readBody(request));
      return send(201, { ok: true });
    }
    if (method === 'PATCH' && pathname === '/api/offer') {
      requireAccess(actor, 'offer', true);
      await updateOffer(db, await readBody(request));
      return send(200, { ok: true });
    }
    const leadProject = /^\/api\/orders\/([A-F0-9]{12})\/project$/.exec(pathname);
    if (method === 'POST' && leadProject) {
      requireAccess(actor, 'leads', true);
      requireAccess(actor, 'projects', true);
      if (!await convertLead(db, leadProject[1])) throw problem('Lead not found.', 404);
      return send(200, { ok: true });
    }
    const calRoute = /^\/api\/cal\/(event-types|slots)$/.exec(pathname);
    if (method === 'GET' && calRoute) {
      requireAccess(actor, 'bookings', true);
      if (calRoute[1] === 'event-types') return send(200, { eventTypes: await listEventTypes(calKey) });
      const query = new URL(request.url).searchParams;
      const eventTypeId = Number(query.get('eventTypeId'));
      const from = query.get('from') || '';
      if (!Number.isSafeInteger(eventTypeId) || eventTypeId <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(from)) throw problem('Select a meeting type and date.');
      return send(200, { days: await listSlots(calKey, eventTypeId, from) });
    }
    const meetingDelete = /^\/api\/meetings\/(\d{1,12})$/.exec(pathname);
    if (method === 'DELETE' && meetingDelete) {
      requireAccess(actor, 'bookings', true);
      const { confirmation } = await readBody(request);
      if (confirmation !== 'Confirm') throw problem('Type Confirm to delete this record.');
      if (!await deleteMeeting(db, calKey, Number(meetingDelete[1]))) throw problem('Record not found.', 404);
      return send(200, { ok: true });
    }
    const removable = /^\/api\/(ledger)\/(\d{1,12})$/.exec(pathname);
    if (method === 'DELETE' && removable) {
      const { confirmation, kind } = await readBody(request);
      if (confirmation !== 'Confirm') throw problem('Type Confirm to delete this record.');
      const [, table, id] = removable;
      const statements = {
        ledger: 'DELETE FROM ledger WHERE id = ? AND kind = ?',
      };
      if (table === 'ledger' && !['earnings', 'costs'].includes(kind)) throw problem('Select a valid record type.');
      requireAccess(actor, table === 'ledger' ? kind : table === 'meetings' ? 'bookings' : 'projects', true);
      const values = table === 'ledger' ? [Number(id), kind] : [Number(id)];
      const result = await db.prepare(statements[table]).bind(...values).run();
      if (!result.meta.changes) throw problem('Record not found.', 404);
      if (table === 'ledger') await db.prepare('DELETE FROM ledger_categories WHERE ledger_id = ?').bind(Number(id)).run();
      return send(200, { ok: true });
    }
    const record = /^\/api\/(projects|ledger)(?:\/(\d{1,12}))?$/.exec(pathname);
    if (record && ((method === 'POST' && !record[2]) || (method === 'PATCH' && record[2]))) {
      const body = await readBody(request);
      if (record[1] === 'ledger' && !['earnings','costs'].includes(body.kind)) throw problem('Select a valid record type.');
      requireAccess(actor, record[1] === 'ledger' ? body.kind : 'projects', true);
      if (record[1] === 'ledger' && Object.hasOwn(body, 'project_id') && !canAccess(actor, 'projects')) {
        throw problem('You do not have permission to assign a project.', 403);
      }
      if (!await saveRecord(db, record[1], record[2] ? Number(record[2]) : null, body)) {
        throw problem('Record not found.', 404);
      }
      return send(record[2] ? 200 : 201, { ok: true });
    }
    const order = /^\/api\/orders\/([A-F0-9]{12})$/.exec(pathname);
    if (method === 'PATCH' && order) {
      requireAccess(actor, 'leads', true);
      const { status } = await readBody(request);
      if (!orderStatuses.includes(status)) throw problem('Select a valid status.');
      const updated = await db.prepare('UPDATE orders SET status = ? WHERE reference = ?').bind(status, order[1]).run();
      if (!updated.meta.changes) {
        throw problem('Order not found.', 404);
      }
      return send(200, { ok: true });
    }
    const meeting = /^\/api\/meetings(?:\/(\d{1,12}))?$/.exec(pathname);
    if (meeting && ((method === 'POST' && !meeting[1]) || (method === 'PATCH' && meeting[1]))) {
      requireAccess(actor, 'bookings', true);
      const body = await readBody(request);
      const id = meeting[1] ? Number(meeting[1]) : null;
      if (id && !Object.hasOwn(body, 'title')) {
        await setMeetingStatus(db, calKey, id, body.status);
        return send(200, { ok: true });
      }
      const saved = await saveMeeting(db, calKey, id, body, { canSeeLeads: canAccess(actor, 'leads'), canEditLeads: canAccess(actor, 'leads', true) });
      return send(id ? 200 : 201, { ok: true, ...saved });
    }
    throw problem('Page not found.', 404);
  } catch (error) {
    if (!error.status) console.error(error);
    return send(error.status || 500, { error: error.status ? error.message : (publicOrder ? 'সার্ভারে সমস্যা হয়েছে।' : 'Something went wrong. Please try again.') });
  }
}

export function setSecurityHeaders(headers) {
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'same-origin');
  headers.set('Content-Security-Policy', "default-src 'self'; frame-ancestors 'self'; form-action 'self'; base-uri 'none'");
}
