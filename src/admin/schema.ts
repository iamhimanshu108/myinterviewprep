import { STACK_KEYS } from '../lib/stacks.js';

/**
 * Describes what each editable section of the site looks like.
 * The admin panel builds its forms from these, and the API checks every save
 * against the same definitions, so the two can't drift apart.
 */
export type Field =
  | { kind: 'text' | 'textarea' | 'code'; label: string; optional?: boolean; hint?: string }
  | { kind: 'number'; label: string; optional?: boolean; hint?: string }
  | { kind: 'select'; label: string; options: readonly string[]; optional?: boolean; hint?: string }
  /** Stores the index of one entry of a sibling text list, such as the right answer of a quiz. */
  | { kind: 'choice'; label: string; from: string; optional?: boolean; hint?: string }
  | { kind: 'list'; label: string; itemLabel: string; of: Field; optional?: boolean; hint?: string }
  | { kind: 'map'; label: string; itemLabel: string; of: ObjectField; optional?: boolean; hint?: string }
  | ObjectField;

export interface ObjectField {
  kind: 'object';
  label: string;
  fields: Record<string, Field>;
  optional?: boolean;
  hint?: string;
}

export const CONTENT_TYPES = ['questions', 'practice', 'flows'] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'] as const;

const PHASES = [
  'Phase 1: Beginner',
  'Phase 2: Intermediate',
  'Phase 3: Advanced',
  'Phase 4: Expert',
  'Phase 5: Mastery',
] as const;

