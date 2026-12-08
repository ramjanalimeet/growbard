const sections = ['leads', 'bookings', 'projects', 'earnings', 'costs', 'fund', 'offer'];
const encoder = new TextEncoder();
const blankSalt = '00000000000000000000000000000000';

export function normalizeUsername(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function fail(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}

const toHex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

async function derive(password, salt) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bytes = Uint8Array.from(salt.match(/../g), (pair) => Number.parseInt(pair, 16));
  // Workers Web Crypto limits PBKDF2 to 100,000 iterations.
  return toHex(new Uint8Array(await crypto.subtle.deriveBits({
    name: 'PBKDF2', hash: 'SHA-256', salt: bytes, iterations: 100000,
  }, key, 256)));
}

export async function memberLogin(db, username, password) {
  const member = await db.prepare(`SELECT id, password_salt, password_hash, active, session_version
    FROM workspace_users WHERE username = ?`).bind(username).first();
  const actual = await derive(password || ' ', member?.password_salt || blankSalt);
  const expected = member?.password_hash || '0'.repeat(64);
  let mismatch = 0;
  for (let i = 0; i < 64; i++) mismatch |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return member?.active && mismatch === 0 ? member : null;
}

export function canAccess(actor, section, edit = false) {
  if (actor.owner) return true;
  const level = actor.permissions[section];
  return level === 'edit' || (!edit && level === 'view');
}

export function requireAccess(actor, section, edit = false) {
  if (!canAccess(actor, section, edit)) fail('You do not have permission to perform this action.', 403);
}

export async function listUsers(db) {
  const accounts = (await db.prepare('SELECT id, username, permissions, active FROM workspace_users ORDER BY username').all()).results;
  return accounts.map((row) => ({ ...row, active:Boolean(row.active), permissions:JSON.parse(row.permissions) }));
}

export async function saveUser(db, id, body) {
  const username = normalizeUsername(body.username);
  if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(username) || username === 'owner') {
    fail('Use a username with 3–32 letters, digits, dots, underscores, or hyphens. Owner is reserved.');
  }
  const password = body.password;
  if ((!id || password) && (typeof password !== 'string' || password.length < 12 || password.length > 128)) {
    fail('Use a password with 12–128 characters.');
  }
  if (typeof body.active !== 'boolean' || !body.permissions || typeof body.permissions !== 'object') {
    fail('Choose a status and access level for each section.');
  }
  const permissions = {};
  for (const section of sections) {
    const level = body.permissions[section];
    if (!['none', 'view', 'edit'].includes(level)) fail('Choose a valid access level for every section.');
    if (level !== 'none') permissions[section] = level;
  }
  const serialized = JSON.stringify(permissions);
  const active = Number(body.active);
  const salt = password ? toHex(crypto.getRandomValues(new Uint8Array(16))) : null;
  const hash = password ? await derive(password, salt) : null;
  try {
    if (!id) {
      await db.prepare(`INSERT INTO workspace_users (username, password_salt, password_hash, permissions, active)
        VALUES (?, ?, ?, ?, ?)`).bind(username, salt, hash, serialized, active).run();
      return;
    }
    const updated = await db.prepare(`UPDATE workspace_users SET username = ?, permissions = ?,
      session_version = session_version + CASE WHEN active != ? OR ? IS NOT NULL OR username != ? THEN 1 ELSE 0 END,
      active = ?, password_salt = coalesce(?, password_salt), password_hash = coalesce(?, password_hash) WHERE id = ?`)
      .bind(username, serialized, active, hash, username, active, salt, hash, id).run();
    if (!updated.meta.changes) fail('User not found.', 404);
  } catch (error) {
    if (String(error.message).includes('UNIQUE constraint failed: workspace_users.username')) fail('That username is already in use.', 409);
    throw error;
  }
}
