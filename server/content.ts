import { randomUUID } from 'node:crypto';
import { cleanValue, SCHEMAS, type ContentType } from '../src/admin/schema.js';
import { STACK_KEYS, type StackKey } from '../src/lib/stacks.js';
import type { PracticeGroup, PracticeSection, Question, SiteContent, WorkflowTopicData } from '../src/types.js';
import { db } from './db.js';
import { HttpError } from './http.js';

const jsonb = (value: unknown) => (value === undefined ? null : JSON.stringify(value));

export async function loadContent(): Promise<SiteContent> {
  const sql = db();
  const [questionRows, practiceRows, flowRows] = await sql.transaction(
    [
      sql`SELECT * FROM questions ORDER BY array_position(${[...STACK_KEYS]}::text[], stack), position, id`,
      sql`SELECT * FROM practice_sections ORDER BY stack, position, id`,
      sql`SELECT id, data FROM flow_topics ORDER BY position, id`,
    ],
    { readOnly: true },
  );

  const questions = questionRows.map(
    (row): Question => ({
      id: row.id,
      stack: row.stack,
      topic: row.topic,
      title: row.title,
      difficulty: row.difficulty,
      summary: row.summary,
      explanation: row.explanation,
      codeExample: row.code_example ?? undefined,
      keyPoints: row.key_points,
      interviewTip: row.interview_tip ?? undefined,
      tags: row.tags,
    }),
  );

  const practice: Partial<Record<StackKey, PracticeGroup[]>> = {};
  for (const row of practiceRows) {
    const groups = (practice[row.stack as StackKey] ??= []);
    const section: PracticeSection = { id: row.id, title: row.title, questions: row.questions };
    const group = groups.find((g) => g.group === row.group_name);
    if (group) group.sections.push(section);
    else groups.push({ group: row.group_name, sections: [section] });
  }

  const flows: Record<string, WorkflowTopicData> = {};
  for (const row of flowRows) flows[row.id] = row.data;

  return { questions, practice, flows };
}

export function parseStack(value: unknown): StackKey {
  if (!STACK_KEYS.includes(value as StackKey)) throw new HttpError(400, 'Unknown section.');
  return value as StackKey;
}

function clean(type: ContentType, value: unknown) {
  const errors: string[] = [];
  const cleaned = cleanValue(SCHEMAS[type], value, errors);
  if (errors.length) throw new HttpError(400, errors.slice(0, 5).join(' '));
  return cleaned;
}

/** Creates the item when it has no id yet, and returns its id. */
export async function saveItem(type: ContentType, id: string | undefined, stackValue: unknown, value: unknown) {
  const sql = db();
  let rows;

  if (type === 'questions') {
    const q = clean(type, value) as Omit<Question, 'id'>;
    const fields = [
      q.stack, q.topic, q.title, q.difficulty, q.summary, jsonb(q.explanation), jsonb(q.codeExample),
      jsonb(q.keyPoints), q.interviewTip ?? null, jsonb(q.tags),
    ];
    // A question that moves to another section goes to the end of it.
    rows = id
      ? await sql.query(
          `UPDATE questions SET
             position = CASE WHEN stack = $2 THEN position
               ELSE (SELECT coalesce(max(position), -1) + 1 FROM questions WHERE stack = $2) END,
             stack = $2, topic = $3, title = $4, difficulty = $5, summary = $6, explanation = $7, code_example = $8,
             key_points = $9, interview_tip = $10, tags = $11, updated_at = now()
           WHERE id = $1 RETURNING id`,
          [id, ...fields],
        )
      : await sql.query(
          `INSERT INTO questions (id, position, stack, topic, title, difficulty, summary, explanation, code_example,
             key_points, interview_tip, tags)
           SELECT $1, (SELECT coalesce(max(position), -1) + 1 FROM questions WHERE stack = $2),
             $2, $3, $4, $5, $6, $7, $8, $9, $10, $11
           RETURNING id`,
          [`${q.stack}-${randomUUID().slice(0, 8)}`, ...fields],
        );
  } else if (type === 'practice') {
    const stack = parseStack(stackValue);
    const section = clean(type, value) as { group: string; title: string; questions: unknown[] };
    const fields = [stack, section.group, section.title, jsonb(section.questions)];
    rows = id
      ? await sql.query(
          `UPDATE practice_sections SET group_name = $3, title = $4, questions = $5, updated_at = now()
           WHERE id = $1 AND stack = $2 RETURNING id`,
          [id, ...fields],
        )
      : await sql.query(
          `INSERT INTO practice_sections (id, position, stack, group_name, title, questions)
           SELECT $1, (SELECT coalesce(max(position), -1) + 1 FROM practice_sections WHERE stack = $2), $2, $3, $4, $5
           RETURNING id`,
          [`section-${randomUUID().slice(0, 8)}`, ...fields],
        );
  } else {
    if (!id) throw new HttpError(400, 'Flow topics can be edited but not added.');
    const topic = clean(type, value) as Partial<WorkflowTopicData>;
    // Only the fields the admin panel shows are replaced. The rest of the topic stays as it is.
    const editable = Object.keys(SCHEMAS.flows.fields);
    rows = await sql`
      UPDATE flow_topics SET title = ${topic.title}, data = (data - ${editable}::text[]) || ${jsonb(topic)}::jsonb, updated_at = now()
      WHERE id = ${id} RETURNING id`;
  }

  if (!rows.length) throw new HttpError(404, 'This item no longer exists. Reload the page.');
  return rows[0].id as string;
}

export async function deleteItem(type: ContentType, id: string, stackValue: unknown) {
  const sql = db();
  if (type === 'questions') await sql`DELETE FROM questions WHERE id = ${id}`;
  else if (type === 'practice') {
    await sql`DELETE FROM practice_sections WHERE id = ${id} AND stack = ${parseStack(stackValue)}`;
  } else throw new HttpError(400, 'Flow topics can be edited but not deleted.');
}

/** Saves the order of one section. `ids` lists its items from first to last. */
export async function reorderItems(type: ContentType, stackValue: unknown, ids: string[]) {
  if (type === 'flows') throw new HttpError(400, 'Flow topics have a fixed order.');
  const table = type === 'questions' ? 'questions' : 'practice_sections';
  await db().query(
    `UPDATE ${table} AS item SET position = wanted.position - 1
     FROM unnest($2::text[]) WITH ORDINALITY AS wanted(id, position)
     WHERE item.stack = $1 AND item.id = wanted.id`,
    [parseStack(stackValue), ids],
  );
}
