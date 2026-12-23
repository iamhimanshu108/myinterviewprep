import { createHash, randomBytes } from 'node:crypto';
import { createRemoteJWKSet, errors, jwtVerify } from 'jose';
import { db } from './db.js';
import { HttpError } from './http.js';

const COOKIE = 'user_session';
const SESSION_SECONDS = 180 * 24 * 60 * 60;
const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

export interface User {
  email: string;
  name: string;
}

/** Not a secret: the browser needs it to show Google's button. */
export const googleClientId = () => process.env.GOOGLE_CLIENT_ID?.trim() || null;

const hash = (token: string) => createHash('sha256').update(token).digest('hex');

const readToken = (request: Request) =>
  request.headers.get('cookie')?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`))?.[1];

const cookie = (request: Request, value: string, maxAge: number) => {
  const secure = new URL(request.url).protocol === 'https:' || process.env.VERCEL ? '; Secure' : '';
  return `${COOKIE}=${value}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
};

async function verifyGoogleToken(credential: unknown) {
  const audience = googleClientId();
  if (!audience) throw new HttpError(503, 'Google sign-in is not set up yet.');
  if (typeof credential !== 'string') throw new HttpError(400, 'The request was not valid.');
  try {
    const { payload } = await jwtVerify(credential, googleKeys, {
      audience,
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      algorithms: ['RS256'],
      requiredClaims: ['exp', 'sub'],
    });
    const email = String(payload.email ?? '');
    return { googleId: payload.sub!, email, name: String(payload.name ?? '') || email };
  } catch (error) {
    // Anything else, such as Google's keys being unreachable, is not the visitor's fault.
    if (error instanceof errors.JOSEError && !(error instanceof errors.JWKSTimeout)) {
      throw new HttpError(401, 'Google could not confirm this sign-in. Please try again.');
    }
    throw error;
  }
}

export async function signInWithGoogle(request: Request, credential: unknown): Promise<{ user: User; cookie: string }> {
  // Stops another site from signing a visitor in: a cross-site form cannot send JSON.
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    throw new HttpError(415, 'The request was not valid.');
  }
  const { googleId, email, name } = await verifyGoogleToken(credential);
  const token = randomBytes(32).toString('base64url');
  const sql = db();
  await sql.transaction([
    sql`DELETE FROM user_sessions WHERE expires_at < now()`,
    sql`INSERT INTO users (google_id, email, name) VALUES (${googleId}, ${email}, ${name})
        ON CONFLICT (google_id) DO UPDATE SET email = excluded.email, name = excluded.name`,
    sql`INSERT INTO user_sessions (token_hash, user_id, expires_at)
        SELECT ${hash(token)}, id, now() + make_interval(secs => ${SESSION_SECONDS}) FROM users WHERE google_id = ${googleId}`,
  ]);
  return { user: { email, name }, cookie: cookie(request, token, SESSION_SECONDS) };
}

export async function findUser(request: Request): Promise<(User & { id: string }) | null> {
  const token = readToken(request);
  if (!token) return null;
  const [user] = await db()`
    SELECT users.id, email, name FROM user_sessions JOIN users ON users.id = user_id
    WHERE token_hash = ${hash(token)} AND expires_at > now()`;
  return (user as (User & { id: string }) | undefined) ?? null;
}

export async function signOut(request: Request): Promise<string> {
  const token = readToken(request);
  if (token) await db()`DELETE FROM user_sessions WHERE token_hash = ${hash(token)}`;
  return cookie(request, '', 0);
}
