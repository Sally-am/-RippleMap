import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';

const root = process.cwd();
const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
const key = process.env.SUPABASE_PUBLISHABLE_KEY;
// The only files the browser needs. Everything else (.env, .git, source) is never served.
const publicFiles = { '/': 'index.html', '/index.html': 'index.html', '/supabase-ui.js': 'supabase-ui.js' };
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

async function supabase(path, { method = 'GET', token, body, prefer } = {}) {
  if (!url || !key) throw Object.assign(new Error('Supabase is not configured. Add SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to .env.'), { status: 503 });
  const headers = { apikey: key, Authorization: `Bearer ${token || key}`, Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (prefer) headers.Prefer = prefer;
  const response = await fetch(`${url}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  let data; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!response.ok) throw Object.assign(new Error(data?.msg || data?.message || data?.error_description || data?.hint || data?.details || `Supabase returned HTTP ${response.status}`), { status: response.status });
  return data;
}

async function bodyJson(req) {
  let raw = ''; for await (const chunk of req) { raw += chunk; if (raw.length > 1_000_000) throw Object.assign(new Error('Request body too large'), { status: 413 }); }
  try { return raw ? JSON.parse(raw) : {}; } catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }); }
}
function tokenFrom(req) { const value = req.headers.authorization || ''; return value.startsWith('Bearer ') ? value.slice(7) : ''; }
function json(res, status, data) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); }

const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path.startsWith('/api/')) {
      if (req.method === 'GET' && path === '/api/status') return json(res, 200, { configured: Boolean(url && key) });
      if (req.method === 'POST' && (path === '/api/auth/signup' || path === '/api/auth/login')) {
        const { email, password } = await bodyJson(req);
        if (typeof email !== 'string' || typeof password !== 'string' || password.length < 8) throw Object.assign(new Error('Enter an email and a password of at least 8 characters.'), { status: 400 });
        const authPath = path.endsWith('signup') ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password';
        const session = await supabase(authPath, { method: 'POST', body: { email, password } });
        if (!session?.access_token) return json(res, 200, { confirmationRequired: true, message: 'Check your email to confirm your account, then sign in.' });
        return json(res, 200, { access_token: session.access_token, email: session.user?.email || email });
      }
      if (path === '/api/workspace' && (req.method === 'GET' || req.method === 'PUT')) {
        const token = tokenFrom(req); if (!token) throw Object.assign(new Error('Sign in to access your saved workspace.'), { status: 401 });
        if (req.method === 'GET') {
          const rows = await supabase('/rest/v1/ripplemap_workspaces?select=payload&limit=1', { token });
          return json(res, 200, { payload: rows?.[0]?.payload ?? null });
        }
        const { payload } = await bodyJson(req);
        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw Object.assign(new Error('Workspace payload must be an object.'), { status: 400 });
        await supabase('/rest/v1/ripplemap_workspaces?on_conflict=user_id', { method: 'POST', token, body: { payload, updated_at: new Date().toISOString() }, prefer: 'resolution=merge-duplicates,return=minimal' });
        return json(res, 200, { saved: true });
      }
      return json(res, 404, { error: 'Not found' });
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Method not allowed' });
    if (!Object.hasOwn(publicFiles, path)) return json(res, 404, { error: 'Not found' });
    const file = resolve(root, publicFiles[path]);
    const content = await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : content);
  } catch (error) {
    const status = error.status || 500;
    if (!error.status) console.error(error); // details stay in the server log, not in the response
    json(res, status, { error: error.status ? error.message : 'Server error' });
  }
});

const port = Number(process.env.PORT || 8000);
server.listen(port, '0.0.0.0', () => console.log(`RippleMap listening at http://0.0.0.0:${port} (Supabase ${url && key ? 'configured' : 'demo-only'})`));
