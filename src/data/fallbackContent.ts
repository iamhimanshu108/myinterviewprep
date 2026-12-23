import type { SiteContent } from '../types';
import { BACKEND_WORKFLOWS } from './backendWorkflowsData';
import { PRACTICE_DATA } from './practiceData';
import { QUESTIONS_DATA } from './questionsData';

/** These topics have their own hand-built pages, so the data below is never shown for them. */
const TOPICS_WITH_OWN_PAGE = ['mvc', 'crud', 'auth', 'middleware', 'react', 'os-memory', 'networking'];

/**
 * The content that ships with the code. It fills an empty database
 * (`npm run db:seed`) and is shown if the database can't be reached.
 */
export const FALLBACK_CONTENT: SiteContent = {
  questions: QUESTIONS_DATA,
  practice: PRACTICE_DATA,
  flows: Object.fromEntries(
    Object.entries(BACKEND_WORKFLOWS).filter(([id]) => !TOPICS_WITH_OWN_PAGE.includes(id)),
  ),
};
