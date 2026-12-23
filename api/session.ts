import { handle, json, readJson } from '../server/http.js';
import { findUser, googleClientId, signInWithGoogle, signOut } from '../server/users.js';

export const GET = handle(async (request) => {
  const user = await findUser(request);
  return json({ clientId: googleClientId(), user: user && { email: user.email, name: user.name } });
});

export const POST = handle(async (request) => {
  const { credential } = await readJson(request);
  const { user, cookie } = await signInWithGoogle(request, credential);
  return json({ user }, { headers: { 'Set-Cookie': cookie } });
});

export const DELETE = handle(async (request) => json({ ok: true }, { headers: { 'Set-Cookie': await signOut(request) } }));
