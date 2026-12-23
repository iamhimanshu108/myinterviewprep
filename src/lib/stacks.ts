/** Every question and practice section, in the order the site shows them. */
export const STACK_KEYS = [
  'html',
  'javascript',
  'python',
  'react',
  'java',
  'node',
  'express',
  'typescript',
  'api',
  'auth',
  'database',
  'middleware',
  'reactnative',
  'devops',
] as const;

export type StackKey = (typeof STACK_KEYS)[number];
