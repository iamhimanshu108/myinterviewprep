import { clearedCookie, requireAdmin, signIn } from '../../server/auth.js';
import { handle, json, readJson } from '../../server/http.js';

export const GET = handle(async (request) => {
  requireAdmin(request);
  return json({ ok: true });
});

export const POST = handle(async (request) => {
  const { password } = await readJson(request);
  return json({ ok: true }, { headers: { 'Set-Cookie': await signIn(request, password) } });
});

export const DELETE = handle(async (request) => json({ ok: true }, { headers: { 'Set-Cookie': clearedCookie(request) } }));
