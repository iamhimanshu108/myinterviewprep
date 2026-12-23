import { loadContent } from '../server/content.js';
import { handle, HttpError, json } from '../server/http.js';

/** Public: everything the site shows. Vercel's CDN caches it, so an edit shows up within about a minute. */
export const GET = handle(async () => {
  const content = await loadContent();
  if (!content.questions.length) throw new HttpError(503, 'The database is empty. Run npm run db:seed.');
  return json(content, {
    headers: {
      // Separate headers, because browsers also act on stale-while-revalidate and would show old content.
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Vercel-CDN-Cache-Control': 'max-age=30, stale-while-revalidate=30',
    },
  });
});
