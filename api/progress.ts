import { handle, HttpError, json, readJson } from '../server/http.js';
import { parseChanges, saveProgress } from '../server/progress.js';
import { findUser } from '../server/users.js';

export const POST = handle(async (request) => {
  const user = await findUser(request);
  if (!user) throw new HttpError(401, 'Please sign in.');
  const { changes } = await readJson(request);
  return json(await saveProgress(user.id, parseChanges(changes)));
});
