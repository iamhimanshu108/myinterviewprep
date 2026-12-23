/**
 * Creates the tables and copies the content in src/data into them.
 * Only empty tables are filled, so running it again never overwrites edits
 * made in the admin panel, and never brings back something deleted there.
 */
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { db } from '../server/db';
import { FALLBACK_CONTENT } from '../src/data/fallbackContent';

const sql = db();
const { questions, practice, flows } = FALLBACK_CONTENT;

const statements = readFileSync(new URL('../server/schema.sql', import.meta.url), 'utf8')
  .split(';')
  .filter((statement) => statement.trim());
await sql.transaction(statements.map((statement) => sql.query(statement)));

const perStack = new Map<string, number>();
const nextPosition = (stack: string) => {
  const position = perStack.get(stack) ?? 0;
  perStack.set(stack, position + 1);
  return position;
};

const questionRows = questions.map((q) => ({
  id: q.id,
  stack: q.stack,
  position: nextPosition(q.stack),
  topic: q.topic,
  title: q.title,
  difficulty: q.difficulty,
  summary: q.summary,
  explanation: q.explanation,
  code_example: q.codeExample ?? null,
  key_points: q.keyPoints,
  interview_tip: q.interviewTip ?? null,
  tags: q.tags,
}));

const practiceRows = Object.entries(practice).flatMap(([stack, groups]) =>
  groups
    .flatMap((group) => group.sections.map((section) => ({ ...section, group_name: group.group })))
    .map((section, position) => ({ stack, position, ...section })),
);

const flowRows = Object.entries(flows).map(([id, data], position) => ({ id, position, title: data.title, data }));

async function fill(table: string, columns: string, rows: unknown[]) {
  const inserted = await sql.query(
    `INSERT INTO ${table} (${columns})
     SELECT ${columns} FROM jsonb_populate_recordset(NULL::${table}, $1::jsonb)
     WHERE NOT EXISTS (SELECT 1 FROM ${table}) RETURNING id`,
    [JSON.stringify(rows)],
  );
  console.log(inserted.length ? `${table}: added ${inserted.length} rows` : `${table}: already has content, left as it is`);
}

await fill(
  'questions',
  'id, stack, position, topic, title, difficulty, summary, explanation, code_example, key_points, interview_tip, tags',
  questionRows,
);
await fill('practice_sections', 'stack, id, position, group_name, title, questions', practiceRows);
await fill('flow_topics', 'id, position, title, data', flowRows);