export const SCHEMAS: Record<ContentType, ObjectField> = {
  questions: {
    kind: 'object',
    label: 'Question',
    fields: {
      stack: { kind: 'select', label: 'Section', options: STACK_KEYS },
      topic: { kind: 'text', label: 'Topic', hint: 'Questions with the same topic are grouped together.' },
      title: { kind: 'text', label: 'Question' },
      difficulty: { kind: 'select', label: 'Difficulty', options: DIFFICULTIES },
      summary: { kind: 'textarea', label: 'Short answer' },
      explanation: { kind: 'list', label: 'Explanation', itemLabel: 'Paragraph', of: { kind: 'textarea', label: 'Paragraph' } },
      keyPoints: { kind: 'list', label: 'Key points', itemLabel: 'Key point', of: { kind: 'text', label: 'Key point' } },
      codeExample: {
        kind: 'object',
        label: 'Code example',
        optional: true,
        fields: {
          language: { kind: 'text', label: 'Language', hint: 'For example javascript, typescript or html.' },
          filename: { kind: 'text', label: 'File name', optional: true },
          code: { kind: 'code', label: 'Code' },
          output: { kind: 'code', label: 'Output', optional: true },
          executionSteps: {
            kind: 'list',
            label: 'Step-by-step walkthrough',
            itemLabel: 'Step',
            optional: true,
            of: {
              kind: 'object',
              label: 'Step',
              fields: {
                line: { kind: 'number', label: 'Line number' },
                explanation: { kind: 'textarea', label: 'What happens' },
                output: { kind: 'text', label: 'Output at this step', optional: true },
              },
            },
          },
        },
      },
      interviewTip: { kind: 'textarea', label: 'Interview tip', optional: true },
      tags: { kind: 'list', label: 'Tags', itemLabel: 'Tag', of: { kind: 'text', label: 'Tag' } },
    },
  },
  practice: {
    kind: 'object',
    label: 'Practice section',
    fields: {
      group: { kind: 'text', label: 'Group', hint: 'Sections with the same group are listed under one heading.' },
      title: { kind: 'text', label: 'Section title' },
      questions: {
        kind: 'list',
        label: 'Exercises',
        itemLabel: 'Exercise',
        of: {
          kind: 'object',
          label: 'Exercise',
          fields: {
            q: { kind: 'textarea', label: 'Question', hint: 'Put `backticks` around code words.' },
            a: { kind: 'code', label: 'Solution' },
          },
        },
      },
    },
  },
  flows: {
    kind: 'object',
    label: 'Flow topic',
    fields: {
      title: { kind: 'text', label: 'Title' },
      subtitle: { kind: 'text', label: 'Subtitle' },
      tagline: { kind: 'textarea', label: 'Tagline' },
      tags: { kind: 'list', label: 'Tags', itemLabel: 'Tag', of: { kind: 'text', label: 'Tag' } },
      sections: {
        kind: 'list',
        label: 'Sidebar sections',
        itemLabel: 'Section',
        of: {
          kind: 'object',
          label: 'Section',
          fields: {
            id: { kind: 'text', label: 'Link id', hint: 'Unique, with no spaces.' },
            num: { kind: 'number', label: 'Number' },
            label: { kind: 'text', label: 'Label' },
            group: { kind: 'select', label: 'Phase', options: PHASES },
          },
        },
      },
      flowSteps: {
        kind: 'list',
        label: 'Diagram steps',
        itemLabel: 'Step',
        of: {
          kind: 'object',
          label: 'Step',
          fields: {
            name: { kind: 'text', label: 'Step name' },
            detail: { kind: 'textarea', label: 'What happens' },
            lit: {
              kind: 'list',
              label: 'Highlighted boxes',
              itemLabel: 'Box',
              hint: 'client, router, service or db',
              of: { kind: 'text', label: 'Box' },
            },
          },
        },
      },
      codebases: {
        kind: 'map',
        label: 'Code examples',
        itemLabel: 'Code example',
        of: {
          kind: 'object',
          label: 'Code example',
          fields: {
            frameworkName: { kind: 'text', label: 'Framework' },
            language: { kind: 'text', label: 'Language' },
            fileLabel: { kind: 'text', label: 'File name' },
            code: { kind: 'code', label: 'Code' },
            explanation: { kind: 'textarea', label: 'How to understand this code' },
            architectureHighlights: {
              kind: 'list',
              label: 'Highlights',
              itemLabel: 'Highlight',
              of: { kind: 'text', label: 'Highlight' },
            },
          },
        },
      },
      quiz: {
        kind: 'object',
        label: 'Quiz',
        optional: true,
        fields: {
          question: { kind: 'textarea', label: 'Question' },
          options: { kind: 'list', label: 'Options', itemLabel: 'Option', of: { kind: 'text', label: 'Option' } },
          correctIndex: { kind: 'choice', label: 'Correct option', from: 'options' },
          explanation: { kind: 'textarea', label: 'Explanation' },
        },
      },
      commonMistakes: {
        kind: 'list',
        label: 'Common mistakes',
        itemLabel: 'Mistake',
        of: {
          kind: 'object',
          label: 'Mistake',
          fields: {
            mistake: { kind: 'text', label: 'Mistake' },
            consequence: { kind: 'textarea', label: 'What it costs you' },
            solution: { kind: 'textarea', label: 'Do this instead' },
          },
        },
      },
      bestPractices: {
        kind: 'list',
        label: 'Best practices',
        itemLabel: 'Best practice',
        of: { kind: 'textarea', label: 'Best practice' },
      },
    },
  },
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function emptyValue(field: Field): unknown {
  switch (field.kind) {
    case 'number':
      return 1;
    case 'choice':
      return 0;
    case 'select':
      return field.options[0];
    case 'list':
      return [];
    case 'map':
      return {};
    case 'object':
      return Object.fromEntries(
        Object.entries(field.fields)
          .filter(([, child]) => !child.optional)
          .map(([key, child]) => [key, emptyValue(child)]),
      );
    default:
      return '';
  }
}

/**
 * Returns a copy holding only the fields the schema knows, with empty optional
 * fields left out. Problems are added to `errors` in words the admin can act on.
 */
export function cleanValue(field: Field, value: unknown, errors: string[], path = ''): unknown {
  const name = path || field.label;
  const at = (label: string) => (path ? `${path} › ${label}` : label);

  switch (field.kind) {
    case 'text':
    case 'textarea':
    case 'code':
      if (typeof value !== 'string' || !value.trim()) {
        if (!field.optional) errors.push(`${name} is empty.`);
        return undefined;
      }
      return value;

    case 'number':
      if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
        errors.push(`${name} must be a whole number.`);
        return undefined;
      }
      return value;

    case 'choice':
      if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
        errors.push(`${name} is not chosen.`);
        return undefined;
      }
      return value;

    case 'select':
      if (typeof value !== 'string' || !field.options.includes(value)) {
        errors.push(`${name} is not one of the choices.`);
        return undefined;
      }
      return value;

    case 'list':
      if (value === undefined && field.optional) return undefined;
      if (!Array.isArray(value)) {
        errors.push(`${name} must be a list.`);
        return undefined;
      }
      if (field.optional && value.length === 0) return undefined;
      return value.map((item, i) => cleanValue(field.of, item, errors, at(`${field.itemLabel} ${i + 1}`)));

    case 'map':
      if (!isObject(value)) {
        errors.push(`${name} must be a group.`);
        return undefined;
      }
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, cleanValue(field.of, item, errors, at(`${field.itemLabel} ${key}`))]),
      );

    case 'object': {
      if (value === undefined && field.optional) return undefined;
      if (!isObject(value)) {
        errors.push(`${name} is missing.`);
        return undefined;
      }
      const result: Record<string, unknown> = {};
      for (const [key, child] of Object.entries(field.fields)) {
        const cleaned = cleanValue(child, value[key], errors, at(child.label));
        if (cleaned !== undefined) result[key] = cleaned;
        if (child.kind === 'choice') {
          const options = value[child.from];
          if (typeof cleaned === 'number' && Array.isArray(options) && cleaned >= options.length) {
            errors.push(`${at(child.label)} is not chosen.`);
          }
        }
      }
      return result;
    }
  }
}
