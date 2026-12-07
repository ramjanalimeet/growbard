import { convertLead, getOffer, getWorkspace, saveRecord, updateOffer } from './workspace-api.mjs';

const orderStatuses = ['new', 'contacted', 'in_progress', 'completed', 'closed'];
const meetingStatuses = ['scheduled', 'done', 'cancelled'];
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
async function readBody(request) {
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('content-type') || '')) {
    throw problem('JSON অনুরোধ প্রয়োজন।', 415);
  }
  if (!request.body) throw problem('অনুরোধটি পড়া যায়নি।');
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
        throw problem('অনুরোধটি অনেক বড়।', 413);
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
    throw problem('অনুরোধটি পড়া যায়নি।');
  }
}
function field(body, key, max) {
  return typeof body[key] === 'string' ? body[key].trim().slice(0, max) : '';
}
function sessionToken(request) {
  return /(?:^|;\s*)growbard_session=([a-f0-9]{64})(?:;|$)/.exec(request.headers.get('cookie') || '')?.[1];
}

export async function handleApi(request, { db, password, address, secure }) {
  try {
    const { pathname } = new URL(request.url);
    const { method } = request;
    if (method === 'GET' && pathname === '/api/offer') return send(200, await getOffer(db));
    if (method === 'POST' && pathname === '/api/orders') {
      const body = await readBody(request);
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
    if (!password) throw problem('ড্যাশবোর্ডের পাসওয়ার্ড সেট করা হয়নি।', 503);
    const cookieAttributes = '; Path=/; HttpOnly; SameSite=Strict' + (secure ? '; Secure' : '');
    const now = Date.now();
    if (method === 'POST' && pathname === '/api/login') {
      const supplied = (await readBody(request)).password;
      if (typeof supplied !== 'string' || supplied.length > 512) {
        throw problem('পাসওয়ার্ড সঠিক নয়।', 401);
      }
      const key = hex(await digest(address));
      await db.prepare('DELETE FROM login_attempts WHERE expires <= ?').bind(now).run();
      const attempt = await db.prepare(`
        INSERT INTO login_attempts (address, count, expires) VALUES (?, 1, ?)
        ON CONFLICT(address) DO UPDATE SET count = count + 1
        RETURNING count
      `).bind(key, now + 600_000).first();
      if (attempt.count > 8) throw problem('কিছুক্ষণ পরে আবার চেষ্টা করুন।', 429);
      if (!(await passwordsMatch(supplied, password))) throw problem('পাসওয়ার্ড সঠিক নয়।', 401);
      const token = randomHex(32);
      const tokenKey = hex(await digest(token + password));
      await db.prepare('DELETE FROM dashboard_sessions WHERE expires <= ?').bind(now).run();
      await db.prepare('DELETE FROM login_attempts WHERE address = ?').bind(key).run();
      await db.prepare('INSERT INTO dashboard_sessions (token, expires) VALUES (?, ?)').bind(tokenKey, now + sessionDuration).run();
      return send(200, { ok: true }, 'growbard_session=' + token + cookieAttributes + '; Max-Age=28800');
    }
    const token = sessionToken(request);
    if (!token) throw problem('ড্যাশবোর্ডে লগইন করুন।', 401);
    const tokenKey = hex(await digest(token + password));
    const session = await db.prepare('SELECT 1 FROM dashboard_sessions WHERE token = ? AND expires > ?')
      .bind(tokenKey, now).first();
    if (!session) throw problem('ড্যাশবোর্ডে লগইন করুন।', 401);
    if (method === 'POST' && pathname === '/api/logout') {
      await db.prepare('DELETE FROM dashboard_sessions WHERE token = ?').bind(tokenKey).run();
      return send(200, { ok: true }, 'growbard_session=' + cookieAttributes + '; Max-Age=0');
    }
    if (method === 'GET' && pathname === '/api/dashboard') {
      return send(200, {
        ...await getWorkspace(db),
        orders: (await db.prepare('SELECT * FROM orders ORDER BY created DESC').all()).results,
        meetings: (await db.prepare('SELECT * FROM meetings ORDER BY starts').all()).results,
      });
    }
    if (method === 'PATCH' && pathname === '/api/offer') {
      await updateOffer(db, await readBody(request));
      return send(200, { ok: true });
    }
    const leadProject = /^\/api\/orders\/([A-F0-9]{12})\/project$/.exec(pathname);
    if (method === 'POST' && leadProject) {
      if (!await convertLead(db, leadProject[1])) throw problem('লিড পাওয়া যায়নি।', 404);
      return send(200, { ok: true });
    }
    const record = /^\/api\/(projects|employees|ledger)(?:\/(\d{1,12}))?$/.exec(pathname);
    if (record && ((method === 'POST' && !record[2]) || (method === 'PATCH' && record[2]))) {
      if (!await saveRecord(db, record[1], record[2] ? Number(record[2]) : null, await readBody(request))) {
        throw problem('রেকর্ড পাওয়া যায়নি।', 404);
      }
      return send(record[2] ? 200 : 201, { ok: true });
    }
    const order = /^\/api\/orders\/([A-F0-9]{12})$/.exec(pathname);
    if (method === 'PATCH' && order) {
      const { status } = await readBody(request);
      if (!orderStatuses.includes(status)) throw problem('সঠিক স্ট্যাটাস বেছে নিন।');
      const updated = await db.prepare('UPDATE orders SET status = ? WHERE reference = ?').bind(status, order[1]).run();
      if (!updated.meta.changes) {
        throw problem('অর্ডারটি পাওয়া যায়নি।', 404);
      }
      return send(200, { ok: true });
    }
    const meeting = /^\/api\/meetings(?:\/(\d{1,12}))?$/.exec(pathname);
    if (meeting && ((method === 'POST' && !meeting[1]) || (method === 'PATCH' && meeting[1]))) {
      const body = await readBody(request);
      const status = body.status || 'scheduled';
      if (!meetingStatuses.includes(status)) throw problem('সঠিক স্ট্যাটাস বেছে নিন।');
      if (method === 'PATCH' && !Object.hasOwn(body, 'title') && !Object.hasOwn(body, 'starts')) {
        const updated = await db.prepare('UPDATE meetings SET status = ? WHERE id = ?').bind(status, Number(meeting[1])).run();
        if (!updated.meta.changes) throw problem('বুকিংটি পাওয়া যায়নি।', 404);
        return send(200, { ok: true });
      }
      const title = field(body, 'title', 120);
      const starts = field(body, 'starts', 16);
      const date = new Date(starts + '+06:00');
      if (!title || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(starts) || !Number.isFinite(date.valueOf()) ||
          new Date(date.valueOf() + 21_600_000).toISOString().slice(0, 16) !== starts) {
        throw problem('বুকিংয়ের নাম ও সঠিক সময় দিন।');
      }
      const values = [title, date.toISOString(), status];
      if (meeting[1]) {
        const updated = await db.prepare('UPDATE meetings SET title=?, starts=?, status=? WHERE id=?')
          .bind(...values, Number(meeting[1])).run();
        if (!updated.meta.changes) throw problem('বুকিংটি পাওয়া যায়নি।', 404);
      } else {
        await db.prepare('INSERT INTO meetings (title, starts, status) VALUES (?, ?, ?)').bind(...values).run();
      }
      return send(meeting[1] ? 200 : 201, { ok: true });
    }
    throw problem('পৃষ্ঠাটি পাওয়া যায়নি।', 404);
  } catch (error) {
    if (!error.status) console.error(error);
    return send(error.status || 500, { error: error.status ? error.message : 'সার্ভারে সমস্যা হয়েছে।' });
  }
}

export function setSecurityHeaders(headers) {
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'same-origin');
  headers.set('Content-Security-Policy', "default-src 'self'; frame-ancestors 'self'; form-action 'self'; base-uri 'none'");
}
