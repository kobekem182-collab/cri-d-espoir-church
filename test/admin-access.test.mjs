import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

test('named staff roles protect publications, comments, contacts and the login history', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'church-access-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const secrets = { central: randomUUID(), youth: randomUUID() };
  const env = { ...process.env, CHURCH_DATA: dir, HOST: '127.0.0.1', PORT: '0', CHURCH_SECURE_COOKIE: '0' };
  for (const role of Object.keys(secrets)) {
    const account = spawnSync(process.execPath, ['server/manage-account.mjs', role, role], {
      env: { ...env, CHURCH_ACCOUNT_PASSWORD: secrets[role] }, encoding: 'utf8'
    });
    assert.equal(account.status, 0, account.stderr);
  }

  const server = spawn(process.execPath, ['server/index.mjs'], { env, stdio: ['ignore', 'pipe', 'inherit'] });
  const closed = once(server, 'close');
  t.after(async () => { server.kill(); await closed; });
  const data = await Promise.race([
    once(server.stdout, 'data').then(([output]) => output.toString()),
    closed.then(([code]) => { throw new Error('Server exited: ' + code); })
  ]);
  const base = 'http://127.0.0.1:' + data.match(/port (\d+)/)[1];
  const cookies = {};
  async function call(url, status, { method = 'GET', role, payload } = {}) {
    const response = await fetch(base + url, {
      method,
      headers: { ...(role ? { Cookie: cookies[role] } : {}), ...(payload ? { 'Content-Type': 'application/json' } : {}) },
      body: payload ? JSON.stringify(payload) : undefined
    });
    const body = await response.json();
    assert.equal(response.status, status, JSON.stringify(body));
    return { response, body };
  }
  await call('/api/admin/me', 401);
  await call('/api/login', 401, { method: 'POST', payload: { name: 'central', password: secrets.youth } });
  for (const role of Object.keys(secrets)) {
    const { response } = await call('/api/login', 200, { method: 'POST', payload: { name: role, password: secrets[role] } });
    assert.match(response.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
    cookies[role] = response.headers.get('set-cookie').split(';')[0];
  }
  const translations = Object.fromEntries(['fr', 'en', 'zh', 'hi'].map(language => [language, { title: language, body: language }]));
  const site = { status: 'published', translations, category: 'home' };
  await call('/api/admin/publications/church', 200, { role: 'central', method: 'PUT', payload: site });
  const youth = { ...site, category: 'youth' };
  await call('/api/admin/publications/church', 403, { role: 'youth', method: 'PUT', payload: youth });
  await call('/api/admin/publications/youth', 200, { role: 'youth', method: 'PUT', payload: youth });
  await call('/api/admin/publications/church', 403, { role: 'youth', method: 'DELETE' });
  await call('/api/admin/contact', 403, { role: 'youth', method: 'PUT', payload: { email: 'office@example.test' } });
  await call('/api/admin/registrations', 403, { role: 'youth' });

  for (const id of ['church', 'youth']) {
    await call('/api/publications/' + id + '/comments', 201, { method: 'POST', payload: { author: 'Visiteur', body: 'Merci !' } });
  }
  assert.deepEqual((await call('/api/publications/church/comments', 200)).body.items, []);
  const all = (await call('/api/admin/comments', 200, { role: 'central' })).body.items;
  const youthQueue = (await call('/api/admin/comments', 200, { role: 'youth' })).body.items;
  assert.deepEqual(youthQueue.map(row => row.publication), ['youth']);
  const centralComment = all.find(row => row.publication === 'church');
  await call('/api/admin/comments/' + centralComment.id, 403, { role: 'youth', method: 'PUT' });
  await call('/api/admin/comments/' + centralComment.id, 200, { role: 'central', method: 'PUT' });
  assert.equal((await call('/api/publications/church/comments', 200)).body.items.length, 1);
  await call('/api/admin/publications/church', 200, { role: 'central', method: 'DELETE' });
  assert.deepEqual((await call('/api/admin/comments?status=approved', 200, { role: 'central' })).body.items, []);
  assert.deepEqual((await call('/api/admin/logins', 200, { role: 'central' })).body.map(row => row.name), ['youth', 'central']);
  assert.deepEqual((await call('/api/admin/logins', 200, { role: 'youth' })).body.map(row => row.name), ['youth']);
});
