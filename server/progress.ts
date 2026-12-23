import { db } from './db.js';
import { HttpError } from './http.js';

const MAX_CHANGES = 2000;

interface Change {
  kind: 'completed' | 'bookmarked';
  id: string;
  on: boolean;
}

export function parseChanges(value: unknown): Change[] {
  const isValid =
    Array.isArray(value) &&
    value.length <= MAX_CHANGES &&
    value.every(
      (c) => (c?.kind === 'completed' || c?.kind === 'bookmarked') && typeof c.id === 'string' && typeof c.on === 'boolean',
    );
  if (!isValid) throw new HttpError(400, 'The progress was not valid.');
  return value;
}

/** Applies the changes, then returns everything the user has saved. */
export async function saveProgress(userId: string, changes: Change[]) {
  const sql = db();
  const rows = (on: boolean) => JSON.stringify(changes.filter((c) => c.on === on).map(({ kind, id }) => ({ kind, id })));
  const results = await sql.transaction([
    sql`DELETE FROM user_progress USING jsonb_to_recordset(${rows(false)}::jsonb) AS c(kind text, id text)
        WHERE user_id = ${userId} AND user_progress.kind = c.kind AND question_id = c.id`,
    // Only questions that exist, so nobody can fill the table with junk.
    sql`INSERT INTO user_progress (user_id, kind, question_id)
        SELECT ${userId}, c.kind, c.id FROM jsonb_to_recordset(${rows(true)}::jsonb) AS c(kind text, id text)
        JOIN questions ON questions.id = c.id
        ON CONFLICT DO NOTHING`,
    sql`SELECT kind, question_id FROM user_progress WHERE user_id = ${userId} ORDER BY saved_at`,
  ]);
  const saved = results[2] as { kind: Change['kind']; question_id: string }[];
  const ids = (kind: Change['kind']) => saved.filter((row) => row.kind === kind).map((row) => row.question_id);
  return { completed: ids('completed'), bookmarked: ids('bookmarked') };
}
