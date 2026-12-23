import { CONTENT_TYPES, type ContentType } from '../../src/admin/schema.js';
import { requireAdmin } from '../../server/auth.js';
import { deleteItem, loadContent, reorderItems, saveItem } from '../../server/content.js';
import { handle, HttpError, json, readJson } from '../../server/http.js';

function parseType(value: unknown): ContentType {
  if (!CONTENT_TYPES.includes(value as ContentType)) throw new HttpError(400, 'Unknown content type.');
  return value as ContentType;
}

/** The same content as the public endpoint, but never cached. */
export const GET = handle(async (request) => {
  requireAdmin(request);
  return json(await loadContent());
});

export const PUT = handle(async (request) => {
  requireAdmin(request);
  const { type, id, stack, value } = await readJson(request);
  return json({ id: await saveItem(parseType(type), typeof id === 'string' ? id : undefined, stack, value) });
});

export const DELETE = handle(async (request) => {
  requireAdmin(request);
  const { type, id, stack } = await readJson(request);
  if (typeof id !== 'string') throw new HttpError(400, 'Nothing to delete.');
  await deleteItem(parseType(type), id, stack);
  return json({ ok: true });
});

export const PATCH = handle(async (request) => {
  requireAdmin(request);
  const { type, stack, ids } = await readJson(request);
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) throw new HttpError(400, 'The order was not valid.');
  await reorderItems(parseType(type), stack, ids);
  return json({ ok: true });
});
