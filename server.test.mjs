// Run with: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

const port = 18000 + Math.floor(Math.random() * 1000);
const base = `http://127.0.0.1:${port}`;
let server;

before(async () => {
  server = spawn(process.execPath, ['server.mjs'], { env: { PORT: String(port), PATH: process.env.PATH }, stdio: ['ignore', 'pipe', 'inherit'] });
  await once(server.stdout, 'data');
});
after(() => server.kill());

test('serves the two files the app needs', async () => {
  for (const path of ['/', '/index.html', '/supabase-ui.js']) assert.equal((await fetch(base + path)).status, 200, path);
});

test('never serves source, settings or secrets files', async () => {
  for (const path of ['/.env', '/.env.example', '/.git/config', '/.gitignore', '/server.mjs', '/README.md', '/nope', '/toString', '/%E0%A4%A']) {
    const response = await fetch(base + path);
    assert.equal(response.status, 404, path);
    assert.deepEqual(await response.json(), { error: 'Not found' }, path);
  }
});

test('reports demo-only mode without credentials', async () => {
  assert.deepEqual(await (await fetch(`${base}/api/status`)).json(), { configured: false });
});

test('workspace needs a signed-in user', async () => {
  assert.equal((await fetch(`${base}/api/workspace`)).status, 401);
});

test('rejects a short password', async () => {
  const response = await fetch(`${base}/api/auth/login`, { method: 'POST', body: JSON.stringify({ email: 'a@example.test', password: 'short' }) });
  assert.equal(response.status, 400);
});
