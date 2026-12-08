const http = require('node:http');
const { DatabaseSync } = require('node:sqlite');
const { randomBytes } = require('node:crypto');
const { mkdirSync, readdirSync, readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');

const dataDir = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
mkdirSync(dataDir, { recursive: true, mode: 0o700 });
const passwordFile = path.join(dataDir, 'dashboard-password');
function localPassword() {
  try {
    writeFileSync(passwordFile, randomBytes(18).toString('base64url') + '\n', { mode: 0o600, flag: 'wx' });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  return readFileSync(passwordFile, 'utf8').trim();
}
const password = Buffer.from(process.env.DASHBOARD_PASSWORD || localPassword());
const database = new DatabaseSync(path.join(dataDir, 'growbard.sqlite'));
database.exec('PRAGMA journal_mode = WAL');
const migrationsDir = path.join(__dirname, 'migrations');
database.exec('CREATE TABLE IF NOT EXISTS local_migrations (name TEXT PRIMARY KEY)');
for (const file of readdirSync(migrationsDir).filter((name) => name.endsWith('.sql')).sort()) {
  database.exec('BEGIN IMMEDIATE');
  try {
    if (!database.prepare('SELECT 1 FROM local_migrations WHERE name = ?').get(file)) {
      database.exec(readFileSync(path.join(migrationsDir, file), 'utf8'));
      database.prepare('INSERT INTO local_migrations (name) VALUES (?)').run(file);
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}
const staticFiles = {
  '/offer': ['public/index.html', 'text/html'],
  '/offer/': ['public/index.html', 'text/html'],
  '/assets/growbard-mark.svg': ['public/assets/growbard-mark.svg', 'image/svg+xml'],
  '/assets/growbard-logo.svg': ['public/assets/growbard-logo.svg', 'image/svg+xml'],
  '/assets/google-business-profile.svg': ['public/assets/google-business-profile.svg', 'image/svg+xml'],
  '/assets/google-maps.svg': ['public/assets/google-maps.svg', 'image/svg+xml'],
  '/assets/google-search-console.svg': ['public/assets/google-search-console.svg', 'image/svg+xml'],
  '/assets/hero-hospital.webp': ['public/assets/hero-hospital.webp', 'image/webp'],
  '/assets/hero-interior.webp': ['public/assets/hero-interior.webp', 'image/webp'],
  '/assets/hero-dental.webp': ['public/assets/hero-dental.webp', 'image/webp'],
  '/assets/hero-skincare.webp': ['public/assets/hero-skincare.webp', 'image/webp'],
  '/assets/whatsapp.svg': ['public/assets/whatsapp.svg', 'image/svg+xml'],
  '/dashboard': ['public/dashboard.html', 'text/html'],
  '/dashboard/': ['public/dashboard.html', 'text/html'],
  '/style.css': ['public/style.css', 'text/css'],
  '/dashboard.css': ['public/dashboard.css', 'text/css'],
  '/site.js': ['public/site.js', 'text/javascript'],
  '/dashboard.js': ['public/dashboard.js', 'text/javascript'],
};
for (const subset of ['latin', 'bengali']) {
  const filename = 'noto-sans-bengali-' + subset + '-wght-normal.woff2';
  staticFiles['/fonts/' + filename] = ['node_modules/@fontsource-variable/noto-sans-bengali/files/' + filename, 'font/woff2'];
}

const db = {
  prepare(sql) {
    const statement = database.prepare(sql);
    const bind = (...args) => ({
      run: () => ({ meta: statement.run(...args) }),
      all: () => ({ results: statement.all(...args) }),
      first: () => statement.get(...args),
    });
    return { ...bind(), bind };
  },
};

async function start() {
  const { handleApi, setSecurityHeaders } = await import('./api.mjs');
  http.createServer(async (incoming, outgoing) => {
    const { method } = incoming;
    const url = new URL(incoming.url, 'http://localhost');
    const { pathname } = url;
    const headers = new Headers();
    setSecurityHeaders(headers);
    try {
      if (pathname === '/' && ['GET', 'HEAD'].includes(method)) {
        headers.set('Location', '/offer' + url.search);
        outgoing.writeHead(308, Object.fromEntries(headers));
        outgoing.end();
      } else if (pathname.startsWith('/api/')) {
        const body = method === 'GET' || method === 'HEAD' ? undefined : incoming;
        const request = new Request(url, { method, headers: incoming.headers, body, duplex: 'half' });
        const response = await handleApi(request, {
          db, password: password.toString(), address: incoming.socket.remoteAddress || 'local',
          secure: Boolean(incoming.socket.encrypted) || process.env.SECURE_COOKIES === '1',
        });
        response.headers.forEach((value, key) => headers.set(key, value));
        outgoing.writeHead(response.status, Object.fromEntries(headers));
        outgoing.end(await response.text());
      } else if (Object.hasOwn(staticFiles, pathname) && ['GET', 'HEAD'].includes(method)) {
        const [file, type] = staticFiles[pathname];
        const content = readFileSync(path.join(__dirname, file));
        headers.set('Content-Type', type.startsWith('text/') ? type + '; charset=utf-8' : type);
        outgoing.writeHead(200, Object.fromEntries(headers));
        outgoing.end(method === 'HEAD' ? undefined : content);
      } else {
        outgoing.writeHead(404, Object.fromEntries(headers));
        outgoing.end('Page not found');
      }
    } catch (error) {
      console.error(error);
      if (!outgoing.headersSent) outgoing.writeHead(500, Object.fromEntries(headers));
      outgoing.end();
    }
  }).listen(Number(process.env.PORT || 3000), process.env.HOST || '0.0.0.0', () => {
    console.log('Growbard listening on port ' + (process.env.PORT || 3000));
  });
}
start();
