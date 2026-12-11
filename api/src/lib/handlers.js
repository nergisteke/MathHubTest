/**
 * The Math Hub account API. Plain functions, so the same code runs in
 * Azure Functions (src/functions/api.js) and in the local dev server (tools/dev-server.mjs).
 *
 *   POST  /api/signup     { username, password, grade }             → 201
 *   POST  /api/login      { username, password }                    → { token, user }
 *   GET   /api/username?name=PurpleKoala                            → { available }
 *   GET   /api/me         (token)                                   → { user, progress }
 *   PATCH /api/me         (token) { grade }                         → { user }
 *   PUT   /api/progress   (token) { progress }                      → { ok }
 *
 * The token is sent in the X-MathHub-Token header.
 */
import { hashPassword, checkPassword, makeToken, readToken } from './security.js';

export const GRADE_IDS = ['k', '1', '2', '3', '4', '5'];
export const USERNAME_RULE = /^[A-Za-z0-9]{3,24}$/;
export const MIN_PASSWORD = 6;
const MAX_FAILS = 8;
const LOCK_MINUTES = 5;
const MAX_PROGRESS_BYTES = 30000; // Table Storage text properties hold up to 32K characters

/**
 * TEMPORARY test mode: any username and password logs in.
 * Only the local dev server turns this on (tools/dev-server.mjs). It is off on Azure.
 */
const anyLogin = () => process.env.MATHHUB_ANY_LOGIN === '1';

const reply = (status, body) => ({ status, body });
const problem = (status, field, message) => reply(status, { error: message, field });
const keyFor = (username) => String(username).trim().toLowerCase();

/** What the browser is allowed to see about a user. */
const publicUser = (u) => ({ username: u.username, firstName: u.firstName || '', grade: u.grade });

/**
 * @param {object} req { route, method, body, token, query }
 * @param {object} store from store.js
 */
export async function handle(req, store) {
  const { route, method } = req;
  try {
    if (route === 'signup' && method === 'POST') return await signup(req.body || {}, store);
    if (route === 'login' && method === 'POST') return await login(req.body || {}, store);
    if (route === 'username' && method === 'GET') return await usernameAvailable(req.query || {}, store);
    if (route === 'me' && (method === 'GET' || method === 'PATCH')) return await me(req, store);
    if (route === 'progress' && method === 'PUT') return await saveProgress(req, store);
    return reply(404, { error: 'Not found' });
  } catch (e) {
    console.error(e);
    return reply(500, { error: 'Something went wrong on the server. Please try again.' });
  }
}

async function signup(body, store) {
  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  const grade = String(body.grade || '').toLowerCase();
  if (!USERNAME_RULE.test(username)) return problem(400, 'username', 'That username is not allowed. Spin for a new one!');
  if (password.length < MIN_PASSWORD) return problem(400, 'password', `Your password needs at least ${MIN_PASSWORD} characters.`);
  if (password.length > 100) return problem(400, 'password', 'That password is too long.');
  if (!GRADE_IDS.includes(grade)) return problem(400, 'grade', 'Choose your grade.');

  const { salt, hash } = await hashPassword(password);
  const created = await store.createUser(keyFor(username), {
    username,
    grade,
    salt,
    hash,
    created: Date.now(),
    fails: 0,
    lockedUntil: 0,
    progress: '{}',
  });
  if (!created) return problem(409, 'username', 'Someone just took that username. Spin for a new one!');
  return reply(201, { user: { username, grade } });
}

async function login(body, store) {
  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  const wrong = problem(401, 'form', 'That username and password do not match. Try again!');
  if (!username || !password) return wrong;
  if (anyLogin()) return testLogin(username, store);
  const key = keyFor(username);
  const user = await store.getUser(key);
  if (!user) return wrong;
  if (user.lockedUntil && Date.now() < user.lockedUntil) {
    return problem(429, 'form', `Too many tries. Wait ${LOCK_MINUTES} minutes and try again, or ask a grown-up for help.`);
  }
  if (!(await checkPassword(password, user.salt, user.hash))) {
    const fails = (user.fails || 0) + 1;
    await store.updateUser(key, fails >= MAX_FAILS ? { fails: 0, lockedUntil: Date.now() + LOCK_MINUTES * 60000 } : { fails });
    return wrong;
  }
  if (user.fails || user.lockedUntil) await store.updateUser(key, { fails: 0, lockedUntil: 0 });
  return reply(200, { token: makeToken(key), user: publicUser(user) });
}

/** Test mode: log in as whatever was typed, making the account if it is new. Password is not checked. */
async function testLogin(typed, store) {
  let username = typed.replace(/[^A-Za-z0-9]/g, '').slice(0, 24);
  if (username.length < 3) username = 'TestStudent';
  const key = keyFor(username);
  let user = await store.getUser(key);
  if (!user) {
    const { salt, hash } = await hashPassword(crypto.randomUUID());
    user = { username, grade: '3', salt, hash, created: Date.now(), fails: 0, lockedUntil: 0, progress: '{}' };
    await store.createUser(key, user);
    user = (await store.getUser(key)) || user;
  }
  return reply(200, { token: makeToken(key), user: publicUser(user) });
}

async function usernameAvailable(query, store) {
  const name = String(query.name || '');
  if (!USERNAME_RULE.test(name)) return reply(200, { available: false });
  return reply(200, { available: !(await store.getUser(keyFor(name))) });
}

/** Look up the signed-in user from the token, or null. */
async function signedIn(req, store) {
  const key = readToken(req.token);
  if (!key) return null;
  const user = await store.getUser(key);
  return user ? { key, user } : null;
}

const signInAgain = () => problem(401, 'form', 'Please log in again.');

async function me(req, store) {
  const who = await signedIn(req, store);
  if (!who) return signInAgain();
  if (req.method === 'PATCH') {
    const grade = String((req.body || {}).grade || '').toLowerCase();
    if (!GRADE_IDS.includes(grade)) return problem(400, 'grade', 'Choose a grade.');
    await store.updateUser(who.key, { grade });
    return reply(200, { user: publicUser({ ...who.user, grade }) });
  }
  let progress = {};
  try {
    progress = JSON.parse(who.user.progress || '{}');
  } catch {
    progress = {};
  }
  return reply(200, { user: publicUser(who.user), progress });
}

async function saveProgress(req, store) {
  const who = await signedIn(req, store);
  if (!who) return signInAgain();
  const progress = (req.body || {}).progress;
  if (!progress || typeof progress !== 'object' || Array.isArray(progress)) return problem(400, 'form', 'Progress must be an object.');
  const text = JSON.stringify(progress);
  if (text.length > MAX_PROGRESS_BYTES) return problem(413, 'form', 'Progress is too large to save.');
  await store.updateUser(who.key, { progress: text, progressUpdated: Date.now() });
  return reply(200, { ok: true });
}
