import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { db } from './db.js';
import { HttpError } from './http.js';

const COOKIE = 'admin_session';
const SESSION_SECONDS = 7 * 24 * 60 * 60;
const MIN_PASSWORD_LENGTH = 10;
const MAX_FAILURES = 10;

const sha256 = (value: string) => createHash('sha256').update(value).digest();

function adminPassword(): string {
  const password = process.env.ADMIN_PASSWORD ?? '';
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new HttpError(503, `Set ADMIN_PASSWORD (at least ${MIN_PASSWORD_LENGTH} characters) to use the admin panel.`);
  }
  return password;
}

/** The key depends on the password, so changing the password signs everyone out. */
const sign = (expires: string) =>
  createHmac('sha256', sha256(`${adminPassword()}\n${process.env.DATABASE_URL}`)).update(expires).digest('base64url');

const cookie = (request: Request, value: string, maxAge: number) => {
  const secure = new URL(request.url).protocol === 'https:' || process.env.VERCEL ? '; Secure' : '';
  return `${COOKIE}=${value}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
};

export const clearedCookie = (request: Request) => cookie(request, '', 0);

export async function signIn(request: Request, password: unknown): Promise<string> {
  const expected = adminPassword();
  const ip = request.headers.get('x-real-ip') ?? 'unknown';
  const sql = db();

  const [{ failures }] = await sql`
    SELECT count(*)::int AS failures FROM login_attempts
    WHERE ip = ${ip} AND attempted_at > now() - interval '15 minutes'`;
  if (failures >= MAX_FAILURES) {
    throw new HttpError(429, 'Too many wrong passwords. Try again in 15 minutes.');
  }

  if (typeof password !== 'string' || !timingSafeEqual(sha256(password), sha256(expected))) {
    await sql.transaction([
      sql`DELETE FROM login_attempts WHERE attempted_at < now() - interval '1 day'`,
      sql`INSERT INTO login_attempts (ip) VALUES (${ip})`,
    ]);
    throw new HttpError(401, 'Wrong password.');
  }

  await sql`DELETE FROM login_attempts WHERE ip = ${ip}`;
  const expires = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  return cookie(request, `${expires}.${sign(expires)}`, SESSION_SECONDS);
}

export function requireAdmin(request: Request) {
  const token = request.headers.get('cookie')?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`))?.[1] ?? '';
  const [expires = '', signature = ''] = token.split('.');
  const given = Buffer.from(signature);
  const expected = Buffer.from(sign(expires));
  const valid = given.length === expected.length && timingSafeEqual(given, expected);
  if (!valid || Number(expires) < Date.now() / 1000) {
    throw new HttpError(401, 'Please sign in.');
  }
}
