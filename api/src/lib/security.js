/**
 * Password hashing and sign-in tokens. Uses only Node's built-in crypto.
 */
import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(crypto.scrypt);
const TOKEN_DAYS = 30;

/** Hash a password with a new random salt. Returns { salt, hash } as hex strings. */
export async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = (await scrypt(password, salt, 32)).toString('hex');
  return { salt, hash };
}

export async function checkPassword(password, salt, hash) {
  const test = await scrypt(password, salt, 32);
  const real = Buffer.from(hash, 'hex');
  return real.length === test.length && crypto.timingSafeEqual(real, test);
}

function secret() {
  const s = process.env.MATHHUB_SECRET;
  if (!s || s.length < 32) throw new Error('MATHHUB_SECRET must be set to a long random value (32+ characters).');
  return s;
}

const b64 = (buf) => Buffer.from(buf).toString('base64url');
const sign = (data) => crypto.createHmac('sha256', secret()).update(data).digest('base64url');

/** A signed token that says "this is <userKey>" until it expires. */
export function makeToken(userKey) {
  const payload = b64(JSON.stringify({ u: userKey, exp: Date.now() + TOKEN_DAYS * 86400000 }));
  return `${payload}.${sign(payload)}`;
}

/** Returns the user key from a valid token, or null. */
export function readToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, signature] = token.split('.');
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature || '');
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (!data.u || Date.now() > data.exp) return null;
    return data.u;
  } catch {
    return null;
  }
}
