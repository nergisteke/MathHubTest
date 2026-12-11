/**
 * Tests for the account API (sign up, log in, profile, progress).
 * Uses a throwaway file store, so no server or cloud account is needed.
 * Run with: npm test
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

process.env.MATHHUB_SECRET = 'test-secret-that-is-long-enough-1234567890';
const { handle } = await import('../api/src/lib/handlers.js');
const { fileStore } = await import('../api/src/lib/store.js');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mathhub-api-'));
const store = fileStore(path.join(dir, 'users.json'));
const call = (route, method, body, token, query) => handle({ route, method, body, token, query }, store);

let passed = 0;
async function test(name, fn) {
  await fn();
  passed++;
  console.log(`✓ ${name}`);
}

const kid = { username: 'PurpleKoala', password: 'tacos123', grade: '3' };
let token;

await test('sign up works', async () => {
  const r = await call('signup', 'POST', kid);
  assert.equal(r.status, 201);
  assert.equal(r.body.user.username, 'PurpleKoala');
});

await test('passwords are never stored as typed', async () => {
  const saved = JSON.parse(fs.readFileSync(path.join(dir, 'users.json'), 'utf8'));
  assert.ok(!JSON.stringify(saved).includes('tacos123'));
});

await test('the same username (any capitals) cannot sign up twice', async () => {
  const r = await call('signup', 'POST', { ...kid, username: 'purplekoala' });
  assert.equal(r.status, 409);
});

await test('bad sign-up details are rejected', async () => {
  assert.equal((await call('signup', 'POST', { ...kid, username: 'X1' })).status, 400);
  assert.equal((await call('signup', 'POST', { ...kid, username: 'NewKid10', password: '123' })).body.field, 'password');
  assert.equal((await call('signup', 'POST', { ...kid, username: 'NewKid11', grade: '9' })).body.field, 'grade');
});

await test('username check', async () => {
  assert.equal((await call('username', 'GET', null, null, { name: 'PURPLEKOALA' })).body.available, false);
  assert.equal((await call('username', 'GET', null, null, { name: 'YellowBird' })).body.available, true);
});

await test('wrong password is refused', async () => {
  const r = await call('login', 'POST', { username: 'PurpleKoala', password: 'nope' });
  assert.equal(r.status, 401);
});

await test('log in works with any capitals in the username', async () => {
  const r = await call('login', 'POST', { username: 'purplekoala', password: 'tacos123' });
  assert.equal(r.status, 200);
  assert.ok(r.body.token);
  assert.deepEqual(r.body.user, { username: 'PurpleKoala', firstName: '', grade: '3' });
  token = r.body.token;
});

await test('me needs a valid token', async () => {
  assert.equal((await call('me', 'GET', null, null)).status, 401);
  assert.equal((await call('me', 'GET', null, token + 'x')).status, 401);
  const r = await call('me', 'GET', null, token);
  assert.equal(r.status, 200);
  assert.equal(r.body.user.username, 'PurpleKoala');
});

await test('change grade', async () => {
  const r = await call('me', 'PATCH', { grade: '5' }, token);
  assert.equal(r.body.user.grade, '5');
  assert.equal((await call('me', 'PATCH', { grade: 'x' }, token)).status, 400);
});

await test('progress is saved and comes back', async () => {
  const progress = { topics: { '5/volume': { learned: true } }, puzzles: { solved: { a: true }, days: {} }, projects: {} };
  assert.equal((await call('progress', 'PUT', { progress }, token)).status, 200);
  const r = await call('me', 'GET', null, token);
  assert.deepEqual(r.body.progress, progress);
  assert.equal((await call('progress', 'PUT', { progress: [] }, token)).status, 400);
});

await test('too many wrong passwords locks the account for a few minutes', async () => {
  for (let i = 0; i < 8; i++) await call('login', 'POST', { username: 'PurpleKoala', password: 'wrong' });
  const r = await call('login', 'POST', { username: 'PurpleKoala', password: 'tacos123' });
  assert.equal(r.status, 429);
});

await test('test mode: any username and password logs in', async () => {
  process.env.MATHHUB_ANY_LOGIN = '1';
  const r = await call('login', 'POST', { username: 'hello there!', password: 'x' });
  assert.equal(r.status, 200);
  assert.equal(r.body.user.username, 'hellothere');
  assert.equal((await call('me', 'GET', null, r.body.token)).status, 200);
  assert.equal((await call('login', 'POST', { username: 'hello there!', password: 'different' })).status, 200);
  delete process.env.MATHHUB_ANY_LOGIN;
  assert.equal((await call('login', 'POST', { username: 'hellothere', password: 'x' })).status, 401);
});

await test('unknown routes return 404', async () => {
  assert.equal((await call('nope', 'GET')).status, 404);
});

fs.rmSync(dir, { recursive: true, force: true });
console.log(`\nAPI: ${passed} tests passed. ✨`);
